import db from '../db.js';

// ================= ASSOCIATION =================

// ➕ Ajouter bénéficiaire avec montant_a_collecter + notifications
export const addBeneficiaire = async (req, res) => {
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
    // Ajouter le bénéficiaire
    const [result] = await db.execute(
      `INSERT INTO beneficiaires 
       (nom, prenom, telephone, description, cin, date_naissance, adresse, genre,
        situation_familiale, montant_a_collecter, association_id, avocat_status, admin_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'pending')`,
      [
        nom,
        prenom,
        telephone,
        description,
        cin,
        date_naissance,
        adresse,
        genre,
        situation_familiale,
        montant_a_collecter || 0,
        req.user.id
      ]
    );

    const beneficiaireId = result.insertId;

    // Récupérer nom de l'association
    const [assocRows] = await db.execute(`SELECT nom FROM associations WHERE id = ?`, [req.user.id]);
    const nomAssociation = assocRows[0]?.nom || 'Association';

    // 🔹 Notifications admin et avocat
    const notifications = [
      [beneficiaireId, req.user.id, 'beneficiaire_ajoute', `L'association "${nomAssociation}" a ajouté le bénéficiaire "${nom} ${prenom}"`, 0, new Date(), new Date()],
      [beneficiaireId, req.user.id, 'beneficiaire_ajoute_avocat', `L'association "${nomAssociation}" a ajouté le bénéficiaire "${nom} ${prenom}"`, 0, new Date(), new Date()]
    ];

    await db.query(
      `INSERT INTO notification (beneficiaire_id, association_id, type, message, is_read, created_at, updated_at) 
       VALUES ?`,
      [notifications]
    );

    res.json({ message: 'Bénéficiaire ajouté avec succès et notifications envoyées' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// 📝 Mettre à jour bénéficiaire + montant + notification admin
export const updateBeneficiaire = async (req, res) => {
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
      `UPDATE beneficiaires
       SET nom = ?, prenom = ?, telephone = ?, description = ?, cin = ?,
           date_naissance = ?, adresse = ?, genre = ?, situation_familiale = ?,
           montant_a_collecter = ?
       WHERE id = ? AND association_id = ?`,
      [
        nom,
        prenom,
        telephone,
        description,
        cin,
        date_naissance,
        adresse,
        genre,
        situation_familiale,
        montant_a_collecter || 0,
        req.params.id,
        req.user.id
      ]
    );

    if (result.affectedRows === 0)
      return res.status(404).json({ message: 'Bénéficiaire non trouvé ou non autorisé' });

    // Récupérer les infos pour notification
    const [rows] = await db.execute('SELECT nom, prenom FROM beneficiaires WHERE id = ?', [req.params.id]);
    const updatedNom = rows[0]?.nom || nom;
    const updatedPrenom = rows[0]?.prenom || prenom;

    const [assocRows] = await db.execute('SELECT nom FROM associations WHERE id = ?', [req.user.id]);
    const nomAssociation = assocRows[0]?.nom || 'Association';

    // 🔹 Notification admin
    await db.execute(
      `INSERT INTO notification (beneficiaire_id, association_id, type, message, is_read, created_at, updated_at)
       VALUES (?, ?, 'beneficiaire_modifie', ?, 0, NOW(), NOW())`,
      [req.params.id, req.user.id, `L'association "${nomAssociation}" a modifié le bénéficiaire "${updatedNom} ${updatedPrenom}"`]
    );

    res.json({ message: 'Bénéficiaire mis à jour avec succès et notification envoyée' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// 📄 Liste bénéficiaires de l'association (avec montant)
export const getAssociationBeneficiaires = async (req, res) => {
  if (req.user.role !== 'association')
    return res.status(403).json({ message: 'Accès refusé' });

  try {
    const [rows] = await db.execute(
      `SELECT 
          b.id, b.nom, b.prenom, b.telephone, b.description, b.cin,
          b.date_naissance, b.adresse, b.genre, b.situation_familiale,
          b.montant_a_collecter,
          b.avocat_status, b.admin_status,
          a.nom AS association_nom
       FROM beneficiaires b
       JOIN associations a ON b.association_id = a.id
       WHERE b.association_id = ?
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};
// ================= AVOCAT =================

// 📄 Voir bénéficiaires en attente (avocat)
export const getBeneficiairesForAvocat = async (req, res) => {
  if (req.user.role !== 'avocat') return res.status(403).json({ message: 'Accès refusé' });

  try {
    const [rows] = await db.execute(
      `SELECT 
          b.id, b.nom, b.prenom, b.telephone, b.description, b.cin, b.date_naissance, b.adresse, b.genre, b.situation_familiale,
          b.avocat_status, b.admin_status,
          a.nom AS association_nom
       FROM beneficiaires b
       JOIN associations a ON b.association_id = a.id
       WHERE b.avocat_status = 'pending'
       ORDER BY b.created_at DESC`
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ✅ Accepter / Refuser bénéficiaire (avocat) + Notification admin
export const updateAvocatStatus = async (req, res) => {
  if (req.user.role !== 'avocat') return res.status(403).json({ message: 'Accès refusé' });

  let { statut_avocat } = req.body;
  const validStatuses = ['legale', 'illegale'];
  if (!validStatuses.includes(statut_avocat)) return res.status(400).json({ message: 'Statut invalide' });

  const dbStatus = statut_avocat === 'legale' ? 'approved' : 'rejected';

  try {
    const [result] = await db.execute(
      `UPDATE beneficiaires SET avocat_status = ? WHERE id = ?`,
      [dbStatus, req.params.id]
    );

    if (result.affectedRows === 0) return res.status(404).json({ message: 'Bénéficiaire non trouvé' });

    // Ajouter notification pour admin
    await db.execute(
      `INSERT INTO notification (demande_id, beneficiaire_id, type, message, is_read, created_at)
       VALUES (NULL, ?, 'avocat_update', ?, 0, NOW())`,
      [req.params.id, `L'avocat a changé le statut du bénéficiaire en ${dbStatus}`]
    );

    res.json({ message: `Statut du bénéficiaire mis à jour : ${dbStatus}` });
  } catch (err) {
    console.error('Erreur serveur PUT /avocat/beneficiaires/:id', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ================= ADMIN =================

// 📄 Voir tous les bénéficiaires (admin)
export const getBeneficiairesForAdmin = async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Accès refusé' });

  try {
    const [rows] = await db.execute(
      `SELECT 
          b.id, b.nom, b.prenom, b.telephone, b.description, b.cin, b.date_naissance, b.adresse, b.genre, b.situation_familiale,
          b.avocat_status, b.admin_status,
          b.montant_a_collecter,    -- ← Ajouté ici
          a.nom AS association_nom
       FROM beneficiaires b
       JOIN associations a ON b.association_id = a.id
       ORDER BY b.created_at DESC`
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ✅ Mettre à jour le statut admin et notifier l'association
export const updateAdminStatus = async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Accès refusé' });

  const { admin_status } = req.body;
  const validStatuses = ['pending','approved','rejected'];
  if (!validStatuses.includes(admin_status)) return res.status(400).json({ message: 'Statut admin invalide' });

  try {
    const [beneficiaireRows] = await db.execute(
      `SELECT association_id, nom, prenom FROM beneficiaires WHERE id = ?`,
      [req.params.id]
    );

    if (beneficiaireRows.length === 0) return res.status(404).json({ message: 'Bénéficiaire non trouvé' });

    const associationId = beneficiaireRows[0].association_id;
    const beneficiaireName = `${beneficiaireRows[0].nom} ${beneficiaireRows[0].prenom}`;

    await db.execute(
      `UPDATE beneficiaires SET admin_status = ? WHERE id = ?`,
      [admin_status, req.params.id]
    );

    // Notification pour l'association
    await db.execute(
      `INSERT INTO notification (association_id, beneficiaire_id, type, message, is_read, created_at)
       VALUES (?, ?, 'admin_update', ?, 0, NOW())`,
      [associationId, req.params.id, `L'admin a changé le statut du bénéficiaire "${beneficiaireName}" en ${admin_status}`]
    );

    res.json({ message: 'Statut admin mis à jour et notification envoyée à l’association' });
  } catch (err) {
    console.error('Erreur serveur PUT /admin/beneficiaires/:id', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};
