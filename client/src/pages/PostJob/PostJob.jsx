// src/pages/PostJob/PostJob.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jobsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { FiBriefcase, FiMapPin, FiDollarSign, FiPlus, FiX } from 'react-icons/fi';
import styles from './PostJob.module.css';

const CATEGORIES = ['Technology', 'Marketing', 'Finance', 'Healthcare', 'Education', 'Design', 'Sales', 'Engineering', 'Customer Service', 'Other'];
const JOB_TYPES = ['Full-time', 'Part-time', 'Remote', 'Internship', 'Contract', 'Freelance'];
const EXPERIENCE = ['Fresher', '0-1 years', '1-3 years', '3-5 years', '5-10 years', '10+ years'];

const PostJob = ({ editJob = null }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEdit = !!editJob;

  const [form, setForm] = useState({
    title: editJob?.title || '',
    description: editJob?.description || '',
    requirements: editJob?.requirements || '',
    company: editJob?.company || user?.companyName || '',
    location: editJob?.location || '',
    jobType: editJob?.jobType || 'Full-time',
    salaryMin: editJob?.salary?.min || '',
    salaryMax: editJob?.salary?.max || '',
    salaryDisplay: editJob?.salary?.display || '',
    experience: editJob?.experience || 'Fresher',
    skills: editJob?.skills || [],
    category: editJob?.category || 'Technology',
    openings: editJob?.openings || 1,
    deadline: editJob?.deadline ? new Date(editJob.deadline).toISOString().split('T')[0] : '',
  });
  const [skillInput, setSkillInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Job title is required';
    if (!form.description.trim()) e.description = 'Description is required';
    if (!form.company.trim()) e.company = 'Company name is required';
    if (!form.location.trim()) e.location = 'Location is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !form.skills.includes(s)) setForm({ ...form, skills: [...form.skills, s] });
    setSkillInput('');
  };
  const removeSkill = (s) => setForm({ ...form, skills: form.skills.filter(x => x !== s) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        salary: {
          min: form.salaryMin ? parseInt(form.salaryMin) : undefined,
          max: form.salaryMax ? parseInt(form.salaryMax) : undefined,
          display: form.salaryDisplay || undefined,
        },
      };
      if (isEdit) {
        await jobsAPI.update(editJob._id, payload);
        toast.success('Job updated successfully!');
      } else {
        await jobsAPI.create(payload);
        toast.success('Job posted successfully! 🎉');
      }
      navigate('/recruiter/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save job');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`page-wrapper ${styles.page}`}>
      <div className="container-sm">
        <div className={styles.pageHeader}>
          <h1>{isEdit ? 'Edit Job' : 'Post a New Job'}</h1>
          <p>{isEdit ? 'Update the job details below' : 'Fill in the details to attract the right candidates'}</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Basic Info */}
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}><FiBriefcase /> Basic Information</h2>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Job Title *</label>
                <input className={`form-input ${errors.title ? 'inputError' : ''}`} name="title" value={form.title} onChange={handleChange} placeholder="e.g. Senior React Developer" />
                {errors.title && <span className="form-error">{errors.title}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Company Name *</label>
                <input className={`form-input ${errors.company ? 'inputError' : ''}`} name="company" value={form.company} onChange={handleChange} placeholder="Your company" />
                {errors.company && <span className="form-error">{errors.company}</span>}
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" name="category" value={form.category} onChange={handleChange}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Job Type</label>
                <select className="form-select" name="jobType" value={form.jobType} onChange={handleChange}>
                  {JOB_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label"><FiMapPin size={13} /> Location *</label>
                <input className={`form-input ${errors.location ? 'inputError' : ''}`} name="location" value={form.location} onChange={handleChange} placeholder="Chennai, Tamil Nadu / Remote" />
                {errors.location && <span className="form-error">{errors.location}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Experience Required</label>
                <select className="form-select" name="experience" value={form.experience} onChange={handleChange}>
                  {EXPERIENCE.map(e => <option key={e}>{e}</option>)}
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Number of Openings</label>
                <input className="form-input" type="number" name="openings" min="1" value={form.openings} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label className="form-label">Application Deadline</label>
                <input className="form-input" type="date" name="deadline" value={form.deadline} onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Salary */}
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}><FiDollarSign /> Salary (Optional)</h2>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Min Salary (₹ per year)</label>
                <input className="form-input" type="number" name="salaryMin" value={form.salaryMin} onChange={handleChange} placeholder="500000" />
              </div>
              <div className="form-group">
                <label className="form-label">Max Salary (₹ per year)</label>
                <input className="form-input" type="number" name="salaryMax" value={form.salaryMax} onChange={handleChange} placeholder="1000000" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Salary Display Text</label>
              <input className="form-input" name="salaryDisplay" value={form.salaryDisplay} onChange={handleChange} placeholder="e.g. ₹5L – ₹10L per year (leave blank to auto-format)" />
            </div>
          </div>

          {/* Description */}
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>Job Description *</h2>
            <div className="form-group">
              <textarea
                className={`form-textarea ${errors.description ? 'inputError' : ''}`}
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the role, responsibilities, and what makes it exciting..."
                rows={6}
              />
              {errors.description && <span className="form-error">{errors.description}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Requirements</label>
              <textarea className="form-textarea" name="requirements" value={form.requirements} onChange={handleChange}
                placeholder="List qualifications, certifications, or must-haves..." rows={4} />
            </div>
          </div>

          {/* Skills */}
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>Required Skills</h2>
            <div className={styles.skillRow}>
              <input
                className="form-input"
                placeholder="Add a skill and press Enter or click Add"
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())}
              />
              <button type="button" className="btn btn-secondary" onClick={addSkill}><FiPlus /> Add</button>
            </div>
            <div className={styles.skillTags}>
              {form.skills.map(s => (
                <span key={s} className={styles.skillTag}>
                  {s}
                  <button type="button" onClick={() => removeSkill(s)}><FiX size={12} /></button>
                </span>
              ))}
            </div>
          </div>

          <div className={styles.formActions}>
            <button type="button" className="btn btn-ghost btn-lg" onClick={() => navigate('/recruiter/dashboard')}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              {submitting ? 'Saving...' : isEdit ? 'Update Job' : 'Post Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PostJob;
