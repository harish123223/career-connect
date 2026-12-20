import ResumeLink from '../../components/ResumeLink';
import {demoRole} from '../../services/demo';
// src/pages/Profile/Profile.jsx
import { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';
import {
  FiUser, FiMail, FiBriefcase, FiPlus, FiTrash2,
  FiUpload, FiSave, FiCamera, FiBook, FiAward
} from 'react-icons/fi';
import styles from './Profile.module.css';
import { resolveImageUrl } from '../../utils/imageUrl';

const SKILL_SUGGESTIONS = ['React', 'Node.js', 'Python', 'Java', 'MongoDB', 'SQL', 'TypeScript', 'AWS', 'Docker', 'Git'];

const Profile = () => {
  const { user, updateUser, isRecruiter } = useAuth();
  const resumeRef = useRef(null);
  const imageRef = useRef(null);

  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [skillInput, setSkillInput] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(resolveImageUrl(user?.profileImage) || null);

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    skills: user?.skills || [],
    education: user?.education || [{ degree: '', institution: '', year: '' }],
    experience: user?.experience || [{ title: '', company: '', duration: '', description: '' }],
    // Recruiter fields
    companyName: user?.companyName || '',
    companyWebsite: user?.companyWebsite || '',
    companyDescription: user?.companyDescription || '',
    companyLocation: user?.companyLocation || '',
    industry: user?.industry || '',
  });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Skills
  const addSkill = (skill) => {
    const s = skill.trim();
    if (s && !form.skills.includes(s)) {
      setForm({ ...form, skills: [...form.skills, s] });
    }
    setSkillInput('');
  };
  const removeSkill = (s) => setForm({ ...form, skills: form.skills.filter(x => x !== s) });

  // Education
  const updateEducation = (idx, field, val) => {
    const arr = [...form.education];
    arr[idx] = { ...arr[idx], [field]: val };
    setForm({ ...form, education: arr });
  };
  const addEducation = () => setForm({ ...form, education: [...form.education, { degree: '', institution: '', year: '' }] });
  const removeEducation = (idx) => setForm({ ...form, education: form.education.filter((_, i) => i !== idx) });

  // Experience
  const updateExperience = (idx, field, val) => {
    const arr = [...form.experience];
    arr[idx] = { ...arr[idx], [field]: val };
    setForm({ ...form, experience: arr });
  };
  const addExperience = () => setForm({ ...form, experience: [...form.experience, { title: '', company: '', duration: '', description: '' }] });
  const removeExperience = (idx) => setForm({ ...form, experience: form.experience.filter((_, i) => i !== idx) });

  // Image preview
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Resume
  const handleResumeChange = (e) => {
    const file = e.target.files[0];
    if (file) setResumeFile(file);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (Array.isArray(val)) {
          formData.append(key, JSON.stringify(val));
        } else if (val !== undefined && val !== null) {
          formData.append(key, val);
        }
      });
      if (resumeFile) formData.append('resume', resumeFile);
      if (imageFile) formData.append('profileImage', imageFile);

      const { data } = await authAPI.updateProfile(formData);
      updateUser(data.user);
      toast.success('Profile updated successfully!');
      setResumeFile(null);
      setImageFile(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const TABS = isRecruiter
    ? [{ id: 'basic', label: 'Basic Info', icon: <FiUser /> }, { id: 'company', label: 'Company', icon: <FiBriefcase /> }]
    : [
        { id: 'basic', label: 'Basic Info', icon: <FiUser /> },
        { id: 'skills', label: 'Skills', icon: <FiAward /> },
        { id: 'education', label: 'Education', icon: <FiBook /> },
        { id: 'experience', label: 'Experience', icon: <FiBriefcase /> },
      ];

  return (
    <div className={`page-wrapper ${styles.page}`}>
      <div className="container">
        <div className={styles.layout}>
          {/* Left: Avatar + meta */}
          <aside className={styles.aside}>
            <div className={styles.avatarCard}>
              <div className={styles.avatarWrap}>
                <div className={styles.avatar}>
                  {imagePreview
                    ? <img src={imagePreview} alt="Profile" />
                    : <span>{user?.name?.[0]?.toUpperCase()}</span>
                  }
                </div>
                <button disabled={!!demoRole} className={styles.cameraBtn} onClick={() => imageRef.current.click()} title="Change photo">
                  <FiCamera size={14} />
                </button>
                <input ref={imageRef} type="file" accept="image/*" hidden onChange={handleImageChange} />
              </div>
              <h2 className={styles.avatarName}>{user?.name}</h2>
              <p className={styles.avatarEmail}><FiMail size={13} /> {user?.email}</p>
              <span className={styles.roleTag}>{user?.role}</span>
            </div>

            {/* Resume Upload */}
            {!isRecruiter && (
              <div className={styles.resumeCard}>
                <h3>Resume</h3>
                {user?.resume ? (
                  <div className={styles.resumeFile}>
                    <span>📄 Current Resume</span>
                    <ResumeLink href={user.resume} className="btn btn-ghost btn-sm">View</ResumeLink>
                  </div>
                ) : (
                  <p className={styles.noResume}>No resume uploaded yet</p>
                )}
                <button disabled={!!demoRole} className="btn btn-secondary btn-full btn-sm" onClick={() => resumeRef.current.click()}>
                  <FiUpload size={14} /> {demoRole ? 'Sample resume only' : resumeFile ? resumeFile.name : 'Upload Resume'}
                </button>
                <p className={styles.resumeHint}>PDF, DOC, DOCX · Max 5MB</p>
                <input ref={resumeRef} type="file" accept=".pdf,.doc,.docx" hidden onChange={handleResumeChange} />
              </div>
            )}

            <button className="btn btn-primary btn-full" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : <><FiSave /> Save Profile</>}
            </button>
          </aside>

          {/* Right: Tabs */}
          <div className={styles.main}>
            <div className={styles.tabs}>
              {TABS.map(t => (
                <button
                  key={t.id}
                  className={`${styles.tab} ${activeTab === t.id ? styles.tabActive : ''}`}
                  onClick={() => setActiveTab(t.id)}
                >
                  {t.icon} {t.label}
                </button>
              ))}
            </div>

            {/* Basic Info */}
            {activeTab === 'basic' && (
              <div className={styles.tabContent}>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input className="form-input" name="name" value={form.name} onChange={handleChange} placeholder="Your full name" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" name="phone" value={form.phone} onChange={handleChange} placeholder="+91 98765 43210" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Bio / Summary</label>
                  <textarea className="form-textarea" name="bio" value={form.bio} onChange={handleChange}
                    placeholder="Write a short bio about yourself..." rows={4} />
                </div>
              </div>
            )}

            {/* Skills */}
            {activeTab === 'skills' && (
              <div className={styles.tabContent}>
                <div className="form-group">
                  <label className="form-label">Add Skills</label>
                  <div className={styles.skillInputRow}>
                    <input
                      className="form-input"
                      placeholder="Type a skill and press Enter"
                      value={skillInput}
                      onChange={e => setSkillInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill(skillInput))}
                    />
                    <button className="btn btn-primary" onClick={() => addSkill(skillInput)} disabled={!skillInput.trim()}>
                      <FiPlus />
                    </button>
                  </div>
                  <div className={styles.suggestions}>
                    {SKILL_SUGGESTIONS.filter(s => !form.skills.includes(s)).map(s => (
                      <button key={s} className={styles.suggestionTag} onClick={() => addSkill(s)}>+ {s}</button>
                    ))}
                  </div>
                </div>
                <div className={styles.skillsList}>
                  {form.skills.length === 0
                    ? <p className={styles.emptyNote}>No skills added yet</p>
                    : form.skills.map(s => (
                        <span key={s} className={styles.skillTag}>
                          {s}
                          <button onClick={() => removeSkill(s)}>&times;</button>
                        </span>
                      ))
                  }
                </div>
              </div>
            )}

            {/* Education */}
            {activeTab === 'education' && (
              <div className={styles.tabContent}>
                {form.education.map((edu, idx) => (
                  <div key={idx} className={styles.entryCard}>
                    <div className={styles.entryHeader}>
                      <h4>Education #{idx + 1}</h4>
                      {form.education.length > 1 && (
                        <button className="btn btn-danger btn-sm" onClick={() => removeEducation(idx)}>
                          <FiTrash2 size={13} />
                        </button>
                      )}
                    </div>
                    <div className="grid-2">
                      <div className="form-group">
                        <label className="form-label">Degree / Qualification</label>
                        <input className="form-input" value={edu.degree} onChange={e => updateEducation(idx, 'degree', e.target.value)} placeholder="B.E. Computer Science" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Year</label>
                        <input className="form-input" value={edu.year} onChange={e => updateEducation(idx, 'year', e.target.value)} placeholder="2023 – 2027" />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Institution</label>
                      <input className="form-input" value={edu.institution} onChange={e => updateEducation(idx, 'institution', e.target.value)} placeholder="SCAD College of Engineering" />
                    </div>
                  </div>
                ))}
                <button className="btn btn-secondary" onClick={addEducation}><FiPlus /> Add Education</button>
              </div>
            )}

            {/* Experience */}
            {activeTab === 'experience' && (
              <div className={styles.tabContent}>
                {form.experience.map((exp, idx) => (
                  <div key={idx} className={styles.entryCard}>
                    <div className={styles.entryHeader}>
                      <h4>Experience #{idx + 1}</h4>
                      {form.experience.length > 1 && (
                        <button className="btn btn-danger btn-sm" onClick={() => removeExperience(idx)}>
                          <FiTrash2 size={13} />
                        </button>
                      )}
                    </div>
                    <div className="grid-2">
                      <div className="form-group">
                        <label className="form-label">Job Title</label>
                        <input className="form-input" value={exp.title} onChange={e => updateExperience(idx, 'title', e.target.value)} placeholder="Software Engineer Intern" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Company</label>
                        <input className="form-input" value={exp.company} onChange={e => updateExperience(idx, 'company', e.target.value)} placeholder="Infosys" />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Duration</label>
                      <input className="form-input" value={exp.duration} onChange={e => updateExperience(idx, 'duration', e.target.value)} placeholder="June 2024 – Aug 2024" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <textarea className="form-textarea" value={exp.description} onChange={e => updateExperience(idx, 'description', e.target.value)} placeholder="Describe what you did..." rows={2} />
                    </div>
                  </div>
                ))}
                <button className="btn btn-secondary" onClick={addExperience}><FiPlus /> Add Experience</button>
              </div>
            )}

            {/* Company (recruiter) */}
            {activeTab === 'company' && (
              <div className={styles.tabContent}>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Company Name</label>
                    <input className="form-input" name="companyName" value={form.companyName} onChange={handleChange} placeholder="Acme Corp" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Industry</label>
                    <input className="form-input" name="industry" value={form.industry} onChange={handleChange} placeholder="Technology" />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Website</label>
                    <input className="form-input" name="companyWebsite" value={form.companyWebsite} onChange={handleChange} placeholder="https://yourcompany.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input className="form-input" name="companyLocation" value={form.companyLocation} onChange={handleChange} placeholder="Chennai, Tamil Nadu" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Company Description</label>
                  <textarea className="form-textarea" name="companyDescription" value={form.companyDescription} onChange={handleChange} placeholder="Tell candidates about your company..." rows={4} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
