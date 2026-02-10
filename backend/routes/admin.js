import express from 'express';
import db from '../db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { verifyToken } from '../middleware/auth.js';

dotenv.config();

const router = express.Router();

// 🔹 Route LOGIN unique
router.post('/login', async (req, res) => {
  const { email, mot_de_passe } = req.body;

  if (!email || !mot_de_passe) {
    return res.status(400).json({ message: 'Email et mot de passe requis' });
  }

  try {
    // 🔹 Cherche l'utilisateur dans la table admin/avocat
    const [users] = await db.execute(
      "SELECT * FROM utilisateurs WHERE email = ?",
      [email]
    );

    if (users.length > 0) {
      const user = users[0];
      const match = await bcrypt.compare(mot_de_passe, user.mot_de_passe);
      if (!match) return res.status(401).json({ message: 'Mot de passe incorrect' });

      const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

      return res.json({
        message: 'Connexion réussie',
        token,
        role: user.role,
        email: user.email
      });
    }

    // 🔹 Cherche dans la table associations
    const [assoc] = await db.execute(
      "SELECT * FROM associations WHERE email = ?",
      [email]
    );

    if (assoc.length > 0) {
      const association = assoc[0];

      // 🔹 Vérifier si l'association est bloquée
      if (association.blocked === 1) {
        return res.status(403).json({ message: "Vous êtes bloqué. Contactez l'admin." });
      }

      const match = await bcrypt.compare(mot_de_passe, association.password);
      if (!match) return res.status(401).json({ message: 'Mot de passe incorrect' });

      const token = jwt.sign({ id: association.id, role: 'association' }, process.env.JWT_SECRET, { expiresIn: '1h' });

      return res.json({
        message: 'Connexion réussie',
        token,
        role: 'association',
        association: { id: association.id, nom: association.nom, email: association.email }
      });
    }

    return res.status(401).json({ message: 'Utilisateur non trouvé' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET : toutes les associations (Admin seulement) avec recherche
router.get('/associations', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') 
    return res.status(403).json({ message: "Accès refusé" });

  const search = req.query.search || ''; // valeur de la barre de recherche
  const likeSearch = `%${search}%`; // pour le LIKE SQL

  try {
    const [associations] = await db.execute(
      `SELECT id, nom, email, telephone, adresse, responsable, created_at, blocked
       FROM associations
       WHERE nom LIKE ? OR email LIKE ? OR telephone LIKE ?
       ORDER BY created_at DESC`,
      [likeSearch, likeSearch, likeSearch]
    );

    res.json(associations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});


// 🔹 Bloquer / Débloquer une association (Admin seulement)
router.put('/block/:id', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: "Accès refusé" });

  const { id } = req.params;
  const { blocked } = req.body;

  try {
    await db.execute("UPDATE associations SET blocked = ? WHERE id = ?", [blocked ? 1 : 0, id]);
    res.json({ message: `Association ${blocked ? 'bloquée' : 'débloquée'} avec succès` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
});

router.put('/beneficiaires/:id', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin seulement' });
  }

  const { id } = req.params;
  const { decision } = req.body;

  try {

    // ✅ Vérifier statut avocat
    const [rows] = await db.execute(
      `SELECT 
          b.nom,
          b.prenom,
          b.avocat_status,
          b.association_id,
          a.nom AS association_nom
       FROM beneficiaires b
       JOIN associations a ON b.association_id = a.id
       WHERE b.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Bénéficiaire non trouvé' });
    }

    const beneficiaire = rows[0];

    if (beneficiaire.avocat_status !== 'approved') {
      return res.status(400).json({ message: 'Attente validation avocat' });
    }

    // ✅ Update statut admin
    await db.execute(
      "UPDATE beneficiaires SET admin_status = ? WHERE id = ?",
      [decision, id]
    );

    // ================== NOTIFICATION ASSOCIATION ==================

    const message =
      `L'admin a ${decision === 'approved' ? 'accepté' : 'refusé'} ` +
      `le bénéficiaire "${beneficiaire.nom} ${beneficiaire.prenom}" ` +
      `lié à l'association "${beneficiaire.association_nom}"`;

    await db.execute(
      `INSERT INTO notification
       (beneficiaire_id, association_id, type, message, is_read, created_at)
       VALUES (?, ?, 'admin_beneficiaire_update', ?, 0, NOW())`,
      [
        id,
        beneficiaire.association_id,
        message
      ]
    );

    res.json({ message: `Admin a ${decision} le bénéficiaire` });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});



export default router;
