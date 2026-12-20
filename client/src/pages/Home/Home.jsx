import {switchDemo,demoRole} from '../../services/demo';
// src/pages/Home/Home.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { jobsAPI } from '../../services/api';
import JobCard from '../../components/JobCard/JobCard';
import {
  FiSearch, FiMapPin, FiArrowRight, FiBriefcase,
  FiStar
} from 'react-icons/fi';
import styles from './Home.module.css';

const CATEGORIES = [
  { name: 'Technology', icon: '💻' },
  { name: 'Marketing', icon: '📢' },
  { name: 'Finance', icon: '💰' },
  { name: 'Healthcare', icon: '🏥' },
  { name: 'Design', icon: '🎨' },
  { name: 'Education', icon: '📚' },
  { name: 'Engineering', icon: '⚙️' },
  { name: 'Sales', icon: '📈' },
];

const WHY_US = [
  { title: 'Employer profiles', desc: 'Read about the employer before applying.' },
  { title: 'Smart Job Matching', desc: 'Get job recommendations based on your skills and experience.' },
  { title: 'Easy Apply', desc: 'Apply with one click using your uploaded resume.' },
  { title: 'Real-time Updates', desc: 'Track your application status in real time.' },
];

const Home = () => {
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [failed,setFailed] = useState(false);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    jobsAPI.getFeatured()
      .then(({ data }) => setFeaturedJobs(data.jobs || []))
      .catch(() => setFailed(true))
      .finally(() => setLoadingJobs(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (location) params.set('location', location);
    navigate(`/jobs?${params.toString()}`);
  };

  return (
    <div className={styles.home}>
      {/* ── Hero ── */}
      <section className={styles.hero}>
        <div className={`container ${styles.heroContent}`}>
          {!demoRole && <button type="button" className="btn btn-secondary" style={{marginBottom:18}} onClick={()=>switchDemo('jobseeker')}>Try demo · No sign-up <FiArrowRight /></button>}
          <h1 className={styles.heroTitle}>
            Find Your <span className={styles.accent}>Dream Job</span><br />
            Start Your Journey Today
          </h1>
          <p className={styles.heroSubtitle}>
            Connect with top companies, discover opportunities that match your skills,
            and take the next step in your career.
          </p>

          {/* Search Box */}
          <form onSubmit={handleSearch} className={styles.searchBox}>
            <div className={styles.searchField}>
              <FiSearch className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Job title, skills, or company"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className={styles.searchDivider} />
            <div className={styles.searchField}>
              <FiMapPin className={styles.searchIcon} />
              <input
                type="text"
                placeholder="City or Remote"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <button type="submit" className={`btn btn-primary ${styles.searchBtn}`}>
              Search Jobs
            </button>
          </form>

          <div className={styles.heroTags}>
            <span>Popular:</span>
            {['React Developer', 'Data Analyst', 'UI Designer', 'Product Manager'].map(tag => (
              <button key={tag} className={styles.tag}
                onClick={() => navigate(`/jobs?search=${tag}`)}>
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Floating cards decoration */}
        <div className={styles.heroDecor}>
          <div className={styles.floatCard}>
            <FiBriefcase /> <span>New Jobs Daily</span>
          </div>
          <div className={`${styles.floatCard} ${styles.floatCard2}`}>
            <FiStar /> <span>Top Companies</span>
          </div>
        </div>
      </section>

      {/* ── Categories ── */}
      <section className={styles.section}>
        <div className="container">
          <div className="section-header">
            <h2>Browse by Category</h2>
            <p>Explore opportunities across industries tailored to your expertise</p>
          </div>
          <div className={styles.categoriesGrid}>
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.name}
                to={`/jobs?category=${cat.name}`}
                className={styles.categoryCard}
              >
                <span className={styles.catIcon}>{cat.icon}</span>
                <span className={styles.catName}>{cat.name}</span>

              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Featured Jobs ── */}
      <section className={`${styles.section} ${styles.bgLight}`}>
        <div className="container">
          <div className="section-header">
            <h2>Featured Jobs</h2>
            <p>Hand-picked opportunities from top employers</p>
          </div>

          {loadingJobs ? (
            <div className="flex justify-center" style={{ padding: '40px' }}>
              <div className="spinner" />
            </div>
          ) : failed ? <div className="empty-state">Unable to load live listings. <button className="btn btn-secondary" onClick={()=>window.location.reload()}>Retry</button></div> : featuredJobs.length === 0 ? (
            <div className="empty-state">
              <h3>No jobs posted yet</h3>
              <p>Check back soon — companies are actively hiring!</p>
            </div>
          ) : (
            <div className="grid-3">
              {featuredJobs.map((job) => (
                <JobCard key={job._id} job={job} />
              ))}
            </div>
          )}

          <div className={styles.viewAllWrap}>
            <Link to="/jobs" className="btn btn-secondary btn-lg">
              View All Jobs <FiArrowRight />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Why Us ── */}
      <section className={styles.section}>
        <div className="container">
          <div className="section-header">
            <h2>Why Choose CareerConnect?</h2>
            <p>Everything you need to land your next great opportunity</p>
          </div>
          <div className="grid-4">
            {WHY_US.map((item, i) => (
              <div key={i} className={styles.whyCard}>
                <div className={styles.whyNum}>0{i + 1}</div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className={styles.ctaSection}>
        <div className="container">
          <div className={styles.ctaCard}>
            <div className={styles.ctaContent}>
              <h2>Ready to take the next step?</h2>
              <p>Join CareerConnect — it's free. Start applying in minutes.</p>
            </div>
            <div className={styles.ctaBtns}>
              <Link to="/register" className="btn btn-primary btn-lg">Find Jobs</Link>
              <Link to="/register?role=recruiter" className="btn btn-secondary btn-lg">Post a Job</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
