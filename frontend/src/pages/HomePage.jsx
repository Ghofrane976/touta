import './HomePage.css';
import welcomeImage from '../assets/welcome.jpg'; // 🔹 image principale
import icon1 from '../assets/icon1.png'; // 🔹 icône pour carte 1
import icon2 from '../assets/icon2.png'; // 🔹 icône pour carte 2
import icon3 from '../assets/icon3.png'; // 🔹 icône pour carte 3

const HomePage = () => {
  return (
    <div className="homepage-container">
      {/* Image principale */}
      <img 
        src={welcomeImage} 
        alt="Bienvenue" 
        className="homepage-image"
      />

      {/* 3 cartes en dessous */}
      <div className="cards-container">
        <div className="card">
          <img src={icon1} alt="Icone 1" className="card-icon" />
          <h3>Illuminez une vie</h3>
          <p>Chaque petit geste peut apporter un sourire à un enfant et de la joie à une famille.</p>
        </div>
        <div className="card">
          <img src={icon2} alt="Icone 2" className="card-icon" />
          <h3>Partagez l’espoir</h3>
          <p>Un simple acte de générosité peut changer le destin d’une personne et semer l’espoir.</p>
        </div>
        <div className="card">
          <img src={icon3} alt="Icone 3" className="card-icon" />
          <h3>Construisons l’avenir</h3>
          <p>En soutenant ceux dans le besoin, nous créons un futur plus juste et lumineux pour tous.</p>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
