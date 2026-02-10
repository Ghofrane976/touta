import express from 'express';
import db from '../db.js';
import path from 'path';
import fs from 'fs';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

// ================= ADMIN =================
router.get('/', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Accès refusé : Admin uniquement' });

    const [associations] = await db.execute(
      `SELECT id, nom, email, telephone, adresse, responsable, blocked, created_at 
       FROM associations 
       ORDER BY created_at DESC`
    );

    res.json(associations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// 🔹 GET : liste publique des associations (filtrable par nom)
router.get('/public', async (req, res) => {
  try {
    const search = req.query.search || '';
    const searchPattern = `%${search}%`;

    const [associations] = await db.execute(
      `SELECT id, nom, email, telephone, adresse, responsable, created_at
       FROM associations
       WHERE blocked = 0 AND nom LIKE ?
       ORDER BY created_at DESC`,
      [searchPattern]
    );

    res.json(associations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// 🔹 Télécharger un document d’association
router.get('/download/:id/:doc', verifyToken, async (req, res) => {
  const { id, doc } = req.params;
  const allowedFields = ['doc_statut','doc_autorisation','doc_registre','doc_cin'];

  if (!allowedFields.includes(doc)) return res.status(400).json({ message: 'Champ invalide' });

  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Accès refusé' });

    const [rows] = await db.execute(
      `SELECT ${doc} FROM demandes_association WHERE id = ?`,
      [id]
    );

    if (!rows.length) return res.status(404).json({ message: 'Association introuvable' });

    const filePath = path.join('./uploads', rows[0][doc]);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'Fichier introuvable' });

    res.download(filePath);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});
// ================= ASSOCIATION =================
router.post('/beneficiaires', verifyToken, async (req, res) => {
  if (req.user.role !== 'association') 
    return res.status(403).json({ message: 'Accès refusé' });

  const {
    nom,
    prenom,
    telephone,
    description,
    cin,
    date_naissance,
    adresse,
    genre,
    situation_familiale,
    montant_a_collecter
  } = req.body;

  try {
    const [result] = await db.execute(
      `INSERT INTO beneficiaires
       (nom, prenom, telephone, description, cin, date_naissance, adresse, genre, situation_familiale, montant_a_collecter, association_id, avocat_status, admin_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'pending')`,
      [
        nom,
        prenom,
        telephone,
        description,
        cin || null,
        date_naissance || null,
        adresse || null,
        genre || null,
        situation_familiale || null,
        montant_a_collecter || 0,
        req.user.id
      ]
    );

    res.json({ message: 'Bénéficiaire ajouté, en attente validation' });
  } catch (err) {
    console.error('[POST /beneficiaires] erreur', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});


export default router;
