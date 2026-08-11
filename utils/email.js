const nodemailer = require('nodemailer');
const config = require('../config');

const sendEmail = async ({ to, subject, html, from }) => {
  const mailHost = process.env.MAIL_HOST;
  const mailPort = process.env.MAIL_PORT;
  const mailUser = process.env.MAIL_USER;
  const mailPass = process.env.MAIL_PASSWORD;
  const isDev = process.env.NODE_ENV === 'development';
  const debugEmail = process.env.DEBUG_EMAIL === 'true';

  const smtpConfigured = mailHost && mailPort && mailUser && mailPass;
  const useDevMode = isDev || !smtpConfigured;

  // Extract URL from HTML if present
  const linkMatch = html ? html.match(/href=["']([^"']+)["']/i) : null;
  const verificationUrl = linkMatch ? linkMatch[1] : 'N/A';

  if (useDevMode) {
    console.log('----------------------------------------');
    console.log('[DEV EMAIL]');
    console.log('Email delivery skipped.');
    console.log('Mode: Development');
    console.log('Recipient:');
    console.log(to || 'N/A');
    console.log('Subject:');
    console.log(subject || 'N/A');
    console.log('Verification URL:');
    console.log(verificationUrl);
    console.log('----------------------------------------');

    return {
      success: true,
      development: true,
      message: 'Email skipped in development mode.'
    };
  }

  // Production SMTP Mode
  try {
    const sender = from || process.env.MAIL_FROM || config.smtp.from || 'noreply@recruitment-platform.com';
    const transportOpts = {
      host: mailHost,
      port: parseInt(mailPort, 10),
      secure: process.env.MAIL_SECURE === 'true',
      auth: {
        user: mailUser,
        pass: mailPass
      }
    };

    const transporter = nodemailer.createTransport(transportOpts);
    await transporter.sendMail({
      from: sender,
      replyTo: sender,
      to,
      subject,
      html
    });

    console.log('[EMAIL]');
    console.log('Verification email sent successfully.');

    return { success: true };
  } catch (error) {
    console.log('\n[EMAIL ERROR]');
    if (debugEmail) {
      console.log(error.stack || error.message);
    } else {
      console.log(error.message);
    }
    return { success: false, message: 'Unable to send email.' };
  }
};

module.exports = { sendEmail };
