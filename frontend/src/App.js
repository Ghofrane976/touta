import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';

// Pages
import HomePage from './pages/HomePage';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import AvocatDashboard from './pages/AvocatDashboard';
import AssociationDashboard from './pages/DashboardAssociation';
import AssociationPage from './pages/AssociationPage';
import AssociationListPage from './pages/AssociationsListPage'; // 🔹 nouveau
import DemandeFormPage from './pages/DemandeFormPage'; // 🔹 nouveau

function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/avocat/dashboard" element={<AvocatDashboard />} />
          <Route path="/association/dashboard" element={<AssociationDashboard />} />

          {/* 🔹 Liste de toutes les associations */}
          <Route path="/associations" element={<AssociationListPage />} />

          {/* 🔹 Page d'une association (bénéficiaires) */}
          <Route path="/association/:id" element={<AssociationPage />} />
          <Route path="/demande" element={<DemandeFormPage />} /> {/* 🔹 route du formulaire */}
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
