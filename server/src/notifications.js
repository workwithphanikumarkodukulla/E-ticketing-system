import nodemailer from 'nodemailer';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

let mailer;
function getMailer() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  if (!mailer) mailer = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return mailer;
}

export async function makeTicketPdf(registration, ticket, qrCode = ticket.qrCode) {
  const doc = new PDFDocument({ size: [612, 360], margin: 0, info: { Title: `Hacknova 2K27 ticket ${ticket.ticketId}` } });
  const chunks = [];
  doc.on('data', (chunk) => chunks.push(chunk));
  const complete = new Promise((resolve, reject) => { doc.on('end', () => resolve(Buffer.concat(chunks))); doc.on('error', reject); });
  doc.rect(0, 0, 612, 360).fill('#0b0c18');
  doc.fillColor('#c8f76c').font('Helvetica-Bold').fontSize(13).text('HACKNOVA 2K27  /  ANITS', 42, 42);
  doc.fillColor('#ffffff').fontSize(30).text(registration.teamName, 42, 103, { width: 380 });
  doc.fillColor('#aaaab5').font('Helvetica').fontSize(11).text(`TEAM LEAD  ${registration.leader.name}`, 42, 166);
  doc.text(`COLLEGE  ${registration.college}`, 42, 190, { width: 380 });
  const memberNames = (registration.members || []).map((member) => member.name).filter(Boolean).join(', ') || 'No team members listed';
  doc.fillColor('#aaaab5').font('Helvetica').fontSize(9).text(`TEAM MEMBERS  ${memberNames}`, 42, 216, { width: 380, height: 30, lineGap: 2 });
  doc.fillColor('#c8f76c').font('Helvetica-Bold').fontSize(10).text(`TICKET ID  ${ticket.ticketId}`, 42, 252);
  const registeredAt = new Date(ticket.issuedAt || ticket.createdAt || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  doc.fillColor('#aaaab5').font('Helvetica').fontSize(8).text(`REGISTERED  ${registeredAt}`, 42, 276);
  doc.fillColor('#c8f76c').text('PAYMENT VERIFIED', 42, 290);
  const eventDate = new Date(ticket.eventDate || '2027-01-05T10:00:00+05:30').toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  doc.fillColor('#aaaab5').font('Helvetica').fontSize(10).text(`${eventDate}  ·  ${ticket.venue || 'CSE Department, ANITS'}`, 42, 312, { width: 390 });
  const qrBuffer = qrCode.startsWith('data:image/png;base64,')
    ? Buffer.from(qrCode.slice('data:image/png;base64,'.length), 'base64')
    : await QRCode.toBuffer(qrCode, { type: 'png', width: 250, margin: 1 });
  doc.image(qrBuffer, 450, 106, { width: 110, height: 110 });
  doc.fillColor('#c8f76c').fontSize(8).text('PAYMENT VERIFIED', 463, 226);
  doc.end();
  return complete;
}

export async function sendTicketEmail(registration, ticket) {
  const transport = getMailer();
  if (!transport) return false;
  const pdf = await makeTicketPdf(registration, ticket);
  await transport.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: registration.leader.email,
    subject: `Your Hacknova 2K27 ticket · ${ticket.ticketId}`,
    text: `Hi ${registration.leader.name},\n\nYour payment is confirmed. Your team ${registration.teamName} is registered for Hacknova 2K27 at ANITS. Your ticket is attached. Please show the QR code and bring a valid college ID at check-in.\n\nSee you there!\nHacknova Organizing Team`,
    attachments: [{ filename: `${ticket.ticketId}.pdf`, content: pdf, contentType: 'application/pdf' }],
  });
  return true;
}

export async function sendRegistrationEmail(registration) {
  const transport = getMailer();
  if (!transport) return false;
  await transport.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: registration.leader.email,
    subject: `Hacknova 2K27 registration started · ${registration.registrationId}`,
    text: `Hi ${registration.leader.name},\n\nWe saved ${registration.teamName} for Hacknova 2K27. Registration is pending until the ₹${registration.amount} team fee is successfully paid. Sign in to your participant dashboard to finish checkout.\n\nHacknova Organizing Team`,
  });
  return true;
}

export async function sendAnnouncementEmail(announcement, registrations) {
  const transport = getMailer();
  if (!transport || registrations.length === 0) return 0;
  const recipients = [...new Set(registrations.map((registration) => registration.leader.email))];
  const results = await Promise.allSettled(recipients.map((to) => transport.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject: `Hacknova 2K27 update: ${announcement.title}`,
    text: `${announcement.title}\n\n${announcement.body}\n\nHacknova Organizing Team · ANITS`,
  })));
  return results.filter((result) => result.status === 'fulfilled').length;
}
