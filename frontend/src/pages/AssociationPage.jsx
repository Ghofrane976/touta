import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const AssociationPage = () => {
  const { id } = useParams();
  const [beneficiaires, setBeneficiaires] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBeneficiaires = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/beneficiaires/public/${id}`);
        setBeneficiaires(res.data);
      } catch (err) {
        console.error('Erreur récupération bénéficiaires:', err);
        setBeneficiaires([]);
      } finally {
        setLoading(false);
      }
    };
    fetchBeneficiaires();
  }, [id]);

  return (
    <div style={{ padding: '20px' }}>
      <h1 style={{ textAlign: 'center', color: '#333' }}>Bénéficiaires approuvés</h1>

      {loading ? (
        <p style={{ textAlign: 'center' }}>Chargement...</p>
      ) : beneficiaires.length === 0 ? (
        <p style={{ textAlign: 'center', color: '#777' }}>Aucun bénéficiaire approuvé pour cette association</p>
      ) : (
        <div style={gridStyle}>
          {beneficiaires.map((b) => (
            <div key={b.id} style={cardStyle}>
              <h3 style={{ color: '#4CAF50' }}>{b.nom} {b.prenom}</h3>
              <p><strong>CIN:</strong> {b.cin || '-'}</p>
              <p><strong>Date de naissance:</strong> {b.date_naissance ? b.date_naissance.split('T')[0] : '-'}</p>
              <p><strong>Genre:</strong> {b.genre || '-'}</p>
              <p><strong>Téléphone:</strong> {b.telephone || '-'}</p>
              <p><strong>Adresse:</strong> {b.adresse || '-'}</p>
              <p><strong>Situation familiale:</strong> {b.situation_familiale || '-'}</p>
              <p><strong>Description:</strong> {b.description || '-'}</p>
              <p><strong>Montant à collecter:</strong> {b.montant_a_collecter ? `${b.montant_a_collecter} DT` : '-'}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// 🔹 Styles
const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
  gap: '20px',
  marginTop: '20px'
};

const cardStyle = {
  border: '1px solid #ddd',
  borderRadius: '10px',
  padding: '20px',
  textAlign: 'center',
  boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
  backgroundColor: '#f9f9f9',
  transition: 'transform 0.2s, box-shadow 0.2s',
  cursor: 'default'
};

// Ajout d'un effet hover pour les cartes
cardStyle[':hover'] = {
  transform: 'translateY(-5px)',
  boxShadow: '0 8px 16px rgba(0,0,0,0.2)'
};

export default AssociationPage;
