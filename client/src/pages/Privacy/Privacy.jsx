// src/pages/Privacy/Privacy.jsx
import styles from './Privacy.module.css';

const sections = [
  { title: '1. Information We Collect', content: 'We collect information you provide directly — name, email, phone, resume, skills, education, and experience — when you create an account or update your profile. We also collect usage data such as pages visited and actions taken within the platform.' },
  { title: '2. How We Use Your Information', content: 'Your information is used to match you with relevant job opportunities, allow recruiters to review your profile when you apply, send notifications about application status updates, improve the platform experience, and send transactional emails (OTP verification, status alerts).' },
  { title: '3. Data Sharing', content: 'We do not sell your personal data. Your profile information is shared with recruiters only when you actively apply for a job. We never share your data with third-party advertisers.' },
  { title: '4. Resume & File Storage', content: 'Uploaded resumes and profile images are stored securely on our servers. They are only accessible to recruiters for jobs you have applied to. You may delete your resume at any time from your profile settings.' },
  { title: '5. Cookies', content: 'We use minimal session cookies to keep you logged in. We do not use tracking or advertising cookies. You can clear cookies at any time through your browser settings.' },
  { title: '6. Data Security', content: 'Passwords are hashed using bcrypt. All API endpoints are protected with JWT authentication. We use HTTPS for all data in transit. We regularly review our security practices.' },
  { title: '7. Your Rights', content: 'You have the right to access, correct, or delete your personal data at any time. You can update your profile or contact us to request full account deletion. We will process deletion requests within 7 business days.' },
  { title: '8. Contact', content: 'For any privacy-related questions or requests, email us at privacy@careerconnect.in.' },
];

const Privacy = () => (
  <div className={styles.page}>
    <div className="container-sm">
      <div className={styles.hero}>
        <h1>Privacy Policy</h1>
        <p>Last updated: January 2025 · Effective immediately upon account creation</p>
      </div>
      <div className={styles.intro}>
        CareerConnect ("we", "our", "us") is committed to protecting your privacy. This policy explains what data we collect, how we use it, and your rights as a user.
      </div>
      <div className={styles.sections}>
        {sections.map((s) => (
          <div key={s.title} className={styles.section}>
            <h2>{s.title}</h2>
            <p>{s.content}</p>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default Privacy;
