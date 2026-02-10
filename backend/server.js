import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';

// Routes
import adminRoutes from './routes/admin.js';
import adminBeneficiairesRouter from './routes/adminBeneficiaires.js';
import demandesRoutes from './routes/demandes.js';
import associationsRoutes from './routes/associations.js';
import dashboardRoutes from './routes/dashboard.js';
import avocatRoutes from './routes/avocat.js';
import publicRoutes from './routes/public.js';
import beneficiairesRoutes from './routes/beneficiaires.js';
import notificationRoutes from './routes/notification.js'; // <-- Nouvelle route

dotenv.config();
const app = express();

// Parser JSON & form-data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));

// Dossier uploads
app.use('/uploads', express.static(path.join(path.resolve(), 'uploads')));

// Routes API
app.use('/admin', adminRoutes);
app.use('/admin/beneficiaires', adminBeneficiairesRouter); // admin beneficiaires
app.use('/demandes', demandesRoutes);
app.use('/associations', associationsRoutes);
app.use('/association', dashboardRoutes);
app.use('/avocat', avocatRoutes);
app.use('/public', publicRoutes);
app.use('/beneficiaires', beneficiairesRoutes); // association beneficiaires
app.use('/api/notification', notificationRoutes); // <-- Route notifications

// Test serveur
app.get('/', (req, res) => {
  res.send('✅ Backend association sécurisé OK');
});

// Lancer serveur
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Serveur lancé sur http://localhost:${PORT}`));
