import { useState } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import './HomePage.css'; // tu peux garder le même style

const DemandeFormPage = () => {
  const [formData, setFormData] = useState({
    nom_association: '',
    email: '',
    telephone: '',
    adresse: '',
    responsable: '',
    doc_statut: null,
    doc_autorisation: null,
    doc_registre: null,
    doc_cin: null
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (files) {
      setFormData({ ...formData, [name]: files[0] });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = new FormData();
      Object.keys(formData).forEach(key => {
        if (formData[key]) data.append(key, formData[key]);
      });

      const res = await axios.post('http://localhost:5000/demandes', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      Swal.fire({
        icon: 'success',
        title: 'Succès',
        text: res.data.message,
        timer: 2500,
        showConfirmButton: false
      });

      setFormData({
        nom_association: '',
        email: '',
        telephone: '',
        adresse: '',
        responsable: '',
        doc_statut: null,
        doc_autorisation: null,
        doc_registre: null,
        doc_cin: null
      });

    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: err.response?.data?.message || 'Erreur serveur',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="homepage-container">
      <h1>Ajouter une demande</h1>
      <form onSubmit={handleSubmit} className="request-form">
        <input type="text" name="nom_association" placeholder="Nom association" value={formData.nom_association} onChange={handleChange} required />
        <input type="email" name="email" placeholder="Email" value={formData.email} onChange={handleChange} required />
        <input type="text" name="telephone" placeholder="Téléphone" value={formData.telephone} onChange={handleChange} required />
        <textarea name="adresse" placeholder="Adresse" value={formData.adresse} onChange={handleChange} required />
        <input type="text" name="responsable" placeholder="Responsable" value={formData.responsable} onChange={handleChange} required />

        <label>Document Statut:</label>
        <input type="file" name="doc_statut" onChange={handleChange} required />
        <label>Document Autorisation:</label>
        <input type="file" name="doc_autorisation" onChange={handleChange} required />
        <label>Document Registre:</label>
        <input type="file" name="doc_registre" onChange={handleChange} required />
        <label>Document CIN:</label>
        <input type="file" name="doc_cin" onChange={handleChange} required />

        <button type="submit" disabled={loading}>
          {loading ? 'Envoi...' : 'Envoyer la demande'}
        </button>
      </form>
    </div>
  );
};

export default DemandeFormPage;
