import { useState, useContext } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { AuthContext } from '../context/AuthContext';

const AddBeneficiaireForm = ({ onClose }) => {
  const { user } = useContext(AuthContext);

  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    telephone: '',
    description: '',
    cin: '',
    date_naissance: '',
    adresse: '',
    genre: 'homme',
    situation_familiale: '',
    montant_a_collecter: '' // ← Champ Montant ajouté
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(
        'http://localhost:5000/beneficiaires',
        formData,
        { headers: { Authorization: `Bearer ${user.token}` } }
      );

      Swal.fire('Succès', 'Bénéficiaire ajouté', 'success');
      onClose();
    } catch (err) {
      console.error(err);
      Swal.fire('Erreur', 'Erreur serveur', 'error');
    }
  };

  return (
    <form onSubmit={handleSubmit} style={formStyle}>
      <h3>Ajouter un bénéficiaire</h3>

      <input
        name="nom"
        placeholder="Nom"
        value={formData.nom}
        onChange={handleChange}
        required
      />
      <input
        name="prenom"
        placeholder="Prénom"
        value={formData.prenom}
        onChange={handleChange}
        required
      />
      <input
        name="telephone"
        placeholder="Téléphone"
        value={formData.telephone}
        onChange={handleChange}
        required
      />
      <textarea
        name="description"
        placeholder="Description / Cas personnel"
        value={formData.description}
        onChange={handleChange}
        required
      />
      <input
        name="cin"
        placeholder="CIN"
        value={formData.cin}
        onChange={handleChange}
      />
      <input
        name="date_naissance"
        type="date"
        placeholder="Date de naissance"
        value={formData.date_naissance}
        onChange={handleChange}
      />
      <input
        name="adresse"
        placeholder="Adresse"
        value={formData.adresse}
        onChange={handleChange}
      />
      <select
        name="genre"
        value={formData.genre}
        onChange={handleChange}
      >
        <option value="homme">Homme</option>
        <option value="femme">Femme</option>
      </select>
      <input
        name="situation_familiale"
        placeholder="Situation familiale"
        value={formData.situation_familiale}
        onChange={handleChange}
      />
      <input
        name="montant_a_collecter"
        type="number"
        placeholder="Montant à collecter"
        value={formData.montant_a_collecter}
        onChange={handleChange}
      />

      <div style={{ marginTop: '10px' }}>
        <button type="submit">Ajouter</button>
        <button type="button" onClick={onClose} style={{ marginLeft: '10px' }}>Annuler</button>
      </div>
    </form>
  );
};

const formStyle = {
  background: '#fff',
  padding: '20px',
  borderRadius: '8px',
  maxWidth: '400px',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px'
};

export default AddBeneficiaireForm;
