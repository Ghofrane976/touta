import express from 'express';
import db from '../db.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

// 🔹 Ajouter un bénéficiaire (association seulement)
router.post('/', verifyToken, async (req, res) => {
  if (req.user.role !== 'association') return res.status(403).json({ message: 'Accès refusé' });

  const { nom, prenom, telephone, description, cin, date_naissance, adresse, genre, situation_familiale, montant_a_collecter } = req.body;

  try {
    const [result] = await db.execute(
      `INSERT INTO beneficiaires 
       (nom, prenom, telephone, description, cin, date_naissance, adresse, genre, situation_familiale, montant_a_collecter, association_id, avocat_status, admin_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'pending')`,
      [nom, prenom, telephone, description, cin, date_naissance, adresse, genre, situation_familiale, montant_a_collecter || 0, req.user.id]
    );

    const beneficiaireId = result.insertId;

    // Récupérer nom association
    const [assocRows] = await db.execute(`SELECT nom FROM associations WHERE id = ?`, [req.user.id]);
    const nomAssociation = assocRows[0]?.nom || 'Association';

    // 🔹 Notification admin
    await db.execute(
      `INSERT INTO notification (beneficiaire_id, association_id, type, message, is_read, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, NOW(), NOW())`,
      [beneficiaireId, req.user.id, 'beneficiaire_ajoute', `Cette association "${nomAssociation}" a ajouté le bénéficiaire "${nom} ${prenom}"`]
    );

    // 🔹 Notification avocat
    await db.execute(
      `INSERT INTO notification (beneficiaire_id, association_id, type, message, is_read, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, NOW(), NOW())`,
      [beneficiaireId, req.user.id, 'beneficiaire_ajoute_avocat', `Cette association "${nomAssociation}" a ajouté le bénéficiaire "${nom} ${prenom}"`]
    );

    res.json({ message: 'Bénéficiaire ajouté, notifications envoyées à admin et avocat' });

  } catch (err) {
    console.error('[POST /beneficiaires] erreur', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// 🔹 Modifier un bénéficiaire (association seulement)
router.put('/:id', verifyToken, async (req, res) => {
  if (req.user.role !== 'association') return res.status(403).json({ message: 'Accès refusé' });

  const { id } = req.params;
  const updateFields = req.body;

  try {
    const [rows] = await db.execute(
      'SELECT * FROM beneficiaires WHERE id = ? AND association_id = ?',
      [id, req.user.id]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'Bénéficiaire non trouvé ou non autorisé' });

    const fields = [];
    const values = [];
    for (const key in updateFields) {
      let value = updateFields[key];
      if (key === 'date_naissance' && value) value = value.split('T')[0];
      if (value === undefined) value = null;
      fields.push(`${key === 'beneficiaire_nom' ? 'nom' : key} = ?`);
      values.push(value);
    }

    if (fields.length === 0) return res.status(400).json({ message: 'Aucun champ à mettre à jour' });

    values.push(id, req.user.id);
    await db.execute(`UPDATE beneficiaires SET ${fields.join(', ')} WHERE id = ? AND association_id = ?`, values);

    // 🔹 Notification admin pour modification
    const [updatedRows] = await db.execute('SELECT nom, prenom FROM beneficiaires WHERE id = ?', [id]);
    const updatedNom = updatedRows[0]?.nom || rows[0].nom;
    const updatedPrenom = updatedRows[0]?.prenom || rows[0].prenom;
    const [assocRows] = await db.execute('SELECT nom FROM associations WHERE id = ?', [req.user.id]);
    const nomAssociation = assocRows[0]?.nom || 'Association';

    await db.execute(
      `INSERT INTO notification (beneficiaire_id, association_id, type, message, is_read, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, NOW(), NOW())`,
      [id, req.user.id, 'beneficiaire_modifie', `L'association "${nomAssociation}" a modifié le bénéficiaire "${updatedNom} ${updatedPrenom}"`]
    );

    res.json({ message: 'Bénéficiaire modifié avec succès' });

  } catch (err) {
    console.error('[PUT /beneficiaires] erreur', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// 🔹 Récupérer bénéficiaires de l'association connectée
router.get('/', verifyToken, async (req, res) => {
  if (req.user.role !== 'association') return res.status(403).json({ message: 'Accès refusé' });

  try {
    const [rows] = await db.execute(
      `SELECT 
          b.id,
          b.nom AS beneficiaire_nom,
          b.prenom,
          b.telephone,
          b.description,
          b.cin,
          b.date_naissance,
          b.adresse,
          b.genre,
          b.situation_familiale,
          b.montant_a_collecter,
          a.nom AS nom_association,
          CASE 
            WHEN b.avocat_status = 'approved' THEN 'accepté'
            WHEN b.avocat_status = 'rejected' THEN 'refusé'
            ELSE b.avocat_status
          END AS avocat_status,
          CASE 
            WHEN b.admin_status = 'approved' THEN 'accepté'
            WHEN b.admin_status = 'rejected' THEN 'refusé'
            ELSE b.admin_status
          END AS admin_status,
          b.association_id
       FROM beneficiaires b
       JOIN associations a ON b.association_id = a.id
       WHERE b.association_id = ?
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );

    res.json(rows);

  } catch (err) {
    console.error('[GET /beneficiaires] erreur', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// 🔹 Bénéficiaires approuvés d'une association (publique)
router.get('/public/:assocId', async (req, res) => {
  const assocId = req.params.assocId;

  try {
    const [rows] = await db.execute(
      `SELECT id, nom, prenom, telephone, description, cin, date_naissance, adresse, genre, situation_familiale, montant_a_collecter
       FROM beneficiaires
       WHERE association_id = ? AND admin_status = 'approved'
       ORDER BY created_at DESC`,
      [assocId]
    );

    res.json(rows);
  } catch (err) {
    console.error('[GET /beneficiaires/public] erreur', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// 🔹 Supprimer un bénéficiaire (association ou admin)
router.delete('/:id', verifyToken, async (req, res) => {
  const beneficiaireId = req.params.id;
  const user = req.user;

  try {
    const [rows] = await db.execute('SELECT * FROM beneficiaires WHERE id = ?', [beneficiaireId]);
    if (rows.length === 0) return res.status(404).json({ message: 'Bénéficiaire non trouvé' });
    const beneficiaire = rows[0];

    if (user.role === 'association' && beneficiaire.association_id !== user.id) {
      return res.status(403).json({ message: 'Vous ne pouvez pas supprimer ce bénéficiaire' });
    }

    if (user.role !== 'admin' && user.role !== 'association') {
      return res.status(403).json({ message: 'Accès refusé' });
    }

    const [assocRows] = await db.execute('SELECT nom FROM associations WHERE id = ?', [beneficiaire.association_id]);
    const nomAssociation = assocRows[0]?.nom || 'Association';

    // 🔹 Notification admin si l'association supprime le bénéficiaire
    if (user.role === 'association') {
      await db.execute(
        `INSERT INTO notification 
        (beneficiaire_id, association_id, type, message, is_read, created_at)
        VALUES (?, ?, ?, ?, 0, NOW())`,
        [
          beneficiaireId,
          beneficiaire.association_id,
          'beneficiaire_supprime_assoc',
          `L'association "${nomAssociation}" a supprimé le bénéficiaire "${beneficiaire.nom} ${beneficiaire.prenom}"`
        ]
      );
    }

    // 🔹 Notification admin si l'admin supprime
    if (user.role === 'admin') {
      await db.execute(
        `INSERT INTO notification 
        (beneficiaire_id, association_id, type, message, is_read, created_at)
        VALUES (?, ?, ?, ?, 0, NOW())`,
        [
          beneficiaireId,
          beneficiaire.association_id,
          'beneficiaire_supprime_admin',
          `L'admin a supprimé le bénéficiaire "${beneficiaire.nom} ${beneficiaire.prenom}" de l'association "${nomAssociation}"`
        ]
      );
    }

    await db.execute('DELETE FROM beneficiaires WHERE id = ?', [beneficiaireId]);
    res.json({ message: 'Bénéficiaire supprimé avec succès' });

  } catch (err) {
    console.error('[DELETE /beneficiaires] erreur', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

export default router;
