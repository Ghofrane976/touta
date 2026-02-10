import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './HomePage.css';

const AssociationsListPage = () => {
  const [associations, setAssociations] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAssociations = async () => {
      try {
        const res = await axios.get('http://localhost:5000/associations/public');
        setAssociations(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAssociations();
  }, []);

  return (
    <div className="homepage-container">
      <h1>Liste des Associations</h1>
      {loading ? (
        <p>Chargement...</p>
      ) : (
        <div className="assoc-grid">
          {associations.map((assoc) => (
            <div
              key={assoc.id}
              className="assoc-card"
              onClick={() => navigate(`/association/${assoc.id}`)} // 🔹 Redirection vers la page des bénéficiaires
              style={{ cursor: 'pointer' }}
            >
              <h3>{assoc.nom}</h3>
              <p>{assoc.email}</p>
              <p>{assoc.telephone}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AssociationsListPage;
