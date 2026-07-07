// src/pages/ResumeAnalyzer/ResumeAnalyzer.jsx
// Uses @google/generative-ai SDK (official) — handles API versioning automatically

import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { GoogleGenerativeAI } from '@google/generative-ai';
import mammoth from 'mammoth';
import toast from 'react-hot-toast';
import {
  FiUpload, FiZap, FiStar, FiTrendingUp, FiTarget,
  FiCheckCircle, FiAlertCircle, FiSearch, FiFileText, FiX
} from 'react-icons/fi';
import styles from './ResumeAnalyzer.module.css';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const extractTextFromDocx = async (file) => {
  const buf = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buf });
  return result.value;
};

// ─── AI Prompt ────────────────────────────────────────────────────────────────

const AI_PROMPT = `You are an expert career counselor and ATS (Applicant Tracking System) resume analyst with 15+ years of experience.

Analyze the provided resume thoroughly and return ONLY a valid JSON object with NO markdown, NO code fences, NO preamble.

Respond with exactly this JSON structure:
{
  "overallScore": <integer 0-100 based on ATS compatibility, completeness, clarity>,
  "strengths": [
    "<specific strength from resume>",
    "<specific strength from resume>",
    "<specific strength from resume>"
  ],
  "improvements": [
    "<specific actionable improvement>",
    "<specific actionable improvement>",
    "<specific actionable improvement>"
  ],
  "skills": ["<skill1>", "<skill2>", "<skill3>", "...up to 12 skills detected"],
  "jobRecommendations": [
    { "title": "<specific job title>", "category": "Technology", "matchScore": <75-95>, "reason": "<one sentence why this matches>", "searchQuery": "<2-3 word search>" },
    { "title": "<specific job title>", "category": "Technology", "matchScore": <70-90>, "reason": "<one sentence why>", "searchQuery": "<search>" },
    { "title": "<specific job title>", "category": "Technology", "matchScore": <65-85>, "reason": "<one sentence why>", "searchQuery": "<search>" },
    { "title": "<specific job title>", "category": "Technology", "matchScore": <60-80>, "reason": "<one sentence why>", "searchQuery": "<search>" },
    { "title": "<specific job title>", "category": "Technology", "matchScore": <55-75>, "reason": "<one sentence why>", "searchQuery": "<search>" }
  ],
  "summary": "<2-3 sentence professional profile summary based on the resume>",
  "experienceLevel": "<exactly one of: Fresher, Junior, Mid-level, Senior>",
  "topSkill": "<single most prominent skill from the resume>"
}

Category must be one of: Technology, Marketing, Finance, Healthcare, Education, Design, Sales, Engineering, Customer Service, Other`;

// ─── Component ────────────────────────────────────────────────────────────────

const ResumeAnalyzer = () => {
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [modelUsed, setModelUsed] = useState('');

  const handleFile = (f) => {
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (!['pdf', 'doc', 'docx', 'txt'].includes(ext)) {
      toast.error('Unsupported file. Upload PDF, DOC, DOCX, or TXT.');
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error('File too large. Maximum 5 MB allowed.');
      return;
    }
    setFile(f);
    setResult(null);
    setModelUsed('');
  };

  const analyzeResume = async () => {
    if (!file) { toast.error('Please upload your resume first.'); return; }

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === '' || apiKey === 'your_gemini_api_key_here') {
      toast.error('Gemini API key missing. Add VITE_GEMINI_API_KEY=your_key to client/.env, then restart the dev server.');
      return;
    }

    setAnalyzing(true);
    setResult(null);

    // Models to try in order — SDK handles correct endpoint automatically
    // Updated June 2026: gemini-2.0-flash, gemini-1.5-flash, and gemini-1.0-pro
    // have all been shut down by Google. Using currently active models instead.
    const MODELS_TO_TRY = [
      'gemini-3.5-flash',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
    ];

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const ext = file.name.split('.').pop().toLowerCase();

      let rawText = '';
      let lastError = null;

      for (const modelName of MODELS_TO_TRY) {
        try {
          const model = genAI.getGenerativeModel({ model: modelName });
          let result;

          if (ext === 'pdf') {
            // Use inline PDF data — Gemini multimodal can read PDFs directly
            const base64 = await fileToBase64(file);
            result = await model.generateContent([
              { inlineData: { data: base64, mimeType: 'application/pdf' } },
              AI_PROMPT,
            ]);
          } else if (ext === 'txt') {
            const text = await file.text();
            if (!text.trim()) throw new Error('Empty text file');
            result = await model.generateContent(`${AI_PROMPT}\n\n--- RESUME ---\n${text.slice(0, 15000)}`);
          } else {
            // DOC / DOCX — extract text with mammoth
            const text = await extractTextFromDocx(file);
            if (!text.trim()) throw new Error('Could not extract text from DOCX');
            result = await model.generateContent(`${AI_PROMPT}\n\n--- RESUME ---\n${text.slice(0, 15000)}`);
          }

          rawText = result.response.text();
          setModelUsed(modelName);
          console.log(`✅ Success with model: ${modelName}`);
          break; // Success — stop trying other models
        } catch (modelErr) {
          lastError = modelErr;
          const errMsg = modelErr.message || '';
          console.warn(`⚠️ Model ${modelName} failed:`, errMsg);

          // Don't retry on API key errors or quota errors
          if (
            errMsg.includes('API_KEY_INVALID') ||
            errMsg.includes('API key') ||
            errMsg.includes('PERMISSION_DENIED') ||
            errMsg.includes('quota') ||
            errMsg.includes('RESOURCE_EXHAUSTED')
          ) {
            throw modelErr;
          }
          // For "not found" / "not supported" — try next model
          continue;
        }
      }

      if (!rawText) {
        throw lastError || new Error('All models failed. Check your API key and try again.');
      }

      // Clean and parse JSON response
      const cleaned = rawText
        .replace(/^```(?:json)?\s*/im, '')
        .replace(/\s*```\s*$/im, '')
        .trim();

      // Find JSON object if extra text is present
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new SyntaxError('No valid JSON found in AI response');

      const parsed = JSON.parse(jsonMatch[0]);

      // Validate required fields
      if (typeof parsed.overallScore !== 'number') throw new Error('Invalid response structure from AI');

      setResult(parsed);
      toast.success(`Resume analyzed successfully! 🎉`);
    } catch (err) {
      console.error('Resume analysis error:', err);

      if (err.message?.includes('API_KEY_INVALID') || err.message?.includes('API key not valid')) {
        toast.error('Invalid API key. Get a free key at aistudio.google.com and update VITE_GEMINI_API_KEY in client/.env');
      } else if (err.message?.includes('RESOURCE_EXHAUSTED') || err.message?.includes('quota')) {
        toast.error('API quota exceeded. Your free Gemini quota has been used up. Try again tomorrow or upgrade your plan.');
      } else if (err instanceof SyntaxError) {
        toast.error('AI returned an unexpected format. Please try again.');
      } else if (err.message?.includes('fetch') || err.message?.includes('network')) {
        toast.error('Network error. Check your internet connection and try again.');
      } else {
        toast.error(err.message?.slice(0, 150) || 'Analysis failed. Please try again.');
      }
    } finally {
      setAnalyzing(false);
    }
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
          <div className={styles.headerBadge}><FiZap /> AI Powered</div>
          <h1>Resume Analyzer</h1>
          <p>
            Upload your resume and our AI will analyze it, score your profile, and
            recommend the best matching jobs — instantly.
          </p>
          <div className={styles.poweredBy}>
            Powered by <strong>Google Gemini</strong> (Free)
            {modelUsed && <span className={styles.modelTag}>· {modelUsed}</span>}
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
            accept=".pdf,.doc,.docx,.txt"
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
                onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); }}
              >
                <FiX size={14} /> Change
              </button>
            </div>
          ) : (
            <div className={styles.uploadPrompt}>
              <div className={styles.uploadIcon}><FiUpload size={28} /></div>
              <h3>Drop your resume here</h3>
              <p>or <span>click to browse</span></p>
              <p className={styles.hint}>Supports PDF, DOC, DOCX, TXT · Max 5 MB</p>
            </div>
          )}
        </div>

        {/* Setup Notice */}
        <div className={styles.apiNotice}>
          <FiAlertCircle size={14} style={{ flexShrink: 0 }} />
          <span>
            Add <code>VITE_GEMINI_API_KEY=AIza...</code> to <code>client/.env</code> and restart.&nbsp;
            Free key → <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">aistudio.google.com</a>
          </span>
        </div>

        {/* Analyze Button */}
        <button
          className={`btn btn-primary btn-full btn-lg ${styles.analyzeBtn}`}
          onClick={analyzeResume}
          disabled={!file || analyzing}
        >
          {analyzing
            ? <><span className={styles.spinner} /> Analyzing — this may take 10-15 seconds...</>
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
                <h2>Resume Score</h2>
                <p className={styles.experienceLevel}>
                  <FiTarget size={13} /> {result.experienceLevel} &nbsp;·&nbsp; Top Skill: <strong>{result.topSkill}</strong>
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
                <p className={styles.recsSubtitle}>Based on your resume, these roles are the best fit</p>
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
                        to={`/jobs?search=${encodeURIComponent(rec.searchQuery || rec.title)}`}
                        className="btn btn-primary btn-sm"
                      >
                        <FiSearch size={13} /> Find Jobs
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
