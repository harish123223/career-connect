// src/pages/Contact/Contact.jsx
// Now actually sends emails via the backend API
import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiMail, FiMapPin, FiPhone, FiSend, FiCheckCircle } from 'react-icons/fi';
import { contactAPI } from '../../services/api';
import styles from './Contact.module.css';

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.subject.trim()) e.subject = 'Subject is required';
    if (!form.message.trim()) e.message = 'Message is required';
    else if (form.message.trim().length < 10) e.message = 'Message must be at least 10 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSending(true);
    try {
      const { data } = await contactAPI.send(form);
      setSent(true);
      toast.success(data.message || "Message sent! We'll reply within 24 hours.");
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send. Please try again.';
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className="container">
        <div className={styles.hero}>
          <h1>Get in Touch</h1>
          <p>Have a question or feedback? We'd love to hear from you.</p>
        </div>

        <div className={styles.layout}>
          {/* Info panel */}
          <div className={styles.info}>
            <h2>Contact Information</h2>
            <p>Reach out to us and we'll respond as soon as we can.</p>
            <div className={styles.contacts}>
              {[
                { icon: <FiMail />, label: 'Email', val: 'hello@careerconnect.in' },
                { icon: <FiPhone />, label: 'Phone', val: '+91 98765 43210' },
                { icon: <FiMapPin />, label: 'Location', val: 'Chennai, Tamil Nadu, India' },
              ].map(c => (
                <div key={c.label} className={styles.contactItem}>
                  <div className={styles.contactIcon}>{c.icon}</div>
                  <div>
                    <strong>{c.label}</strong>
                    <p>{c.val}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Form */}
          {sent ? (
            <div className={styles.successCard}>
              <div className={styles.successIcon}><FiCheckCircle size={40} /></div>
              <h2>Message Sent!</h2>
              <p>Thanks for reaching out. We've emailed a confirmation to <strong>{form.email || 'you'}</strong> and will reply within 24 hours.</p>
              <button className="btn btn-primary" onClick={() => setSent(false)}>Send Another Message</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Your Name</label>
                  <input
                    className={`form-input ${errors.name ? styles.inputError : ''}`}
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="John Doe"
                  />
                  {errors.name && <span className="form-error">{errors.name}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    className={`form-input ${errors.email ? styles.inputError : ''}`}
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                  />
                  {errors.email && <span className="form-error">{errors.email}</span>}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input
                  className={`form-input ${errors.subject ? styles.inputError : ''}`}
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  placeholder="How can we help?"
                />
                {errors.subject && <span className="form-error">{errors.subject}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Message</label>
                <textarea
                  className={`form-textarea ${errors.message ? styles.inputError : ''}`}
                  rows={5}
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  placeholder="Write your message here..."
                />
                {errors.message && <span className="form-error">{errors.message}</span>}
              </div>
              <button type="submit" className="btn btn-primary btn-lg" disabled={sending}>
                {sending ? (
                  <><span className={styles.spinner} /> Sending...</>
                ) : (
                  <><FiSend /> Send Message</>
                )}
              </button>
              <p className={styles.note}>
                We'll also send a confirmation to your email address.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Contact;
