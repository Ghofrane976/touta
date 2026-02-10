import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const AvocatDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [demandes, setDemandes] = useState([]);
  const [beneficiaires, setBeneficiaires] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showDemandes, setShowDemandes] = useState(false);
  const [showBeneficiaires, setShowBeneficiaires] = useState(false);

  const [searchDemandes, setSearchDemandes] = useState('');
  const [searchBeneficiaires, setSearchBeneficiaires] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'avocat') {
      logout();
      navigate('/login');
      return;
    }

    const fetchData = async () => {
      try {
        const [resDemandes, resBeneficiaires] = await Promise.all([
          axios.get('http://localhost:5000/demandes', { headers: { Authorization: `Bearer ${user.token}` } }),
          axios.get('http://localhost:5000/avocat/beneficiaires', { headers: { Authorization: `Bearer ${user.token}` } })
        ]);
        setDemandes(resDemandes.data);
        setBeneficiaires(resBeneficiaires.data);
      } catch (err) {
        console.error(err);
        logout();
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, logout, navigate]);

  const handleChangeStatut = async (id, statut, type) => {
    if (!window.confirm(`Voulez-vous vraiment changer le statut en "${statut}" ?`)) return;
    try {
      let url = '';
      let body = {};
      if (type === 'demande') {
        url = `http://localhost:5000/demandes/status/${id}`;
        body = { statut_avocat: statut };
      } else {
        url = `http://localhost:5000/avocat/beneficiaires/${id}`;
        body = { decision: statut };
      }
      await axios.put(url, body, { headers: { Authorization: `Bearer ${user.token}` } });
      if (type === 'demande') {
        setDemandes(prev => prev.map(d => d.id === id ? { ...d, statut_avocat: statut } : d));
      } else {
        setBeneficiaires(prev => prev.map(b => b.id === id ? { ...b, avocat_status: statut } : b));
      }
      alert('Statut mis à jour');
    } catch (err) {
      console.error(err);
      alert('Erreur de mise à jour');
    }
  };

  const downloadFile = async (id, field) => {
  try {
    const res = await axios.get(`http://localhost:5000/demandes/download/${id}/${field}`, {
      headers: { Authorization: `Bearer ${user.token}` },
      responseType: 'blob', // Important pour recevoir le fichier correctement
    });

    // Récupération du nom du fichier depuis le header Content-Disposition
    const disposition = res.headers['content-disposition'];
    let fileName = field; // fallback
    if (disposition && disposition.includes('filename=')) {
      fileName = disposition
        .split('filename=')[1]
        .replace(/"/g, '')
        .trim();
    }

    // Création d'un lien temporaire pour déclencher le téléchargement
    const url = window.URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Libération de l'objet blob
    window.URL.revokeObjectURL(url);
  } catch (err) {
    console.error(err);
    alert('Impossible de télécharger le document');
  }
};

  if (loading) return <p>Chargement...</p>;

  const filteredDemandes = demandes.filter(d =>
    d.nom_association?.toLowerCase().includes(searchDemandes.toLowerCase()) ||
    d.email?.toLowerCase().includes(searchDemandes.toLowerCase())
  );

  const filteredBeneficiaires = beneficiaires.filter(b =>
    b.nom?.toLowerCase().includes(searchBeneficiaires.toLowerCase()) ||
    b.prenom?.toLowerCase().includes(searchBeneficiaires.toLowerCase()) ||
    b.cin?.includes(searchBeneficiaires) ||
    b.association_nom?.toLowerCase().includes(searchBeneficiaires.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: '#f7f7f7' }}>
      {/* Partie gauche - Carte des boutons */}
      <div style={{ display: 'flex', minHeight: '100vh' }}>
  {/* ===== PARTIE GAUCHE - MENU SIMPLE ===== */}
  <div style={{
    width: '220px',
    backgroundColor: '#87CEFA',
    padding: '20px',
    boxShadow: '2px 0 10px rgba(0,0,0,0.05)',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    height: '100vh'
  }}>
    <div
      onClick={() => { setShowDemandes(true); setShowBeneficiaires(false); }}
      style={{
        cursor: 'pointer',
        fontWeight: showDemandes ? 'bold' : 'normal',
        color: showDemandes ? '#FFD700' : '#333'
      }}
    >
      Demandes
    </div>
    <div
      onClick={() => { setShowDemandes(false); setShowBeneficiaires(true); }}
      style={{
        cursor: 'pointer',
        fontWeight: showBeneficiaires ? 'bold' : 'normal',
        color: showBeneficiaires ? '#FFD700' : '#333'
      }}
    >
      Bénéficiaires
    </div>
  </div>

  {/* ===== PARTIE DROITE - CONTENU ===== */}
  <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }}>
    {showDemandes && (
      <>
        {/* ici ton code pour afficher les demandes */}
      </>
    )}
    {showBeneficiaires && (
      <>
        {/* ici ton code pour afficher les bénéficiaires */}
      </>
    )}
  </div>
</div>

      {/* Partie droite - Affichage principal */}
      <div style={{ flex: 1 }}>
        <h2>Dashboard Avocat ⚖️</h2>

        {showDemandes && (
          <div>
            <input type="text" placeholder="Rechercher (association / email)..." value={searchDemandes} onChange={e => setSearchDemandes(e.target.value)} style={searchStyle} />
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th>Nom Association</th>
                  <th>Email</th>
                  <th>Statut</th>
                  <th>Actions</th>
                  <th>Documents</th>
                </tr>
              </thead>
              <tbody>
                {filteredDemandes.map(d => (
                  <tr key={d.id}>
                    <td>{d.nom_association}</td>
                    <td>{d.email}</td>
                    <td>{d.statut_avocat || 'En attente'}</td>
                    <td>
                      <button style={btnStyleApprove} onClick={() => handleChangeStatut(d.id,'legale','demande')}>Légale</button>
                      <button style={btnStyleReject} onClick={() => handleChangeStatut(d.id,'illegale','demande')}>Illégale</button>
                    </td>
                    <td>{['doc_statut','doc_autorisation','doc_registre','doc_cin'].map(doc => (
                      <button key={doc} onClick={() => downloadFile(d.id, doc)} style={btnDoc}>{doc}</button>
                    ))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {showBeneficiaires && (
  <div>
    <input
      type="text"
      placeholder="Rechercher (nom / prénom / CIN / association)..." 
      value={searchBeneficiaires} 
      onChange={e => setSearchBeneficiaires(e.target.value)} 
      style={searchStyle} 
    />
    <table style={tableStyle}>
      <thead>
        <tr>
          <th>Association</th>
          <th>Nom</th>
          <th>Prénom</th>
          <th>CIN</th>
          <th>Date de naissance</th>
          <th>Genre</th>
          <th>Téléphone</th>
          <th>Adresse</th>
          <th>Situation familiale</th>
          <th>Description</th>
          <th>Statut</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {filteredBeneficiaires.map(b => (
          <tr key={b.id}>
            <td>{b.association_nom || '-'}</td>
            <td>{b.nom || '-'}</td>
            <td>{b.prenom || '-'}</td>
            <td>{b.cin || '-'}</td>
            <td>{b.date_naissance ? new Date(b.date_naissance).toLocaleDateString() : '-'}</td>
            <td>{b.genre || '-'}</td>
            <td>{b.telephone || '-'}</td>
            <td>{b.adresse || '-'}</td>
            <td>{b.situation_familiale || '-'}</td>
            <td>{b.description || '-'}</td>
            <td>{b.avocat_status || 'En attente'}</td>
            <td>
              <button style={btnStyleApprove} onClick={() => handleChangeStatut(b.id,'legale','beneficiaire')}>Légale</button>
              <button style={btnStyleReject} onClick={() => handleChangeStatut(b.id,'illegale','beneficiaire')}>Illégale</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)}
      </div>
    </div>
  );
};

// Styles
const tableStyle = { width:'100%', borderCollapse:'collapse', marginTop:'15px' };
const btnToggle = { padding:'10px 15px', cursor:'pointer', borderRadius:'6px', border:'none', background:'#f0f0f0', fontWeight:'bold', transition:'0.3s' };
const btnStyleApprove = { padding:'5px 10px', background:'#4CAF50', color:'#fff', border:'none', marginRight:'5px', cursor:'pointer', borderRadius:'4px' };
const btnStyleReject = { padding:'5px 10px', background:'#f44336', color:'#fff', border:'none', cursor:'pointer', borderRadius:'4px' };
const btnDoc = { padding:'3px 5px', marginRight:'5px', cursor:'pointer', borderRadius:'3px' };
const searchStyle = { padding:'8px', width:'100%', marginBottom:'10px', display:'block', boxSizing:'border-box', borderRadius:'4px', border:'1px solid #ccc' };

export default AvocatDashboard;

