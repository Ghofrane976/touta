import { useEffect, useState, useContext, useCallback } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import AddBeneficiaireForm from '../components/AddBeneficiaireForm';

const DashboardAssociation = () => {
  const { user } = useContext(AuthContext);
  const [data, setData] = useState(null);
  const [beneficiaires, setBeneficiaires] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeSection, setActiveSection] = useState('liste'); // 'liste' ou 'ajouter'
  const [editBeneficiaire, setEditBeneficiaire] = useState(null);

  // 🔹 Fetch infos association
  const fetchData = useCallback(async () => {
    try {
      const res = await axios.get('http://localhost:5000/association/dashboard', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setData(res.data);
    } catch (err) { console.error(err); }
  }, [user]);

  // 🔹 Fetch bénéficiaires
  const fetchBeneficiaires = useCallback(async () => {
    try {
      const res = await axios.get('http://localhost:5000/beneficiaires', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setBeneficiaires(res.data);
    } catch (err) { console.error(err); }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'association') {
      Promise.all([fetchData(), fetchBeneficiaires()]).finally(() => setLoading(false));
    }
  }, [user, fetchData, fetchBeneficiaires]);

  if (loading) return <p>Chargement du dashboard...</p>;

  const badgeStyle = (status) => {
    if (status === 'accepté') return { color: 'green', fontWeight: 'bold' };
    if (status === 'refusé') return { color: 'red', fontWeight: 'bold' };
    return { color: 'orange', fontWeight: 'bold' };
  };

  const filteredBeneficiaires = beneficiaires.filter(b =>
    b.beneficiaire_nom?.toLowerCase().includes(search.toLowerCase()) ||
    b.prenom?.toLowerCase().includes(search.toLowerCase()) ||
    b.cin?.includes(search) ||
    b.telephone?.includes(search)
  );

  const handleDeleteBeneficiaire = async (id) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce bénéficiaire ?')) return;
    try {
      await axios.delete(`http://localhost:5000/beneficiaires/${id}`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setBeneficiaires(prev => prev.filter(b => b.id !== id));
      alert('Bénéficiaire supprimé avec succès');
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Erreur lors de la suppression');
    }
  };

  const handleUpdateBeneficiaire = async (e) => {
    e.preventDefault();
    if (!editBeneficiaire) return;

    const body = {};
    ['beneficiaire_nom','prenom','cin','telephone','adresse','genre','description','situation_familiale','date_naissance','montant_a_collecter']
      .forEach(key => {
        if (editBeneficiaire[key] !== undefined && editBeneficiaire[key] !== null && editBeneficiaire[key] !== '')
          body[key === 'beneficiaire_nom' ? 'nom' : key] = editBeneficiaire[key];
      });

    try {
      await axios.put(`http://localhost:5000/beneficiaires/${editBeneficiaire.id}`, body, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setEditBeneficiaire(null);
      fetchBeneficiaires();
      alert('Bénéficiaire mis à jour avec succès');
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la modification');
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      {/* ===== PARTIE GAUCHE - MENU ===== */}
      <div style={{
        width: '220px',
        backgroundColor: '#87CEFA',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '15px'
      }}>
        <h3 style={{ color:'#fff' }}>Menu</h3>
        <span style={menuLinkStyle} onClick={() => setActiveSection('ajouter')}>
          ➕ Ajouter bénéficiaire
        </span>
        <span style={menuLinkStyle} onClick={() => setActiveSection('liste')}>
          📋 Liste bénéficiaires
        </span>
      </div>

      {/* ===== PARTIE DROITE - CONTENU ===== */}
      <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }}>
        <h2>Bienvenue, {data.nom} 🎉</h2>
        <ul>
          <li><strong>Email :</strong> {data.email}</li>
          <li><strong>Téléphone :</strong> {data.telephone}</li>
          <li><strong>Adresse :</strong> {data.adresse}</li>
          <li><strong>Responsable :</strong> {data.responsable}</li>
        </ul>

        <hr />

        {activeSection === 'ajouter' && (
          <AddBeneficiaireForm onClose={() => fetchBeneficiaires()} />
        )}

        {activeSection === 'liste' && (
          <div>
            <input
              type="text"
              placeholder="🔍 Rechercher..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={searchStyle}
            />
            <h3>Liste des bénéficiaires</h3>
            {filteredBeneficiaires.length === 0 ? (
              <p>Aucun bénéficiaire trouvé</p>
            ) : (
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th>Nom</th>
                    <th>Prénom</th>
                    <th>CIN</th>
                    <th>Date Naissance</th>
                    <th>Genre</th>
                    <th>Téléphone</th>
                    <th>Adresse</th>
                    <th>Situation familiale</th>
                    <th>Description</th>
                    <th>Montant à collecter</th>
                    <th>Statut Avocat</th>
                    <th>Statut Admin</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBeneficiaires.map(b => (
                    <tr key={b.id}>
                      <td>{b.beneficiaire_nom}</td>
                      <td>{b.prenom}</td>
                      <td>{b.cin || '-'}</td>
                      <td>{b.date_naissance ? new Date(b.date_naissance).toLocaleDateString() : '-'}</td>
                      <td>{b.genre || '-'}</td>
                      <td>{b.telephone}</td>
                      <td>{b.adresse || '-'}</td>
                      <td>{b.situation_familiale || '-'}</td>
                      <td>{b.description || '-'}</td>
                      <td>{b.montant_a_collecter ?? '-'}</td>
                      <td style={tdCenter}><span style={badgeStyle(b.avocat_status)}>{b.avocat_status || 'pending'}</span></td>
                      <td style={tdCenter}><span style={badgeStyle(b.admin_status)}>{b.admin_status || 'pending'}</span></td>
                      <td>
                        <button style={editBtnStyle} onClick={() => setEditBeneficiaire(b)}>✏️ Modifier</button>
                        <button style={{...editBtnStyle, background:'#f44336', marginLeft:'5px'}} onClick={() => handleDeleteBeneficiaire(b.id)}>🗑️ Supprimer</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Modal modification */}
        {editBeneficiaire && (
          <div style={modalStyle}>
            <div style={modalContentStyle}>
              <h3>Modifier bénéficiaire</h3>
              <form onSubmit={handleUpdateBeneficiaire}>
                <input type="text" placeholder="Nom" value={editBeneficiaire.beneficiaire_nom || ''} onChange={e => setEditBeneficiaire({...editBeneficiaire, beneficiaire_nom: e.target.value})}/>
                <input type="text" placeholder="Prénom" value={editBeneficiaire.prenom || ''} onChange={e => setEditBeneficiaire({...editBeneficiaire, prenom: e.target.value})}/>
                <input type="text" placeholder="CIN" value={editBeneficiaire.cin || ''} onChange={e => setEditBeneficiaire({...editBeneficiaire, cin: e.target.value})}/>
                <input type="date" placeholder="Date de naissance" value={editBeneficiaire.date_naissance ? editBeneficiaire.date_naissance.split('T')[0] : ''} onChange={e => setEditBeneficiaire({...editBeneficiaire, date_naissance: e.target.value})}/>
                <input type="text" placeholder="Genre" value={editBeneficiaire.genre || ''} onChange={e => setEditBeneficiaire({...editBeneficiaire, genre: e.target.value})}/>
                <input type="text" placeholder="Téléphone" value={editBeneficiaire.telephone || ''} onChange={e => setEditBeneficiaire({...editBeneficiaire, telephone: e.target.value})}/>
                <input type="text" placeholder="Adresse" value={editBeneficiaire.adresse || ''} onChange={e => setEditBeneficiaire({...editBeneficiaire, adresse: e.target.value})}/>
                <input type="text" placeholder="Situation familiale" value={editBeneficiaire.situation_familiale || ''} onChange={e => setEditBeneficiaire({...editBeneficiaire, situation_familiale: e.target.value})}/>
                <textarea placeholder="Description" value={editBeneficiaire.description || ''} onChange={e => setEditBeneficiaire({...editBeneficiaire, description: e.target.value})}/>
                <input type="number" placeholder="Montant à collecter" value={editBeneficiaire.montant_a_collecter || ''} onChange={e => setEditBeneficiaire({...editBeneficiaire, montant_a_collecter: e.target.value})}/>
                <div style={{ marginTop:'10px' }}>
                  <button type="submit" style={btnStyle}>Enregistrer</button>
                  <button type="button" style={{...btnStyle, background:'gray', marginLeft:'10px'}} onClick={()=>setEditBeneficiaire(null)}>Annuler</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ===== Styles =====
const menuLinkStyle = {
  color: '#fff',
  cursor: 'pointer',
  textDecoration: 'underline',
  padding: '5px 0',
  fontSize: '16px'
};

const btnStyle = { padding:'10px 15px', background:'#4CAF50', color:'#fff', border:'none', cursor:'pointer', borderRadius:'4px' };
const editBtnStyle = { padding:'5px 10px', background:'#2196F3', color:'#fff', border:'none', cursor:'pointer', borderRadius:'4px' };
const tableStyle = { width:'100%', borderCollapse:'collapse', marginTop:'15px' };
const tdCenter = { textAlign:'center' };
const searchStyle = { padding:'8px', width:'300px', marginBottom:'10px' };
const modalStyle = { position:'fixed', top:0,left:0,width:'100%',height:'100%',background:'rgba(0,0,0,0.5)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000 };
const modalContentStyle = { background:'#fff', padding:'20px', borderRadius:'6px', width:'400px' };

export default DashboardAssociation;
