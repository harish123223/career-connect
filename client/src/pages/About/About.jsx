// src/pages/About/About.jsx
import { Link } from 'react-router-dom';
import styles from './About.module.css';

const About = () => (
  <div className={styles.page}>
    <div className="container">
      <section className={styles.hero}>
        <h1>About CareerConnect</h1>
        <p>We're on a mission to connect ambitious professionals with companies that value their talent. Built for India's growing workforce.</p>
      </section>

      <div className={styles.grid}>
        {[
          { emoji: '🎯', title: 'Our Mission', desc: 'To simplify the job search experience and help every professional find meaningful work — whether fresher or experienced.' },
          { emoji: '👁️', title: 'Our Vision', desc: 'A future where no talented person is left undiscovered, and every company finds the right hire effortlessly.' },
          { emoji: '💡', title: 'Our Values', desc: 'Transparency, equality, and empowerment. We believe everyone deserves a fair shot at their dream career.' },
        ].map(c => (
          <div key={c.title} className={styles.card}>
            <div className={styles.cardEmoji}>{c.emoji}</div>
            <h3>{c.title}</h3>
            <p>{c.desc}</p>
          </div>
        ))}
      </div>

      <div className={styles.cta}>
        <h2>Join CareerConnect Today</h2>
        <p>Whether you're looking for a job or hiring talent, we've got you covered.</p>
        <div className={styles.ctaBtns}>
          <Link to="/register" className="btn btn-primary btn-lg">Get Started Free</Link>
          <Link to="/jobs" className="btn btn-secondary btn-lg">Browse Jobs</Link>
        </div>
      </div>
    </div>
  </div>
);

export default About;
