// src/pages/Terms/Terms.jsx
import styles from '../Privacy/Privacy.module.css';

const sections = [
  { title: '1. Acceptance', content: 'By creating an account or using CareerConnect, you agree to these Terms of Use. If you do not agree, do not use the platform.' },
  { title: '2. User Accounts', content: 'You must provide accurate information when registering. You are responsible for maintaining the confidentiality of your account credentials. Notify us immediately of any unauthorized access.' },
  { title: '3. Job Seekers', content: 'Job seekers may browse jobs, create profiles, upload resumes, and apply to listed positions. You must not submit false or misleading information on your profile or applications.' },
  { title: '4. Recruiters', content: 'Recruiters may post genuine job listings and review applications from candidates. You must not post fake, scam, or misleading job listings. Violating this may result in immediate account removal.' },
  { title: '5. Prohibited Conduct', content: 'You may not use CareerConnect to: post spam or fraudulent listings, harvest contact details, harass other users, attempt to breach system security, or violate any applicable laws.' },
  { title: '6. Intellectual Property', content: 'CareerConnect and its content are owned by us. You may not copy, reproduce, or distribute platform content without permission. User-submitted content (resumes, job descriptions) remains the property of the submitting user.' },
  { title: '7. Limitation of Liability', content: 'CareerConnect is a platform connecting job seekers and employers. We do not guarantee employment outcomes or the accuracy of job listings. We are not liable for any damages arising from use of the platform.' },
  { title: '8. Termination', content: 'We reserve the right to suspend or terminate accounts that violate these terms, without prior notice. Users may delete their accounts at any time from profile settings.' },
  { title: '9. Changes to Terms', content: 'We may update these terms periodically. Continued use of the platform after changes constitutes acceptance of the updated terms.' },
  { title: '10. Contact', content: 'Questions about these terms? Email us at legal@careerconnect.in' },
];

const Terms = () => (
  <div className={styles.page}>
    <div className="container-sm">
      <div className={styles.hero}>
        <h1>Terms of Use</h1>
        <p>Last updated: January 2025 · Applies to all CareerConnect users</p>
      </div>
      <div className={styles.intro}>
        Please read these Terms of Use carefully before using CareerConnect. These terms govern your access to and use of our job portal platform.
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

export default Terms;
