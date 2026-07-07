// controllers/contactController.js
// Handles the Contact Us form — sends a real email using nodemailer

const nodemailer = require('nodemailer');

// @desc    Send contact form message to admin email
// @route   POST /api/contact
// @access  Public
const sendContactMessage = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    // Check email is configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.warn('⚠️  Email not configured. Set EMAIL_USER and EMAIL_PASS in server/.env');
      // Return success anyway so the UI doesn't break during development
      return res.status(200).json({
        success: true,
        message: 'Message received. (Email delivery requires EMAIL_USER and EMAIL_PASS in server/.env)',
      });
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // 1. Email to YOU (admin) — notification about the contact message
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `CareerConnect <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER, // your inbox
      replyTo: email,             // so you can reply directly to the sender
      subject: `[CareerConnect Contact] ${subject}`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;background:#f8fafc;border-radius:12px;overflow:hidden;">
          <div style="background:linear-gradient(135deg,#1e3a8a,#2563eb);padding:28px 32px;">
            <h2 style="color:#fff;margin:0;font-size:18px;">💼 New Contact Message</h2>
            <p style="color:rgba(255,255,255,0.8);margin:6px 0 0;font-size:14px;">from CareerConnect website</p>
          </div>
          <div style="background:#fff;padding:28px 32px;">
            <table style="width:100%;border-collapse:collapse;font-size:14px;">
              <tr><td style="padding:8px 0;color:#64748b;width:90px;"><strong>From</strong></td><td style="padding:8px 0;color:#1e293b;">${name}</td></tr>
              <tr><td style="padding:8px 0;color:#64748b;"><strong>Email</strong></td><td style="padding:8px 0;color:#1e293b;"><a href="mailto:${email}" style="color:#2563eb;">${email}</a></td></tr>
              <tr><td style="padding:8px 0;color:#64748b;"><strong>Subject</strong></td><td style="padding:8px 0;color:#1e293b;">${subject}</td></tr>
            </table>
            <div style="margin-top:20px;padding:16px;background:#f8fafc;border-radius:8px;border-left:4px solid #2563eb;">
              <p style="font-size:13px;color:#64748b;margin:0 0 8px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Message</p>
              <p style="font-size:14px;color:#334155;line-height:1.7;margin:0;">${message.replace(/\n/g, '<br>')}</p>
            </div>
            <p style="margin-top:20px;font-size:12px;color:#94a3b8;">Hit Reply to respond directly to ${name}.</p>
          </div>
        </div>
      `,
    });

    // 2. Auto-reply email to the sender — confirmation they were heard
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `CareerConnect <${process.env.EMAIL_USER}>`,
      to: email,
      subject: `We received your message — CareerConnect`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;background:#f8fafc;border-radius:12px;overflow:hidden;">
          <div style="background:linear-gradient(135deg,#1e3a8a,#2563eb);padding:28px 32px;">
            <h2 style="color:#fff;margin:0;font-size:20px;">💼 CareerConnect</h2>
            <p style="color:rgba(255,255,255,0.8);margin:6px 0 0;font-size:14px;">Message Received</p>
          </div>
          <div style="background:#fff;padding:28px 32px;">
            <p style="font-size:16px;color:#1e293b;margin-bottom:12px;">Hi <strong>${name}</strong>,</p>
            <p style="font-size:14px;color:#475569;line-height:1.7;">
              Thank you for reaching out! We've received your message about "<strong>${subject}</strong>" and our team will get back to you within <strong>24 hours</strong>.
            </p>
            <div style="margin:20px 0;padding:14px 16px;background:#eff6ff;border-radius:8px;font-size:13px;color:#1d4ed8;">
              📧 This is an automated confirmation. Please don't reply to this email.
            </div>
            <p style="font-size:14px;color:#475569;">In the meantime, you can <a href="${process.env.CLIENT_URL}/jobs" style="color:#2563eb;font-weight:600;">browse jobs</a> on CareerConnect.</p>
          </div>
          <div style="padding:16px 32px;text-align:center;font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;">
            © ${new Date().getFullYear()} CareerConnect · Made with ❤️
          </div>
        </div>
      `,
    });

    res.status(200).json({
      success: true,
      message: `Message sent! We'll get back to you at ${email} within 24 hours.`,
    });
  } catch (error) {
    console.error('Contact Email Error:', error);
    if (error.code === 'EAUTH') {
      return res.status(500).json({
        success: false,
        message: 'Email authentication failed. Check EMAIL_USER and EMAIL_PASS in server/.env',
      });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to send message. Please try again or email us directly.',
    });
  }
};

module.exports = { sendContactMessage };
