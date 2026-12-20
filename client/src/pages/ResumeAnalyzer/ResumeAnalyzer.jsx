// src/pages/ResumeAnalyzer/ResumeAnalyzer.jsx
import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {readResume, reviewResume} from '../../services/resume';
import {jobsAPI} from '../../services/api';
import toast from 'react-hot-toast';
import {
  FiUpload, FiZap, FiStar, FiTrendingUp, FiTarget,
  FiCheckCircle, FiAlertCircle, FiSearch, FiFileText, FiX
} from 'react-icons/fi';
import styles from './ResumeAnalyzer.module.css';

const ResumeAnalyzer = () => {
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);


  const handleFile = (f) => {
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (!['pdf', 'docx', 'txt'].includes(ext)) {
      toast.error('Unsupported file. Upload PDF, DOCX, or TXT.');
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error('File too large. Maximum 5 MB allowed.');
      return;
    }
    setFile(f);
    setResult(null);

  };

  const analyzeResume = async () => {
    if (!file || analyzing) return;
    setAnalyzing(true);
    try {
      const text=await readResume(file);
      if(text.trim().length < 15) return toast.error('No readable text. Choose a text-based PDF, DOCX or TXT file.');
      const jobs=await jobsAPI.getAll({limit:100},{timeout:5000}).then(res=>res.data.jobs).catch(()=>[]);
      setResult(reviewResume(text,jobs));
    } catch {
      toast.error('Could not read this file. Try a text-based PDF, DOCX or TXT file.');
    } finally {setAnalyzing(false);}
  };

  const scoreColor = (s) => {
    if (s >= 80) return '#10b981';
    if (s >= 55) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className={`page-wrapper ${styles.page}`}>
      <div className="container-sm">
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerBadge}><FiZap /> Local analysis</div>
          <h1>Resume Analyzer</h1>
          <p>
            Check five resume essentials and compare your skills with current job listings.
          </p>
          <div className={styles.poweredBy}>
            Your file stays on this device.
          </div>
        </div>

        {/* Drop Zone */}
        <div
          className={`${styles.uploadZone} ${dragOver ? styles.dragOver : ''} ${file ? styles.hasFile : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
          onClick={() => !file && fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,.txt"
            hidden
            onChange={(e) => handleFile(e.target.files[0])}
          />
          {file ? (
            <div className={styles.fileSelected}>
              <FiFileText size={32} className={styles.fileIcon} />
              <div className={styles.fileInfo}>
                <strong>{file.name}</strong>
                <p>{(file.size / 1024).toFixed(1)} KB · {file.name.split('.').pop().toUpperCase()}</p>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={(e) => { e.stopPropagation(); fileRef.current.value=""; setFile(null); setResult(null); }}
              >
                <FiX size={14} /> Change
              </button>
            </div>
          ) : (
            <div className={styles.uploadPrompt}>
              <div className={styles.uploadIcon}><FiUpload size={28} /></div>
              <h3>Drop your resume here</h3>
              <p>or <span>click to browse</span></p>
              <p className={styles.hint}>Supports PDF, DOCX, TXT · Max 5 MB</p>
            </div>
          )}
        </div>

        {/* Analyze Button */}
        <button
          className={`btn btn-primary btn-full btn-lg ${styles.analyzeBtn}`}
          onClick={analyzeResume}
          disabled={!file || analyzing}
        >
          {analyzing
            ? <><span className={styles.spinner} /> Checking your resume…</>
            : <><FiZap /> Analyze My Resume</>}
        </button>

        {/* ── Results ── */}
        {result && (
          <div className={styles.results}>

            {/* Score Card */}
            <div className={styles.scoreCard}>
              <div className={styles.scoreCircle}>
                <svg viewBox="0 0 120 120" className={styles.scoreSvg}>
                  <circle cx="60" cy="60" r="50" fill="none" stroke="var(--gray-200)" strokeWidth="10" />
                  <circle
                    cx="60" cy="60" r="50" fill="none"
                    stroke={scoreColor(result.overallScore)} strokeWidth="10"
                    strokeDasharray={`${(result.overallScore / 100) * 314} 314`}
                    strokeLinecap="round"
                    transform="rotate(-90 60 60)"
                    style={{ transition: 'stroke-dasharray 1s ease' }}
                  />
                </svg>
                <div className={styles.scoreNum} style={{ color: scoreColor(result.overallScore) }}>
                  {result.overallScore}
                </div>
                <div className={styles.scoreLabel}>/ 100</div>
              </div>
              <div className={styles.scoreInfo}>
                <h2>Completeness score</h2>
                <p className={styles.experienceLevel}>
                  <FiTarget size={13} /> {result.experienceLevel} &nbsp;·&nbsp; Detected skill · <strong>{result.topSkill}</strong>
                </p>
                <p className={styles.summary}>{result.summary}</p>
              </div>
            </div>

            {/* Strengths + Improvements */}
            <div className={styles.twoCol}>
              <div className={styles.listCard}>
                <h3><FiCheckCircle className={styles.greenIcon} /> Strengths</h3>
                <ul>
                  {result.strengths?.map((s, i) => (
                    <li key={i}><span className={styles.greenDot} />{s}</li>
                  ))}
                </ul>
              </div>
              <div className={styles.listCard}>
                <h3><FiAlertCircle className={styles.yellowIcon} /> Improve</h3>
                <ul>
                  {result.improvements?.map((s, i) => (
                    <li key={i}><span className={styles.yellowDot} />{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Skills */}
            {result.skills?.length > 0 && (
              <div className={styles.skillsCard}>
                <h3><FiStar /> Detected Skills</h3>
                <div className={styles.skillTags}>
                  {result.skills.map((s) => (
                    <span key={s} className={styles.skillTag}>{s}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            {result.jobRecommendations?.length > 0 && (
              <div className={styles.recsCard}>
                <h3><FiTrendingUp /> Recommended Jobs For You</h3>
                <p className={styles.recsSubtitle}>Percentage of listed skills found in your resume across the latest 100 jobs.</p>
                <div className={styles.recsList}>
                  {result.jobRecommendations.map((rec, i) => (
                    <div key={i} className={styles.recItem}>
                      <div className={styles.recRank}>#{i + 1}</div>
                      <div className={styles.recInfo}>
                        <div className={styles.recHeader}>
                          <h4>{rec.title}</h4>
                          <div
                            className={styles.matchBadge}
                            style={{ background: `${scoreColor(rec.matchScore)}18`, color: scoreColor(rec.matchScore) }}
                          >
                            {rec.matchScore}% match
                          </div>
                        </div>
                        <span className="badge badge-blue">{rec.category}</span>
                        <p className={styles.recReason}>{rec.reason}</p>
                      </div>
                      <Link
                        to={`/jobs/${rec._id}`}
                        className="btn btn-primary btn-sm"
                      >
                        <FiSearch size={13} /> View job
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CTA */}
            <div className={styles.cta}>
              <Link to="/jobs" className="btn btn-primary btn-lg"><FiSearch /> Browse All Jobs</Link>
              <Link to="/profile" className="btn btn-secondary btn-lg">Update Profile</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResumeAnalyzer;
