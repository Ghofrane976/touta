import { Link, useNavigate } from 'react-router-dom';
import { useContext, useEffect, useState, useRef, useCallback } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';

// 🔹 Import du logo
import logo from '../assets/logo.png';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const searchRef = useRef(null);
  const notifRef = useRef(null);

  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // 🔹 Notifications
  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await axios.get('http://localhost:5000/api/notification', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setNotifications(res.data);
    } catch (err) {
      console.error('[Navbar] fetchNotifications error', err);
    }
  }, [user]);

  useEffect(() => {
    let interval;
    fetchNotifications();
    interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const unreadCount = notifications.filter(n => Number(n.is_read) === 0).length;

  const markAsRead = async (notificationId) => {
    if (!user) return;
    try {
      await axios.put(
        `http://localhost:5000/api/notification/read/${notificationId}`,
        {},
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, is_read: 1 } : n));
      await fetchNotifications();
    } catch (err) {
      console.error('[Navbar] Impossible de marquer la notification comme lue', err);
    }
  };

  // 🔹 Recherche associations
  useEffect(() => {
    const fetchSearchResults = async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        return;
      }
      try {
        const res = await axios.get(`http://localhost:5000/associations/public?search=${searchQuery}`);
        setSearchResults(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchSearchResults();
  }, [searchQuery]);

  // 🔹 Fermer dropdowns si clic dehors
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSearchDropdown(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <nav style={{ 
      padding: '10px 20px', 
      backgroundColor: '#87CEFA', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between' 
    }}>
      
      {/* 🔹 Logo */}
      <Link to="/" style={{ display: 'flex', alignItems: 'center' }}>
        <img src={logo} alt="Logo" style={{ height: '80px', marginRight: '30px' }} />
        <span style={{ fontWeight: 'bold', color: '#000' }}>HomePage</span>
      </Link>

      {/* 🔹 Barre de recherche */}
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', position: 'relative' }} ref={searchRef}>
        <div style={{ position: 'relative', width: '250px' }}>
          <input
            type="text"
            placeholder="Rechercher une association..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setShowSearchDropdown(true)}
            style={{ padding: '5px 10px', width: '100%', borderRadius: '5px', border: '1px solid #999' }}
          />
          {showSearchDropdown && searchResults.length > 0 && (
            <ul style={searchDropdownStyle}>
              {searchResults.map((assoc) => (
                <li
                  key={assoc.id}
                  onClick={() => {
                    navigate(`/association/${assoc.id}`);
                    setShowSearchDropdown(false);
                    setSearchQuery('');
                  }}
                  style={searchItemStyle}
                >
                  {assoc.nom}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 🔹 Boutons */}
      <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }} ref={notifRef}>
        
        {/* 🔹 Liens publics */}
        <Link to="/associations" style={{ marginRight: '20px', fontWeight: 'bold' }}>Associations</Link>
        <Link to="/demande" style={{ marginRight: '20px', fontWeight: 'bold' }}>Ajouter demande</Link>
        {!user && <Link to="/login">Login</Link>}

        {/* 🔹 Liens utilisateurs connectés */}
        {user && (
          <>
            {user.role === 'admin' && <Link to="/admin/dashboard" style={{ marginRight: '20px' }}>Dashboard Admin</Link>}
            {user.role === 'avocat' && <Link to="/avocat/dashboard" style={{ marginRight: '20px' }}>Dashboard Avocat</Link>}
            {user.role === 'association' && <Link to="/association/dashboard" style={{ marginRight: '20px' }}>Dashboard Association</Link>}

            {/* 🔔 Notifications */}
            <div style={{ position: 'relative', marginRight: '20px' }}>
              <button onClick={() => { setShowDropdown(!showDropdown); if (!showDropdown) fetchNotifications(); }} style={{ cursor: 'pointer', padding: '5px 10px', fontSize: '16px' }}>
                🔔 {unreadCount > 0 && <span style={{ color: 'red', fontWeight: 'bold' }}>({unreadCount})</span>}
              </button>
              {showDropdown && (
                <div style={notificationDropdownStyle}>
                  {notifications.length === 0 && <p style={{ textAlign: 'center' }}>Aucune notification</p>}
                  {notifications.map(n => (
                    <div
                      key={n.id}
                      style={{
                        padding: '5px',
                        borderBottom: '1px solid #eee',
                        cursor: 'pointer',
                        backgroundColor: Number(n.is_read) === 1 ? '#f9f9f9' : '#e6f7ff'
                      }}
                      onClick={async () => { if (Number(n.is_read) === 0) await markAsRead(n.id); }}
                      title={new Date(n.created_at).toLocaleString()}
                    >
                      <div style={{ fontSize: '13px' }}>{n.message}</div>
                      <div style={{ fontSize: '11px', color: '#666', marginTop: '4px' }}>{new Date(n.created_at).toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button onClick={handleLogout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
};

// 🔹 Styles
const searchDropdownStyle = {
  position: 'absolute',
  top: '35px',
  left: 0,
  right: 0,
  backgroundColor: '#fff',
  border: '1px solid #ccc',
  borderRadius: '5px',
  maxHeight: '250px',
  overflowY: 'auto',
  zIndex: 1000
};

const searchItemStyle = {
  padding: '8px 10px',
  cursor: 'pointer',
  borderBottom: '1px solid #eee',
  backgroundColor: '#fff'
};

const notificationDropdownStyle = {
  position: 'absolute',
  top: '35px',
  right: 0,
  width: '320px',
  maxHeight: '400px',
  overflowY: 'auto',
  backgroundColor: 'white',
  border: '1px solid #ccc',
  borderRadius: '5px',
  zIndex: 1000,
  padding: '10px'
};

export default Navbar;
