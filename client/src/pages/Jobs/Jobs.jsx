import {savedJobs} from '../../components/Bookmark';
import {useAuth} from '../../context/AuthContext';
import {switchDemo,demoRole} from '../../services/demo';
// src/pages/Jobs/Jobs.jsx
import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { jobsAPI } from '../../services/api';
import JobCard from '../../components/JobCard/JobCard';
import { FiSearch, FiMapPin, FiFilter, FiX } from 'react-icons/fi';
import styles from './Jobs.module.css';

const CATEGORIES = ['All', 'Technology', 'Marketing', 'Finance', 'Healthcare', 'Education', 'Design', 'Sales', 'Engineering', 'Customer Service', 'Other'];
const EXPERIENCE = ['All', 'Fresher', '0-1 years', '1-3 years', '3-5 years', '5-10 years', '10+ years'];
const JOB_TYPES = ['All', 'Full-time', 'Part-time', 'Remote', 'Internship', 'Contract', 'Freelance'];
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'salary', label: 'Highest Salary' },
];

const Jobs = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const {user}=useAuth();
  const version=useRef(0);
  const [failed,setFailed]=useState(false);
  const [savedOnly,setSavedOnly]=useState(false);
  const [saved,setSaved]=useState(()=>savedJobs(user));
  useEffect(()=>{
    const refresh=()=>setSaved(savedJobs(user));
    refresh();
    window.addEventListener('cc-saved',refresh);
    return ()=>window.removeEventListener('cc-saved',refresh);
  },[user]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    location: searchParams.get('location') || '',
    category: searchParams.get('category') || 'All',
    experience: 'All',
    jobType: 'All',
    sortBy: 'newest',
    page: 1,
  });

  const fetchJobs = useCallback(async () => {
    const seq=++version.current;
    setFailed(false);
    setLoading(true);
    try {
      const params = {};
      if (filters.search) params.search = filters.search;
      if (filters.location) params.location = filters.location;
      if (filters.category !== 'All') params.category = filters.category;
      if (filters.experience !== 'All') params.experience = filters.experience;
      if (filters.jobType !== 'All') params.jobType = filters.jobType;
      params.sortBy = filters.sortBy;
      params.page = filters.page;
      params.limit = 12;

      const { data } = await jobsAPI.getAll(params);
      if(seq!==version.current)return;
      setJobs(data.jobs || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
    } catch {
      if(seq!==version.current)return;
      setFailed(true);setTotal(0);setPages(1);setJobs([]);
    } finally {
      if(seq===version.current)setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    version.current++;
    const timer=setTimeout(fetchJobs,180);
    return ()=>{clearTimeout(timer);};
  }, [fetchJobs]);

  const handleFilterChange = (key, value) => {
    setSavedOnly(false);
    setFilters(prev => ({ ...prev, [key]: value, page: key==='page'?value:1 }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setSavedOnly(false);
    fetchJobs();
  };

  const clearFilters = () => {
    setFilters({ search: '', location: '', category: 'All', experience: 'All', jobType: 'All', sortBy: 'newest', page: 1 });
    setSearchParams({});
  };

  const hasActiveFilters = filters.category !== 'All' || filters.experience !== 'All' || filters.jobType !== 'All';

  return (
    <div className={styles.page}>
      {/* Search Header */}
      <div className={styles.searchHeader}>
        <div className="container">
          <h1 className={styles.heading}>Find Your Perfect Job</h1>
          <form className={styles.searchBar} onSubmit={handleSearch}>
            <div className={styles.searchField}>
              <FiSearch />
              <input
                placeholder="Job title, skills, or company"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
              {filters.search && (
                <button type="button" onClick={() => handleFilterChange('search', '')}><FiX size={14} /></button>
              )}
            </div>
            <div className={styles.searchDivider} />
            <div className={styles.searchField}>
              <FiMapPin />
              <input
                placeholder="Location or Remote"
                value={filters.location}
                onChange={(e) => handleFilterChange('location', e.target.value)}
              />
              {filters.location && (
                <button type="button" onClick={() => handleFilterChange('location', '')}><FiX size={14} /></button>
              )}
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
          </form>
        </div>
      </div>

      <div className="container">
        <div className={styles.layout}>
          {/* Sidebar Filters */}
          <aside className={`${styles.sidebar} ${showFilters ? styles.sidebarOpen : ''}`}>
            <div className={styles.sidebarHeader}>
              <h3>Filters</h3>
              {hasActiveFilters && (
                <button className={styles.clearBtn} onClick={clearFilters}>Clear all</button>
              )}
            </div>

            {/* Category */}
            <div className={styles.filterGroup}>
              <h4>Category</h4>
              {CATEGORIES.map(cat => (
                <label key={cat} className={styles.filterOption}>
                  <input
                    type="radio"
                    name="category"
                    checked={filters.category === cat}
                    onChange={() => handleFilterChange('category', cat)}
                  />
                  <span>{cat}</span>
                </label>
              ))}
            </div>

            <div className={styles.filterDivider} />

            {/* Job Type */}
            <div className={styles.filterGroup}>
              <h4>Job Type</h4>
              {JOB_TYPES.map(type => (
                <label key={type} className={styles.filterOption}>
                  <input
                    type="radio"
                    name="jobType"
                    checked={filters.jobType === type}
                    onChange={() => handleFilterChange('jobType', type)}
                  />
                  <span>{type}</span>
                </label>
              ))}
            </div>

            <div className={styles.filterDivider} />

            {/* Experience */}
            <div className={styles.filterGroup}>
              <h4>Experience</h4>
              {EXPERIENCE.map(exp => (
                <label key={exp} className={styles.filterOption}>
                  <input
                    type="radio"
                    name="experience"
                    checked={filters.experience === exp}
                    onChange={() => handleFilterChange('experience', exp)}
                  />
                  <span>{exp}</span>
                </label>
              ))}
            </div>
          </aside>

          {/* Job Listings */}
          <main className={styles.main}>
            {/* Toolbar */}
            <div className={styles.toolbar}>
              <p className={styles.count}>
                {savedOnly ? saved.length+' saved' : loading ? 'Loading...' : `${total} job${total !== 1 ? 's' : ''} found`}
              </p>
              <div className={styles.toolbarRight}>
                <button className="btn btn-ghost btn-sm" onClick={()=>setSavedOnly(!savedOnly)}>{savedOnly?'All jobs':'Saved ('+saved.length+')'}</button>
                <select
                  className={styles.sortSelect}
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                >
                  {SORT_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <button
                  className={`btn btn-ghost btn-sm ${styles.filterToggle}`}
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <FiFilter /> Filters
                </button>
              </div>
            </div>

            {/* Active Filter Tags */}
            {hasActiveFilters && (
              <div className={styles.activeFilters}>
                {filters.category !== 'All' && (
                  <span className={styles.filterTag}>
                    {filters.category}
                    <button onClick={() => handleFilterChange('category', 'All')}><FiX size={12} /></button>
                  </span>
                )}
                {filters.jobType !== 'All' && (
                  <span className={styles.filterTag}>
                    {filters.jobType}
                    <button onClick={() => handleFilterChange('jobType', 'All')}><FiX size={12} /></button>
                  </span>
                )}
                {filters.experience !== 'All' && (
                  <span className={styles.filterTag}>
                    {filters.experience}
                    <button onClick={() => handleFilterChange('experience', 'All')}><FiX size={12} /></button>
                  </span>
                )}
              </div>
            )}

            {/* Grid */}
            {savedOnly ? <div className={styles.jobGrid}>{saved.length ? saved.map(job=><JobCard key={job._id} job={job} />) : 'Bookmark a job to see it here.'}</div> : failed ? <div className="empty-state">Could not load jobs. <button className="btn btn-secondary" onClick={fetchJobs}>Retry</button></div> : loading ? (
              <><p>Connecting to the jobs server… {!demoRole && <button className="btn btn-secondary btn-sm" onClick={()=>switchDemo('jobseeker')}>Try demo</button>}</p>
              <div className={styles.loadingGrid}>
                {[...Array(6)].map((_, i) => (
                  <div key={i} className={styles.skeleton} />
                ))}
              </div>
              </>
            ) : jobs.length === 0 ? (
              <div className="empty-state">
                <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
                <h3>No jobs found</h3>
                <p>Try different keywords or clear some filters</p>
                <button className="btn btn-secondary" onClick={clearFilters} style={{ marginTop: 16 }}>
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className={styles.jobGrid}>
                {jobs.map(job => (
                  <JobCard key={job._id} job={job} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {!savedOnly && pages > 1 && (
              <div className={styles.pagination}>
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={filters.page === 1}
                  onClick={() => handleFilterChange('page', filters.page - 1)}
                >
                  ← Prev
                </button>
                {[...Array(pages)].map((_, i) => (
                  <button
                    key={i}
                    className={`btn btn-sm ${filters.page === i + 1 ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => handleFilterChange('page', i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={filters.page === pages}
                  onClick={() => handleFilterChange('page', filters.page + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default Jobs;
