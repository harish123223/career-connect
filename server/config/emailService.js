// config/emailService.js
// Sends OTP emails using Gmail SMTP via Nodemailer

const nodemailer = require('nodemailer');

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail', connectionTimeout: 12000, socketTimeout: 20000,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // Gmail App Password (not account password)
    },
  });
};

/**
 * Generates a random 6-digit OTP string
 */
const generateOTP = () => {
  return require('node:crypto').randomInt(100000,1000000).toString();
};

/**
 * Sends OTP verification email
 * @param {string} toEmail - recipient email
 * @param {string} otp - 6-digit OTP
 * @param {string} name - recipient name
 */
const sendOTPEmail = async (toEmail, otp, name) => {
  const transporter = createTransporter();

  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8">
    <style>
      body { font-family: 'Inter', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 0; }
      .container { max-width: 520px; margin: 40px auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
      .header { background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); padding: 36px 40px; text-align: center; }
      .header h1 { color: white; margin: 0; font-size: 22px; }
      .header p { color: rgba(255,255,255,0.8); margin: 6px 0 0; font-size: 14px; }
      .body { padding: 36px 40px; }
      .greeting { font-size: 16px; color: #1e293b; margin-bottom: 16px; }
      .otp-box { text-align: center; background: #eff6ff; border: 2px dashed #93c5fd; border-radius: 12px; padding: 28px; margin: 24px 0; }
      .otp-label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; margin-bottom: 10px; }
      .otp-code { font-size: 48px; font-weight: 900; color: #2563eb; letter-spacing: 12px; font-family: 'Courier New', monospace; }
      .expires { font-size: 12px; color: #94a3b8; margin-top: 10px; }
      .warning { background: #fef9c3; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 6px; font-size: 13px; color: #92400e; margin: 20px 0; }
      .footer { text-align: center; padding: 20px 40px; border-top: 1px solid #f1f5f9; font-size: 12px; color: #94a3b8; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <h1>💼 CareerConnect</h1>
        <p>Email Verification</p>
      </div>
      <div class="body">
        <p class="greeting">Hi <strong>${name}</strong>,</p>
        <p style="color:#475569;font-size:14px;line-height:1.7;">
          Welcome to CareerConnect! To complete your registration, please enter the 6-digit OTP below.
        </p>
        <div class="otp-box">
          <div class="otp-label">Your Verification Code</div>
          <div class="otp-code">${otp}</div>
          <div class="expires">⏱ Expires in <strong>10 minutes</strong></div>
        </div>
        <div class="warning">
          🔒 Never share this code with anyone. CareerConnect will never ask for it.
        </div>
        <p style="color:#94a3b8;font-size:13px;">If you didn't create a CareerConnect account, you can safely ignore this email.</p>
      </div>
      <div class="footer">© ${new Date().getFullYear()} CareerConnect · Made with ❤️ for job seekers</div>
    </div>
  </body>
  </html>
  `;

  const mailOptions = {
    from: process.env.EMAIL_FROM || `CareerConnect <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `${otp} is your CareerConnect verification code`,
    html,
    text: `Your CareerConnect OTP is: ${otp}\nValid for 10 minutes.\nDo not share this with anyone.`,
  };

  await transporter.sendMail(mailOptions);
};

module.exports = { generateOTP, sendOTPEmail };
