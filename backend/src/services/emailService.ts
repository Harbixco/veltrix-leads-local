import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

export interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export const sendPitchEmail = async (options: SendEmailOptions) => {
  const user = process.env.GMAIL_USER || 'officialveltrixhub@gmail.com';
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!pass || pass.trim().length === 0) {
    throw new Error('GMAIL_APP_PASSWORD is not configured in backend/.env');
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user,
      pass: pass.trim(),
    },
  });

  const mailOptions = {
    from: `"Abiodun from Veltrix Hub" <${user}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html || options.text.replace(/\n/g, '<br/>'),
  };

  const info = await transporter.sendMail(mailOptions);
  return info;
};
