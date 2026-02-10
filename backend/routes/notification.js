import express from 'express';
import db from '../db.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

// 🔹 Récupérer notifications non lues pour admin / avocat / association
router.get('/', verifyToken, async (req, res) => {
  try {
    let query = `
      SELECT 
        n.id, 
        n.demande_id, 
        n.beneficiaire_id,
        n.association_id,
        n.type, 
        n.message, 
        n.is_read, 
        n.created_at,

        d.nom_association AS demande_assoc,
        b.nom AS beneficiaire_nom,
        a.nom AS nom_association

      FROM notification n
      LEFT JOIN demandes_association d ON n.demande_id = d.id
      LEFT JOIN beneficiaires b ON n.beneficiaire_id = b.id
      LEFT JOIN associations a ON n.association_id = a.id
    `;

    // 🔹 ADMIN → voit tout
    if (req.user.role === 'admin') {
      // pas de filtre
    }

    // 🔹 AVOCAT → notifications liées à l'avocat
else if (req.user.role === 'avocat') {
  query += ` WHERE n.type IN ('demande_ajoute_avocat', 'statut_avocat', 'beneficiaire_modifie', 'beneficiaire_ajoute_avocat') `;
}


    // 🔹 ASSOCIATION → seulement ses notifications
    else if (req.user.role === 'association') {
      query += ` WHERE n.association_id = ? `;
    }

    else {
      return res.status(403).json({ message: "Accès refusé" });
    }

    query += ` ORDER BY n.created_at DESC`;

    const [rows] =
      req.user.role === 'association'
        ? await db.execute(query, [req.user.id])
        : await db.execute(query);

    res.json(rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
});

// 🔹 Marquer notification comme lue (admin + avocat + association)
router.put('/read/:id', verifyToken, async (req, res) => {
  try {

    if (
      req.user.role !== 'admin' &&
      req.user.role !== 'avocat' &&
      req.user.role !== 'association'
    ) {
      return res.status(403).json({ message: "Accès refusé" });
    }

    const id = req.params.id;

    await db.execute(
      "UPDATE notification SET is_read = 1 WHERE id = ?",
      [id]
    );

    res.json({ message: "Notification marquée comme lue" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
});

export default router;
