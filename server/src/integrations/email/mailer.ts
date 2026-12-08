import nodemailer from 'nodemailer';
import { env } from '../../config/env';
import { prisma } from '../../config/db';

function transporter() {
  if (!env.smtpHost || !env.smtpUser) return null;
  return nodemailer.createTransport({
    host: env.smtpHost, port: env.smtpPort, secure: env.smtpSecure,
    auth: { user: env.smtpUser, pass: env.smtpPass },
  });
}

export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  await prisma.notification.create({ data: { channel: 'email', recipient: to, subject, body: html, status: 'QUEUED' } }).catch(() => {});
  const tx = transporter();
  if (!tx) {
    // Dev fallback: log instead of sending. Never log secrets.
    console.log(`[mail:dev] To: ${to} | Subject: ${subject}`);
    await prisma.notification.updateMany({ where: { recipient: to, subject, status: 'QUEUED' }, data: { status: 'SENT', sentAt: new Date() } }).catch(() => {});
    return;
  }
  try {
    await tx.sendMail({ from: env.mailFrom, to, subject, html });
    await prisma.notification.updateMany({ where: { recipient: to, subject, status: 'QUEUED' }, data: { status: 'SENT', sentAt: new Date() } }).catch(() => {});
  } catch (e) {
    console.error('[mail] send failed', e);
    await prisma.notification.updateMany({ where: { recipient: to, subject, status: 'QUEUED' }, data: { status: 'FAILED' } }).catch(() => {});
    throw e;
  }
}

export const hotelFooter = `<p style="color:#666;font-size:12px">${env.hotelName} · ${env.hotelAddress} · ${env.hotelPhone} · ${env.hotelEmail}</p>`;
