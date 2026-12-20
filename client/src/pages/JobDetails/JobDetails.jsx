import {demoRole} from '../../services/demo';
// src/pages/JobDetails/JobDetails.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { jobsAPI, applicationsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import {
  FiMapPin, FiClock, FiBriefcase, FiDollarSign, FiUsers,
  FiCalendar, FiArrowLeft, FiShare2, FiCheck
} from 'react-icons/fi';
import Bookmark from '../../components/Bookmark';
import styles from './JobDetails.module.css';

const timeAgo = (date) => {
  const diff = Math.floor((Date.now() - new Date(date)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return `${diff} days ago`;
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const JobDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user, isJobSeeker } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [resume,setResume] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');

  useEffect(() => {
    jobsAPI.getById(id)
      .then(({ data }) => setJob(data.job))
      .catch(() => navigate('/jobs'))
      .finally(() => setLoading(false));
  }, [id,navigate]);

  useEffect(() => {
    let current = true;
    setApplied(false);
    if (isJobSeeker) applicationsAPI.getMyApplications().then(({data})=>{
      if (current) setApplied(data.applications.some(a=>(a.jobId?._id || a.jobId)===id));
    }).catch(()=>{});
    return () => { current=false; };
  },[id,isJobSeeker]);

  const handleApply = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to apply');
      navigate('/login', { state: { from: { pathname: `/jobs/${id}` } } });
      return;
    }
    if (!isJobSeeker) {
      toast.error('Only job seekers can apply');
      return;
    }
    setShowApplyModal(true);
  };

  const submitApplication = async () => {
    setApplying(true);
    try {
      const formData = new FormData();
      if (!job.isSample && resume) formData.append('resume',resume);
      if (coverLetter) formData.append('coverLetter', coverLetter);
      await applicationsAPI.apply(id, formData);
      setApplied(true);
      setShowApplyModal(false);
      toast.success('Application submitted successfully! 🎉');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to apply';
      toast.error(msg);
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '80px' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!job) return null;

  const salaryDisplay = job.salary?.display ||
    (job.salary?.min && job.salary?.max
      ? `₹${(job.salary.min / 100000).toFixed(1)}L - ₹${(job.salary.max / 100000).toFixed(1)}L`
      : null);

  return (
    <div className={styles.page}>
      <div className="container">
        {/* Back Button */}
        <button className={styles.backBtn} onClick={() => navigate(-1)}>
          <FiArrowLeft /> Back to Jobs
        </button>

        <div className={styles.layout}>
          {/* Main Content */}
          <div className={styles.main}>
            {/* Job Header Card */}
            <div className={styles.headerCard}>
              <div className={styles.companyRow}>
                <div className={styles.logo}>
                  {job.createdBy?.profileImage ? (
                    <img src={job.createdBy.profileImage} alt={job.company} />
                  ) : (
                    <span>{(job.company || 'C')[0].toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <h1 className={styles.title}>{job.title}</h1>
                  <p className={styles.company}>{job.company}</p>
                </div>
              </div>

              {/* Meta Row */}
              <div className={styles.metaRow}>
                <span><FiMapPin /> {job.location}</span>
                <span><FiBriefcase /> {job.jobType}</span>
                <span><FiUsers /> {job.experience}</span>
                {salaryDisplay && <span><FiDollarSign /> {salaryDisplay}</span>}
                <span><FiClock /> Posted {timeAgo(job.createdAt)}</span>
                <span><FiCalendar /> {job.openings} opening{job.openings !== 1 ? 's' : ''}</span>
              </div>

              {/* Badges */}
              <div className={styles.badges}>
                <span className="badge badge-blue">{job.category}</span>
                <span className="badge badge-gray">{job.jobType}</span>
                {job.deadline && (
                  <span className="badge badge-yellow">
                    Deadline: {new Date(job.deadline).toLocaleDateString('en-IN')}
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className={styles.actions}>
                {isJobSeeker && (
                  <button
                    className={`btn btn-primary btn-lg ${applied ? styles.appliedBtn : ''}`}
                    onClick={handleApply}
                    disabled={applied}
                  >
                    {applied ? <><FiCheck /> Applied</> : 'Apply Now'}
                  </button>
                )}
                {!isAuthenticated && (
                  <Link state={{from:{pathname: "/jobs/"+id}}} to="/login" className="btn btn-primary btn-lg">Login to Apply</Link>
                )}
                <Bookmark job={job} className="btn btn-ghost" />
                <button
                  className="btn btn-ghost"
                  title="Share"
                  onClick={async () => { try { await navigator.clipboard.writeText(window.location.href); toast.success('Link copied!'); } catch { toast.error('Copy the address from your browser.'); } }}
                >
                  <FiShare2 size={18} />
                </button>
              </div>
            </div>

            {/* Description */}
            <div className={styles.section}>
              <h2>Job Description</h2>
              <div className={styles.prose}>{job.description}</div>
            </div>

            {/* Requirements */}
            {job.requirements && (
              <div className={styles.section}>
                <h2>Requirements</h2>
                <div className={styles.prose}>{job.requirements}</div>
              </div>
            )}

            {/* Skills */}
            {job.skills?.length > 0 && (
              <div className={styles.section}>
                <h2>Required Skills</h2>
                <div className={styles.skillsList}>
                  {job.skills.map(skill => (
                    <span key={skill} className={styles.skill}>{skill}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <aside className={styles.sidebar}>
            {/* Apply Card */}
            <div className={styles.applyCard}>
              <h3>Interested in this role?</h3>
              {isJobSeeker ? (
                <button
                  className={`btn btn-primary btn-full btn-lg ${applied ? styles.appliedBtn : ''}`}
                  onClick={handleApply}
                  disabled={applied}
                >
                  {applied ? <><FiCheck /> Applied!</> : 'Apply Now'}
                </button>
              ) : !isAuthenticated ? (
                <Link state={{from:{pathname: "/jobs/"+id}}} to="/login" className="btn btn-primary btn-full btn-lg">Login to Apply</Link>
              ) : (
                <p className={styles.notEligible}>Only job seekers can apply</p>
              )}
              <p className={styles.applyNote}>
                {job.isSample ? 'Practice only · A sample resume is provided' : user?.resume
                  ? '✅ Your resume is ready'
                  : 'Attach a resume when applying'}
              </p>
            </div>

            {/* Company Info */}
            <div className={styles.companyCard}>
              <h3>About the Company</h3>
              <div className={styles.companyLogo}>
                {job.createdBy?.profileImage
                  ? <img src={job.createdBy.profileImage} alt={job.company} />
                  : <span>{(job.company || 'C')[0]}</span>
                }
                <div>
                  <strong>{job.company}</strong>
                  {job.createdBy?.companyLocation && <p>{job.createdBy.companyLocation}</p>}
                </div>
              </div>
              {job.createdBy?.companyDescription && (
                <p className={styles.companyDesc}>{job.createdBy.companyDescription}</p>
              )}
              {job.createdBy?.industry && (
                <div className={styles.companyMeta}>
                  <span>Industry: <strong>{job.createdBy.industry}</strong></span>
                </div>
              )}
              {job.createdBy?.companyWebsite && (
                <a
                  href={job.createdBy.companyWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.websiteLink}
                >
                  Visit Website →
                </a>
              )}
            </div>

            {/* Job Summary */}
            <div className={styles.summaryCard}>
              <h3>Job Summary</h3>
              <ul className={styles.summaryList}>
                <li><span>Category</span><strong>{job.category}</strong></li>
                <li><span>Job Type</span><strong>{job.jobType}</strong></li>
                <li><span>Experience</span><strong>{job.experience}</strong></li>
                <li><span>Openings</span><strong>{job.openings}</strong></li>
                {salaryDisplay && <li><span>Salary</span><strong>{salaryDisplay}</strong></li>}
                <li><span>Posted</span><strong>{timeAgo(job.createdAt)}</strong></li>
                {job.deadline && (
                  <li>
                    <span>Deadline</span>
                    <strong>{new Date(job.deadline).toLocaleDateString('en-IN')}</strong>
                  </li>
                )}
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {/* Apply Modal */}
      {showApplyModal && (
        <div className={styles.modalOverlay} onClick={() => setShowApplyModal(false)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <h2>Apply for {job.title}</h2>
            <p className={styles.modalSubtitle}>at {job.company} · {job.location}</p>

            {job.isSample && <p>Practice only. Your name, email and application will be visible to the site admin. Leave personal details out of your cover letter.</p>}
            <div className={styles.modalResume}>
              <span>📄 Resume:</span>
              <strong>{(demoRole || job.isSample) ? 'Sample resume' : user?.resume ? 'Profile resume or choose another file' : 'Select your resume'}</strong>
            </div>
            <div className="form-group">
              <input hidden={!!demoRole || job.isSample} aria-label="Application resume" type="file" accept=".pdf,.doc,.docx" onChange={e=>setResume(e.target.files?.[0] || null)}/>
            </div>

            <div className="form-group" style={{ marginTop: 16 }}>
              <label className="form-label">Cover Letter <span style={{ color: 'var(--gray-400)', fontWeight: 400 }}>(optional)</span></label>
              <textarea
                className="form-textarea" maxLength={1000}
                placeholder="Tell the recruiter why you're a great fit..."
                value={coverLetter}
                onChange={e => setCoverLetter(e.target.value)}
                rows={4}
              />
            </div>

            <div className={styles.modalActions}>
              <button className="btn btn-ghost" onClick={() => setShowApplyModal(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={submitApplication}
                disabled={applying || (!job.isSample && !user?.resume && !resume)}
              >
                {applying ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobDetails;
