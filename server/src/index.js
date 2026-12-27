import dotenv from 'dotenv';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';
import { z } from 'zod';
import { validateEnvironment } from './config.js';
import { buildUpiPaymentUri } from './payments.js';
import { getTeamPrice, TEAM_PRICING } from './pricing.js';
import { normalizeProjectUrl } from './project-submissions.js';
import { buildLeaderboard } from './jury-scoring.js';
import { sendAnnouncementEmail, sendRegistrationEmail, sendTicketEmail } from './notifications.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env.local', import.meta.url)) });
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const { pool } = await import('./db.js');
const { isProduction, clientOrigins } = validateEnvironment();
const app = express();
const port = Number(process.env.PORT || 4000);
const tokenSecret = process.env.JWT_SECRET;
const eventStart = new Date('2027-01-05T10:00:00+05:30');
const eventSchedule = [
  { time: '8:30 AM · 5 Jan', title: 'Team reporting', detail: 'Check in with your college ID and registration pass.' },
  { time: '10:00 AM · 5 Jan', title: '24-hour hackathon begins', detail: 'Build from 10:00 AM on 5 January to 10:00 AM on 6 January.' },
  { time: '5:00 PM · 5 Jan', title: 'Round 1 · Idea and prototype', detail: 'Problem analysis, ideation, implementation, working prototype, and PPT presentation.' },
  { time: '9:00 AM · 6 Jan', title: 'Submission deadline', detail: 'Shortlisted teams submit the complete implementation, source code, and project files before the portal deadline.' },
  { time: '10:00 AM · 6 Jan', title: 'Round 2 · Final demonstration', detail: 'Present the final implementation and demonstrate the working solution.' },
];

app.disable('x-powered-by');
app.set('trust proxy', isProduction ? 1 : 0);
app.use(helmet({ hsts: isProduction }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || clientOrigins.includes(new URL(origin).origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS.'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '100kb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));
app.use('/api/payments', rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false }));
app.use('/api/tickets', rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false }));
app.get('/', (req, res) => res.redirect(302, clientOrigins[0]));

const emailSchema = z.string().email().max(254).transform((value) => value.toLowerCase());
const authSchema = z.object({ name: z.string().trim().min(2).max(100), email: emailSchema, phone: z.string().trim().min(10).max(20).optional(), password: z.string().min(8).max(128) });
const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });
const adminLeaderPasswordSchema = z.object({ password: z.string().min(8).max(128) });
const memberSchema = z.object({ name: z.string().trim().min(2).max(100), email: emailSchema, phone: z.string().trim().min(10).max(20), department: z.string().trim().min(2).max(100), year: z.string().trim().min(1).max(30) });
const registrationSchema = z.object({ teamName: z.string().trim().min(2).max(80), college: z.string().trim().min(2).max(150), leader: z.object({ name: z.string().trim().min(2).max(100), email: emailSchema, phone: z.string().trim().min(10).max(20) }), members: z.array(memberSchema).min(1, 'Teams must have at least 2 members.').max(4).default([]), conductAccepted: z.literal(true, { errorMap: () => ({ message: 'Accept the code of conduct to continue.' }) }) });
const eventSchema = z.object({ name: z.string().trim().min(2).max(120), venue: z.string().trim().min(2).max(200), eventDate: z.coerce.date(), fee: z.number().int().min(1).max(100000), maxTeams: z.number().int().min(1).max(10000), registrationOpen: z.boolean(), schedule: z.array(z.object({ time: z.string().max(40), title: z.string().max(120), detail: z.string().max(300) })).max(30).optional() });
const announcementSchema = z.object({ title: z.string().trim().min(3).max(120), body: z.string().trim().min(3).max(2000), published: z.boolean().default(false) });
const submissionSchema = z.object({ url: z.string().trim().url().max(1000) });
const juryScoreSchema = z.object({
  scores: z.array(z.object({
    participantEmail: emailSchema,
    score: z.number().min(0).max(100),
  })).min(2).max(5),
});

function mapUser(row) {
  if (!row) return null;
  return { id: row.id, _id: row.id, name: row.name, email: row.email, phone: row.phone, role: row.role };
}
function mapTicket(row) {
  if (!row) return null;
  return { _id: row.id, id: row.id, registration: row.registration_id, ticketId: row.ticket_id, qrCode: row.qr_code, eventDate: row.event_date, venue: row.venue, issuedAt: row.issued_at, createdAt: row.created_at, checkedInAt: row.checked_in_at };
}
function mapProjectSubmission(row) {
  if (!row) return null;
  return {
    githubRepoUrl: row.github_repo_url,
    githubSubmittedAt: row.github_submitted_at,
    deploymentUrl: row.deployment_url,
    deploymentSubmittedAt: row.deployment_submitted_at,
    updatedAt: row.updated_at,
  };
}
function mapRegistration(row, ticket = null, payment = null, projectSubmission = null) {
  if (!row) return null;
  return {
    _id: row.id, id: row.id, registrationId: row.registration_id, user: row.user_id,
    teamName: row.team_name, college: row.college, leader: row.leader, members: row.members,
    paymentStatus: row.payment_status, status: row.status, amount: row.amount,
    ticket: mapTicket(ticket), checkedInAt: row.checked_in_at, createdAt: row.created_at,
    updatedAt: row.updated_at, conductAcceptedAt: row.conduct_accepted_at, payment,
    projectSubmission: mapProjectSubmission(projectSubmission),
  };
}
function mapPayment(row, registration = null) {
  if (!row) return null;
  return {
    _id: row.id, id: row.id, registration: registration || row.registration_id, user: row.user_id,
    provider: row.provider, paymentReference: row.payment_reference, amount: row.amount,
    currency: row.currency, status: row.status, paidAt: row.paid_at,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}
function mapAnnouncement(row) {
  return { _id: row.id, id: row.id, title: row.title, body: row.body, published: row.published, publishedAt: row.published_at, createdBy: row.created_by, createdAt: row.created_at, updatedAt: row.updated_at };
}
async function getJuryScores(registrations) {
  if (!registrations.length) return [];
  const { rows } = await pool.query(
    `SELECT s.registration_id, s.round, s.participant_email, s.participant_name,
       s.score, scorer.name AS scorer_name, s.updated_at
     FROM jury_scores s JOIN users scorer ON scorer.id = s.scored_by
     WHERE s.registration_id = ANY($1::uuid[])
     ORDER BY s.registration_id, s.round, s.participant_email`,
    [registrations.map((registration) => registration.id)],
  );
  return rows;
}
function issueToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, tokenSecret, { expiresIn: '7d', issuer: 'vibecoding-api', audience: 'vibecoding-client' });
}
function auth(requiredRole) {
  return async (req, res, next) => {
    const raw = req.headers.authorization || '';
    if (!raw.startsWith('Bearer ')) return res.status(401).json({ message: 'Please log in to continue.' });
    let payload;
    try {
      payload = jwt.verify(raw.slice(7), tokenSecret, { issuer: 'vibecoding-api', audience: 'vibecoding-client' });
    } catch (error) {
      return res.status(401).json({ message: error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' ? 'Your session expired. Please log in again.' : 'Authentication failed.' });
    }
    try {
      const { rows } = await pool.query('SELECT id, name, email, phone, role FROM users WHERE id = $1', [payload.sub]);
      const user = mapUser(rows[0]);
      if (!user) return res.status(401).json({ message: 'Account no longer exists.' });
      if (requiredRole && user.role !== requiredRole) return res.status(403).json({ message: 'This account does not have permission to access this resource.' });
      req.user = user;
      next();
    } catch (error) { next(error); }
  };
}
function validation(schema, source = 'body') {
  return (req, res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid request.' });
    req[source] = parsed.data;
    next();
  };
}
function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}
async function nextSequence(client, name) {
  const { rows } = await client.query(
    `INSERT INTO sequence_counters (name, value) VALUES ($1, 1)
     ON CONFLICT (name) DO UPDATE SET value = sequence_counters.value + 1
     RETURNING value`,
    [name],
  );
  return Number(rows[0].value);
}
async function issueTicket(client, registration) {
  const existing = await client.query('SELECT * FROM tickets WHERE registration_id = $1', [registration.id]);
  if (existing.rowCount) return mapTicket(existing.rows[0]);
  const sequence = await nextSequence(client, 'ticket');
  const ticketId = `HN27-${String(sequence).padStart(5, '0')}`;
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const qrCode = await QRCode.toDataURL(rawToken, { errorCorrectionLevel: 'M', margin: 1, width: 320 });
  const eventResult = await client.query('SELECT event_date, venue FROM event_config WHERE key = $1', ['vibecoding-2026']);
  const event = eventResult.rows[0];
  const { rows } = await client.query(
    `INSERT INTO tickets (registration_id, ticket_id, token_hash, qr_code, event_date, venue)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [registration.id, ticketId, tokenHash, qrCode, event?.event_date || null, event?.venue || null],
  );
  return mapTicket(rows[0]);
}
async function confirmPayment(paymentId) {
  const client = await pool.connect();
  let registration;
  let ticket;
  try {
    await client.query('BEGIN');
    const paymentResult = await client.query('SELECT * FROM payments WHERE id = $1 AND status = $2 FOR UPDATE', [paymentId, 'pending_review']);
    if (!paymentResult.rowCount) throw Object.assign(new Error('Payment review is no longer active.'), { status: 409 });
    const payment = paymentResult.rows[0];
    await client.query(`UPDATE payments SET status = 'approving', updated_at = now() WHERE id = $1`, [paymentId]);
    const registrationResult = await client.query('SELECT * FROM registrations WHERE id = $1 FOR UPDATE', [payment.registration_id]);
    if (!registrationResult.rowCount) throw Object.assign(new Error('Registration not found.'), { status: 404 });
    const registrationRow = registrationResult.rows[0];
    if (registrationRow.status === 'cancelled') throw Object.assign(new Error('This registration has been cancelled.'), { status: 409 });
    ticket = await issueTicket(client, registrationRow);
    const freshRegistration = await client.query(
      `UPDATE registrations SET payment_status = 'paid', status = 'confirmed', updated_at = now()
       WHERE id = $1 RETURNING *`,
      [registrationRow.id],
    );
    await client.query(
      `UPDATE payments SET status = 'paid', paid_at = now(), updated_at = now()
       WHERE id = $1`,
      [payment.id],
    );
    registration = mapRegistration(freshRegistration.rows[0], ticket);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
  try { await sendTicketEmail(registration, ticket); }
  catch (error) { console.error('Ticket email failed:', error.message); }
  return { registration, ticket };
}

app.get('/api/health', (req, res) => res.json({ status: 'ok', database: 'postgres', uptimeSeconds: Math.round(process.uptime()) }));
app.get('/api/ready', asyncRoute(async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ready', database: 'postgres' });
}));
app.get('/api/event', asyncRoute(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM event_config WHERE key = $1', ['vibecoding-2026']);
  if (!rows[0]) return res.status(503).json({ message: 'Event configuration is not initialized.' });
  res.json({ event: {
    name: rows[0].name, venue: rows[0].venue, eventDate: rows[0].event_date, fee: rows[0].fee,
    maxTeams: rows[0].max_teams, registeredTeams: rows[0].registered_teams,
    registrationOpen: rows[0].registration_open, schedule: rows[0].schedule, teamPricing: TEAM_PRICING,
    teamPricing: TEAM_PRICING,
  } });
}));
app.get('/api/announcements', asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, title, body, published_at, created_at FROM announcements WHERE published = true ORDER BY published_at DESC LIMIT 100',
  );
  res.json({ announcements: rows.map(mapAnnouncement) });
}));

app.post('/api/auth/register', validation(authSchema), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, phone, password_hash)
     VALUES ($1, $2, $3, $4) RETURNING id, name, email, phone, role`,
    [req.body.name, req.body.email, req.body.phone || null, await bcrypt.hash(req.body.password, 12)],
  );
  const user = mapUser(rows[0]);
  res.status(201).json({ user, token: issueToken(user) });
}));
app.post('/api/auth/login', validation(loginSchema), asyncRoute(async (req, res) => {
  const { rows } = await pool.query('SELECT id, name, email, phone, role, password_hash FROM users WHERE email = $1', [req.body.email]);
  const row = rows[0];
  if (!row || !(await bcrypt.compare(req.body.password, row.password_hash))) return res.status(401).json({ message: 'Email or password is incorrect.' });
  const user = mapUser(row);
  res.json({ user, token: issueToken(user) });
}));
app.get('/api/auth/me', auth(), (req, res) => res.json({ user: req.user }));

app.post('/api/registrations', auth('admin'), validation(registrationSchema), asyncRoute(async (req, res) => {
  const client = await pool.connect();
  let registration;
  try {
    await client.query('BEGIN');
    const eventResult = await client.query(
      `UPDATE event_config SET registered_teams = registered_teams + 1, updated_at = now()
       WHERE key = $1 AND registration_open = true AND registered_teams < max_teams
       RETURNING fee`,
      ['vibecoding-2026'],
    );
    if (!eventResult.rowCount) {
      const event = await client.query('SELECT registration_open FROM event_config WHERE key = $1', ['vibecoding-2026']);
      await client.query('ROLLBACK');
      return res.status(403).json({ message: event.rows[0]?.registration_open === false ? 'Organizer team registration is disabled. Enable it in event settings.' : 'The maximum number of teams has been reached.' });
    }
    const sequence = await nextSequence(client, 'registration');
    const registrationId = `HN27-${String(sequence).padStart(5, '0')}`;
    const { rows } = await client.query(
      `INSERT INTO registrations
         (registration_id, user_id, team_name, college, leader, members, amount, conduct_accepted_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, now()) RETURNING *`,
      [registrationId, req.user.id, req.body.teamName, req.body.college, JSON.stringify(req.body.leader), JSON.stringify(req.body.members), getTeamPrice(req.body.members.length + 1)],
    );
    registration = mapRegistration(rows[0]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
  try { await sendRegistrationEmail(registration); }
  catch (error) { console.error('Registration email failed:', error.message); }
  res.status(201).json({ registration });
}));
app.get('/api/registrations/mine', auth(), asyncRoute(async (req, res) => {
  const [registrationResult, payments, announcements] = await Promise.all([
    pool.query(
      `SELECT r.*, to_jsonb(t) AS ticket, to_jsonb(s) AS project_submission
       FROM registrations r LEFT JOIN tickets t ON t.registration_id = r.id
       LEFT JOIN project_submissions s ON s.registration_id = r.id
       WHERE r.user_id = $1 ORDER BY r.created_at DESC`,
      [req.user.id],
    ),
    pool.query('SELECT * FROM payments WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id]),
    pool.query('SELECT id, title, body, published_at, created_at FROM announcements WHERE published = true ORDER BY published_at DESC LIMIT 100'),
  ]);
  res.json({
    registrations: registrationResult.rows.map((row) => mapRegistration(row, row.ticket, null, row.project_submission)),
    payments: payments.rows.map((row) => mapPayment(row)),
    announcements: announcements.rows.map(mapAnnouncement),
  });
}));
app.get('/api/jury/teams', auth('jury'), asyncRoute(async (req, res) => {
  const search = String(req.query.search || '').trim().slice(0, 100);
  const values = [];
  let searchClause = '';
  if (search) {
    values.push(`%${search}%`);
    searchClause = `AND (r.team_name ILIKE $1 OR r.registration_id ILIKE $1
      OR r.leader->>'name' ILIKE $1 OR r.members::text ILIKE $1)`;
  }
  values.push(1000);
  const { rows } = await pool.query(
    `SELECT r.id, r.registration_id, r.team_name, r.college, r.leader, r.members
     FROM registrations r
     WHERE r.status = 'confirmed' AND r.payment_status = 'paid' ${searchClause}
     ORDER BY r.team_name LIMIT $${values.length}`,
    values,
  );
  const result = buildLeaderboard(rows, await getJuryScores(rows));
  res.json({ teams: result.teams });
}));
app.put('/api/jury/rounds/:round/registrations/:id', auth('jury'), validation(juryScoreSchema), asyncRoute(async (req, res) => {
  const round = Number(req.params.round);
  if (![1, 2].includes(round)) return res.status(400).json({ message: 'Round must be 1 or 2.' });
  const registrationId = z.string().uuid().safeParse(req.params.id);
  if (!registrationId.success) return res.status(400).json({ message: 'Invalid registration ID.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const registrationResult = await client.query(
      `SELECT id, registration_id, team_name, college, leader, members
       FROM registrations
       WHERE id = $1 AND status = 'confirmed' AND payment_status = 'paid'
       FOR UPDATE`,
      [registrationId.data],
    );
    const registration = registrationResult.rows[0];
    if (!registration) throw Object.assign(new Error('Paid, confirmed team not found.'), { status: 404 });

    const roster = [registration.leader, ...registration.members];
    const rosterEmails = roster.map((person) => String(person.email).toLowerCase());
    const submittedEmails = req.body.scores.map((entry) => entry.participantEmail);
    if (new Set(rosterEmails).size !== rosterEmails.length) {
      throw Object.assign(new Error('This team has duplicate participant emails and cannot be scored.'), { status: 409 });
    }
    if (submittedEmails.length !== rosterEmails.length
      || new Set(submittedEmails).size !== submittedEmails.length
      || rosterEmails.some((email) => !submittedEmails.includes(email))) {
      throw Object.assign(new Error('Submit one score for every team member, including the team lead.'), { status: 400 });
    }

    await client.query(
      'DELETE FROM jury_scores WHERE registration_id = $1 AND round = $2',
      [registration.id, round],
    );
    const savedScores = [];
    for (const entry of req.body.scores) {
      const participant = roster.find((person) => String(person.email).toLowerCase() === entry.participantEmail);
      const { rows } = await client.query(
        `INSERT INTO jury_scores
           (registration_id, round, participant_email, participant_name, score, scored_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING participant_email, participant_name, score, updated_at`,
        [registration.id, round, entry.participantEmail, participant.name, entry.score, req.user.id],
      );
      savedScores.push({
        participantEmail: rows[0].participant_email,
        participantName: rows[0].participant_name,
        score: Number(rows[0].score),
        scorerName: req.user.name,
        updatedAt: rows[0].updated_at,
      });
    }
    await client.query('COMMIT');
    res.json({ registrationId: registration.id, round, scores: savedScores });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}));
app.put('/api/registrations/:id/submissions/:kind', auth(), validation(submissionSchema), asyncRoute(async (req, res) => {
  const parsedId = z.string().uuid().safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ message: 'Invalid registration ID.' });
  if (!['github', 'deployment'].includes(req.params.kind)) return res.status(400).json({ message: 'Unknown submission type.' });

  const registration = await pool.query(
    'SELECT id FROM registrations WHERE id = $1 AND user_id = $2 AND status <> $3',
    [parsedId.data, req.user.id, 'cancelled'],
  );
  if (!registration.rowCount) return res.status(404).json({ message: 'Registration not found.' });

  const projectUrl = normalizeProjectUrl(req.params.kind, req.body.url);

  const field = req.params.kind === 'github' ? 'github_repo_url' : 'deployment_url';
  const timestampField = req.params.kind === 'github' ? 'github_submitted_at' : 'deployment_submitted_at';
  const { rows } = await pool.query(
    `INSERT INTO project_submissions (registration_id, ${field}, ${timestampField})
     VALUES ($1, $2, now())
     ON CONFLICT (registration_id) DO UPDATE SET ${field} = EXCLUDED.${field},
       ${timestampField} = now(), updated_at = now()
     RETURNING *`,
    [parsedId.data, projectUrl],
  );
  const submission = mapProjectSubmission(rows[0]);
  res.json({ submission });
}));

app.post('/api/payments/upi/:registrationId', auth(), asyncRoute(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM registrations WHERE id = $1 AND user_id = $2', [req.params.registrationId, req.user.id]);
  const registration = rows[0];
  if (!registration) return res.status(404).json({ message: 'Registration not found.' });
  if (registration.payment_status === 'paid') return res.status(409).json({ message: 'This registration is already paid.' });
  if (registration.status === 'cancelled') return res.status(400).json({ message: 'This registration has been cancelled.' });
  let paymentResult = await pool.query(
    `SELECT * FROM payments WHERE registration_id = $1 AND status IN ('created', 'pending_review')
     ORDER BY created_at DESC LIMIT 1`,
    [registration.id],
  );
  let payment = paymentResult.rows[0];
  if (!payment) {
    paymentResult = await pool.query(
      `INSERT INTO payments (registration_id, user_id, amount, status)
       VALUES ($1, $2, $3, 'created') RETURNING *`,
      [registration.id, req.user.id, registration.amount * 100],
    );
    payment = paymentResult.rows[0];
  }
  const paymentUri = buildUpiPaymentUri({
    upiId: process.env.UPI_ID,
    amountPaise: payment.amount,
    registrationId: registration.registration_id,
  });
  const imageUrl = await QRCode.toDataURL(paymentUri, { errorCorrectionLevel: 'M', margin: 2, width: 320 });
  res.json({
    status: payment.status,
    upiId: process.env.UPI_ID,
    paymentUri,
    imageUrl,
    amount: payment.amount,
    currency: payment.currency,
    paymentReference: payment.payment_reference,
  });
}));
app.post('/api/payments/upi/:registrationId/submit', auth(), validation(z.object({
  paymentReference: z.string().trim().min(8).max(30).regex(/^[A-Za-z0-9-]+$/, 'Enter a valid UPI transaction reference.'),
})), asyncRoute(async (req, res) => {
  const registration = await pool.query('SELECT id, payment_status FROM registrations WHERE id = $1 AND user_id = $2', [req.params.registrationId, req.user.id]);
  if (!registration.rowCount) return res.status(404).json({ message: 'Registration not found.' });
  if (registration.rows[0].payment_status === 'paid') return res.status(409).json({ message: 'This registration is already paid.' });
  const { rows } = await pool.query(
    `UPDATE payments SET payment_reference = $1, status = 'pending_review', updated_at = now()
     WHERE id = (
       SELECT id FROM payments WHERE registration_id = $2 AND status = 'created'
       ORDER BY created_at DESC LIMIT 1
     ) RETURNING id, status, payment_reference`,
    [req.body.paymentReference.toUpperCase(), req.params.registrationId],
  );
  if (!rows[0]) return res.status(409).json({ message: 'Open the UPI QR before submitting a transaction reference.' });
  await pool.query(
    `UPDATE registrations SET payment_status = 'pending', updated_at = now()
     WHERE id = $1 AND payment_status <> 'paid'`,
    [req.params.registrationId],
  );
  res.status(202).json({ status: rows[0].status, paymentReference: rows[0].payment_reference });
}));
app.get('/api/payments/status/:registrationId', auth(), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.payment_status AS registration_payment_status, r.status AS registration_status,
       p.status AS payment_status, p.payment_reference
     FROM registrations r LEFT JOIN LATERAL (
       SELECT status, payment_reference FROM payments WHERE registration_id = r.id ORDER BY created_at DESC LIMIT 1
     ) p ON true
     WHERE r.id = $1 AND r.user_id = $2`,
    [req.params.registrationId, req.user.id],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Registration not found.' });
  res.json({
    status: rows[0].registration_payment_status,
    registrationStatus: rows[0].registration_status,
    paymentStatus: rows[0].payment_status || 'none',
    paymentReference: rows[0].payment_reference || null,
  });
}));

async function findTicket(rawToken) {
  if (typeof rawToken !== 'string' || rawToken.length < 24 || rawToken.length > 200) return null;
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const { rows } = await pool.query(
    `SELECT t.*, r.registration_id AS reg_registration_id, r.user_id AS reg_user_id,
       r.team_name, r.college, r.leader, r.members, r.payment_status, r.status AS registration_status,
       r.amount, r.checked_in_at AS registration_checked_in_at, r.created_at AS registration_created_at,
       r.updated_at AS registration_updated_at
     FROM tickets t JOIN registrations r ON r.id = t.registration_id WHERE t.token_hash = $1`,
    [tokenHash],
  );
  if (!rows[0]) return null;
  const row = rows[0];
  return {
    ticket: mapTicket(row),
    registration: {
      _id: row.registration_id, id: row.registration_id, registrationId: row.reg_registration_id,
      user: row.reg_user_id, teamName: row.team_name, college: row.college, leader: row.leader,
      members: row.members, paymentStatus: row.payment_status, status: row.registration_status,
      amount: row.amount, checkedInAt: row.registration_checked_in_at,
      createdAt: row.registration_created_at, updatedAt: row.registration_updated_at,
    },
  };
}
app.post('/api/tickets/verify', auth('admin'), asyncRoute(async (req, res) => {
  const parsed = z.object({ token: z.string().min(24).max(200) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ status: 'invalid', message: 'Invalid ticket.' });
  const found = await findTicket(parsed.data.token);
  if (!found) return res.status(404).json({ status: 'invalid', message: 'Invalid ticket.' });
  const { registration, ticket } = found;
  if (registration.paymentStatus !== 'paid' || registration.status !== 'confirmed') {
    return res.json({ status: 'unpaid', message: 'Entry Not Allowed', registration: { teamName: registration.teamName, registrationId: registration.registrationId } });
  }
  const checkIn = await pool.query('SELECT checked_in_at FROM check_ins WHERE registration_id = $1', [registration.id]);
  if (ticket.checkedInAt || registration.checkedInAt || checkIn.rowCount) {
    return res.json({ status: 'checked-in', message: 'Already Checked In', registration: { teamName: registration.teamName, registrationId: registration.registrationId, leader: registration.leader } });
  }
  res.json({ status: 'valid', message: 'Verified – Entry Allowed', token: parsed.data.token, registration: { teamName: registration.teamName, registrationId: registration.registrationId, leader: registration.leader } });
}));
async function recordCheckIn(registrationId, ticketId, checkedInBy) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO check_ins (registration_id, ticket_id, checked_in_by)
       VALUES ($1, $2, $3) RETURNING checked_in_at`,
      [registrationId, ticketId, checkedInBy],
    );
    const checkedInAt = rows[0].checked_in_at;
    await client.query('UPDATE tickets SET checked_in_at = $1 WHERE id = $2', [checkedInAt, ticketId]);
    await client.query('UPDATE registrations SET checked_in_at = $1, updated_at = now() WHERE id = $2', [checkedInAt, registrationId]);
    await client.query('COMMIT');
    return { checkedInAt };
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') return { error: 'already-checked-in' };
    throw error;
  } finally { client.release(); }
}
async function checkInTicket(token, checkedInBy) {
  const found = await findTicket(token);
  if (!found) return { error: 'invalid' };
  const { ticket, registration } = found;
  if (registration.paymentStatus !== 'paid' || registration.status !== 'confirmed') return { error: 'unpaid' };
  return { ...await recordCheckIn(registration.id, ticket.id, checkedInBy), registration };
}
app.post('/api/tickets/check-in', auth('admin'), asyncRoute(async (req, res) => {
  const parsed = z.object({ token: z.string().min(24).max(200) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid ticket.' });
  const result = await checkInTicket(parsed.data.token, req.user.id);
  if (result.error === 'invalid') return res.status(404).json({ message: 'Invalid ticket.' });
  if (result.error === 'unpaid') return res.status(403).json({ message: 'Entry Not Allowed. Registration is not paid and confirmed.' });
  if (result.error === 'already-checked-in') return res.status(409).json({ message: 'Already Checked In.' });
  res.json({ status: 'checked-in', checkedInAt: result.checkedInAt, registration: { teamName: result.registration.teamName, registrationId: result.registration.registrationId } });
}));

app.get('/api/admin/analytics', auth('admin'), asyncRoute(async (req, res) => {
  const [totals, revenue, checkIns] = await Promise.all([
    pool.query(
      `SELECT
         (SELECT count(*)::int FROM registrations WHERE status <> 'cancelled') AS total_registrations,
         (SELECT COALESCE(sum(jsonb_array_length(members) + 1), 0)::int FROM registrations WHERE status <> 'cancelled') AS total_students,
         (SELECT count(*)::int FROM payments WHERE status = 'paid') AS successful_payments,
         (SELECT count(*)::int FROM payments WHERE status IN ('created', 'pending_review', 'approving')) AS pending_payments,
         (SELECT count(*)::int FROM payments WHERE status = 'rejected') AS failed_payments`,
    ),
    pool.query(`SELECT COALESCE(sum(amount), 0)::numeric AS total FROM payments WHERE status = 'paid'`),
    pool.query(
      `SELECT COALESCE(sum(jsonb_array_length(r.members) + 1), 0)::int AS total
       FROM check_ins c JOIN registrations r ON r.id = c.registration_id`,
    ),
  ]);
  const row = totals.rows[0];
  res.json({
    totalRegistrations: row.total_registrations,
    totalStudents: row.total_students,
    successfulPayments: row.successful_payments,
    pendingPayments: row.pending_payments,
    failedPayments: row.failed_payments,
    revenue: Math.round(Number(revenue.rows[0].total) / 100),
    checkedIn: checkIns.rows[0].total,
  });
}));
app.get('/api/admin/leaderboard', auth('admin'), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, registration_id, team_name, college, leader, members
     FROM registrations
     WHERE status = 'confirmed' AND payment_status = 'paid'
     ORDER BY team_name LIMIT 1000`,
  );
  const result = buildLeaderboard(rows, await getJuryScores(rows));
  res.json({
    teams: result.teams,
    awards: result.rankedTeams.slice(0, 5).map((team) => ({
      rank: team.rank, award: team.award, teamName: team.teamName,
      registrationId: team.registrationId, overallAverage: team.overallAverage,
    })),
  });
}));
app.get('/api/admin/registrations', auth('admin'), asyncRoute(async (req, res) => {
  const values = [];
  const conditions = ["r.status <> 'cancelled'"];
  if (['pending', 'paid', 'failed', 'refunded'].includes(req.query.status)) {
    values.push(req.query.status);
    conditions.push(`r.payment_status = $${values.length}`);
  }
  if (req.query.search) {
    values.push(`%${String(req.query.search).slice(0, 100)}%`);
    const n = values.length;
    conditions.push(`(r.team_name ILIKE $${n} OR r.registration_id ILIKE $${n} OR r.leader->>'name' ILIKE $${n} OR r.leader->>'email' ILIKE $${n})`);
  }
  values.push(1000);
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT r.*, (SELECT to_jsonb(t) FROM tickets t WHERE t.registration_id = r.id) AS ticket,
       (SELECT to_jsonb(p) FROM payments p WHERE p.registration_id = r.id ORDER BY p.created_at DESC LIMIT 1) AS payment,
       (SELECT to_jsonb(s) FROM project_submissions s WHERE s.registration_id = r.id) AS project_submission
     FROM registrations r ${where} ORDER BY r.created_at DESC LIMIT $${values.length}`,
    values,
  );
  res.json({ registrations: rows.map((row) => mapRegistration(row, row.ticket, row.payment ? mapPayment(row.payment) : null, row.project_submission)) });
}));
app.put('/api/admin/registrations/:id/leader-password', auth('admin'), validation(adminLeaderPasswordSchema), asyncRoute(async (req, res) => {
  const parsedId = z.string().uuid().safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ message: 'Invalid registration ID.' });

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const client = await pool.connect();
  let accountCreated = false;
  try {
    await client.query('BEGIN');
    const registrationResult = await client.query(
      'SELECT id, leader FROM registrations WHERE id = $1 AND status <> $2 FOR UPDATE',
      [parsedId.data, 'cancelled'],
    );
    const registration = registrationResult.rows[0];
    if (!registration) throw Object.assign(new Error('Registration not found.'), { status: 404 });

    const leader = registration.leader;
    let userResult = await client.query(
      'SELECT id, role FROM users WHERE lower(email) = lower($1) FOR UPDATE',
      [leader.email],
    );
    let user = userResult.rows[0];
    if (user && user.role !== 'participant') {
      throw Object.assign(new Error('The team lead email belongs to a non-participant account. Use a different team lead email.'), { status: 409 });
    }

    if (!user) {
      userResult = await client.query(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES ($1, lower($2), $3, $4, 'participant')
         RETURNING id, role`,
        [leader.name, leader.email, leader.phone || null, passwordHash],
      );
      user = userResult.rows[0];
      accountCreated = true;
    } else {
      await client.query(
        'UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2',
        [passwordHash, user.id],
      );
    }

    await client.query(
      'UPDATE registrations SET user_id = $1, updated_at = now() WHERE id = $2',
      [user.id, registration.id],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  res.json({ updated: true, accountCreated });
}));
app.delete('/api/admin/registrations/:id', auth('admin'), asyncRoute(async (req, res) => {
  const parsedId = z.string().uuid().safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ message: 'Invalid registration ID.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'SELECT id FROM payments WHERE registration_id = $1 ORDER BY created_at, id FOR UPDATE',
      [parsedId.data],
    );
    const registrationResult = await client.query(
      'SELECT id, registration_id, team_name FROM registrations WHERE id = $1 FOR UPDATE',
      [parsedId.data],
    );
    const registration = registrationResult.rows[0];
    if (!registration) throw Object.assign(new Error('Registration not found.'), { status: 404 });

    await client.query('DELETE FROM check_ins WHERE registration_id = $1', [registration.id]);
    await client.query('DELETE FROM tickets WHERE registration_id = $1', [registration.id]);
    await client.query('DELETE FROM payments WHERE registration_id = $1', [registration.id]);
    await client.query('DELETE FROM registrations WHERE id = $1', [registration.id]);
    await client.query(
      `UPDATE event_config SET registered_teams = GREATEST(registered_teams - 1, 0), updated_at = now()
       WHERE key = $1`,
      ['vibecoding-2026'],
    );
    await client.query('COMMIT');
    res.json({ deleted: true, registrationId: registration.registration_id });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}));
app.post('/api/admin/payments/:paymentId/approve', auth('admin'), asyncRoute(async (req, res) => {
  try {
    const result = await confirmPayment(req.params.paymentId);
    res.json({ status: 'paid', registrationId: result.registration.registrationId, ticketId: result.ticket.ticketId });
  } catch (error) {
    if (error.status !== 409 && error.status !== 404) console.error('Payment approval failed:', error.message);
    throw error;
  }
}));
app.post('/api/admin/payments/:paymentId/reject', auth('admin'), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE payments SET status = 'rejected', updated_at = now()
     WHERE id = $1 AND provider = 'upi_manual' AND status = 'pending_review' RETURNING status`,
    [req.params.paymentId],
  );
  if (!rows[0]) return res.status(409).json({ message: 'Payment is not awaiting review.' });
  res.json({ status: rows[0].status });
}));
app.get('/api/admin/payments', auth('admin'), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT p.*, to_jsonb(r) AS registration
     FROM payments p JOIN registrations r ON r.id = p.registration_id
     ORDER BY p.created_at DESC LIMIT 1000`,
  );
  res.json({
    payments: rows.map((row) => mapPayment(row, {
      _id: row.registration.id,
      registrationId: row.registration.registration_id,
      teamName: row.registration.team_name,
      leader: row.registration.leader,
    })),
  });
}));
app.get('/api/admin/tickets', auth('admin'), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT t.*, to_jsonb(r) AS registration FROM tickets t
     JOIN registrations r ON r.id = t.registration_id
     ORDER BY t.issued_at DESC LIMIT 1000`,
  );
  res.json({ tickets: rows.map((row) => ({
    ...mapTicket(row),
    registration: {
      _id: row.registration.id, registrationId: row.registration.registration_id,
      teamName: row.registration.team_name, leader: row.registration.leader,
      paymentStatus: row.registration.payment_status,
    },
  })) });
}));
app.post('/api/admin/registrations/:id/check-in', auth('admin'), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.id, r.registration_id, r.team_name, r.payment_status, r.status, t.id AS ticket_id
     FROM registrations r LEFT JOIN tickets t ON t.registration_id = r.id WHERE r.id = $1`,
    [req.params.id],
  );
  const registration = rows[0];
  if (!registration) return res.status(404).json({ message: 'Registration not found.' });
  if (registration.payment_status !== 'paid' || registration.status !== 'confirmed' || !registration.ticket_id) {
    return res.status(403).json({ message: 'Only paid, confirmed teams can be checked in.' });
  }
  const checkIn = await recordCheckIn(registration.id, registration.ticket_id, req.user.id);
  if (checkIn.error === 'already-checked-in') return res.status(409).json({ message: 'This team has already been checked in.' });
  res.json({ status: 'checked-in', checkedInAt: checkIn.checkedInAt });
}));
app.get('/api/admin/check-ins', auth('admin'), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT c.id, c.checked_in_at, to_jsonb(r) AS registration, to_jsonb(u) AS organizer
     FROM check_ins c JOIN registrations r ON r.id = c.registration_id
     JOIN users u ON u.id = c.checked_in_by
     ORDER BY c.checked_in_at DESC LIMIT 1000`,
  );
  res.json({ checkIns: rows.map((row) => ({
    _id: row.id, checkedInAt: row.checked_in_at,
    registration: { _id: row.registration.id, registrationId: row.registration.registration_id, teamName: row.registration.team_name, leader: row.registration.leader },
    checkedInBy: { name: row.organizer.name, email: row.organizer.email },
  })) });
}));
app.get('/api/admin/attendance', auth('admin'), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.registration_id, r.team_name, r.college, r.leader, r.members,
       r.payment_status, r.status, r.checked_in_at, u.name AS checked_in_by
     FROM registrations r
     LEFT JOIN check_ins c ON c.registration_id = r.id
     LEFT JOIN users u ON u.id = c.checked_in_by
     WHERE r.status <> 'cancelled' ORDER BY r.team_name, r.registration_id`,
  );
  const students = rows.flatMap((registration) => {
    const roster = [
      { ...registration.leader, role: 'TEAM LEAD' },
      ...registration.members.map((member) => ({ ...member, role: 'TEAM MEMBER' })),
    ];
    return roster.map((student) => ({
      ...student,
      teamName: registration.team_name,
      registrationId: registration.registration_id,
      college: registration.college,
      paymentStatus: registration.payment_status,
      registrationStatus: registration.status,
      checkedInAt: registration.checked_in_at,
      checkedInBy: registration.checked_in_by,
      attendance: registration.checked_in_at ? 'Present' : 'Absent',
    }));
  });
  res.json({ students });
}));
app.get('/api/admin/submissions', auth('admin'), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.*, to_jsonb(s) AS project_submission
     FROM registrations r LEFT JOIN project_submissions s ON s.registration_id = r.id
     WHERE r.status <> 'cancelled' ORDER BY r.created_at DESC LIMIT 1000`,
  );
  res.json({
    submissions: rows.map((row) => mapRegistration(row, null, null, row.project_submission)),
  });
}));
app.put('/api/admin/event', auth('admin'), validation(eventSchema), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE event_config SET name = $1, venue = $2, event_date = $3, fee = $4, max_teams = $5,
       registration_open = $6, schedule = $7::jsonb, updated_at = now()
     WHERE key = $8 RETURNING *`,
    [req.body.name, req.body.venue, req.body.eventDate, req.body.fee, req.body.maxTeams,
      req.body.registrationOpen, JSON.stringify(req.body.schedule || []), 'vibecoding-2026'],
  );
  if (!rows[0]) return res.status(503).json({ message: 'Event configuration is not initialized.' });
  const row = rows[0];
  res.json({ event: { name: row.name, venue: row.venue, eventDate: row.event_date, fee: row.fee, maxTeams: row.max_teams, registeredTeams: row.registered_teams, registrationOpen: row.registration_open, schedule: row.schedule, teamPricing: TEAM_PRICING } });
}));
app.post('/api/admin/announcements', auth('admin'), validation(announcementSchema), asyncRoute(async (req, res) => {
  const publishedAt = req.body.published ? new Date() : null;
  const { rows } = await pool.query(
    `INSERT INTO announcements (title, body, published, published_at, created_by)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [req.body.title, req.body.body, req.body.published, publishedAt, req.user.id],
  );
  const announcement = mapAnnouncement(rows[0]);
  let emailed = 0;
  if (announcement.published) {
    const recipients = await pool.query(
      `SELECT DISTINCT leader->>'email' AS email FROM registrations
       WHERE payment_status = 'paid' AND status = 'confirmed'`,
    );
    emailed = await sendAnnouncementEmail(announcement, recipients.rows.map((row) => ({ leader: { email: row.email } }))).catch((error) => {
      console.error('Announcement email failed:', error.message);
      return 0;
    });
  }
  res.status(201).json({ announcement, emailed });
}));
app.patch('/api/admin/announcements/:id', auth('admin'), validation(announcementSchema), asyncRoute(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE announcements SET title = $1, body = $2, published = $3,
       published_at = $4, updated_at = now() WHERE id = $5 RETURNING *`,
    [req.body.title, req.body.body, req.body.published, req.body.published ? new Date() : null, req.params.id],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Announcement not found.' });
  res.json({ announcement: mapAnnouncement(rows[0]) });
}));
app.get('/api/admin/announcements', auth('admin'), asyncRoute(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM announcements ORDER BY created_at DESC LIMIT 1000');
  res.json({ announcements: rows.map(mapAnnouncement) });
}));

app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));
app.use((error, req, res, next) => {
  if (error.code === '23505') return res.status(409).json({ message: 'This record or transaction reference already exists.' });
  if (error.code === '23514' || error.code === '22P02') return res.status(400).json({ message: 'The submitted data is invalid.' });
  if (error.status) return res.status(error.status).json({ message: error.message });
  console.error(error);
  res.status(500).json({ message: 'Server error. Please try again later.' });
});

async function removeExpiredPendingRegistrations() {
  const { rows: candidates } = await pool.query(
    `SELECT r.id FROM registrations r
     WHERE r.status = 'pending' AND r.payment_status <> 'paid'
       AND r.created_at <= now() - interval '2 hours'
       AND NOT EXISTS (
         SELECT 1 FROM payments p
         WHERE p.registration_id = r.id AND p.status IN ('pending_review', 'approving', 'paid')
       )
     ORDER BY r.created_at LIMIT 100`,
  );
  let removed = 0;
  for (const candidate of candidates) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        'SELECT id FROM payments WHERE registration_id = $1 ORDER BY id FOR UPDATE',
        [candidate.id],
      );
      const registration = await client.query(
        `SELECT r.id FROM registrations r
         WHERE r.id = $1 AND r.status = 'pending' AND r.payment_status <> 'paid'
           AND r.created_at <= now() - interval '2 hours'
           AND NOT EXISTS (
             SELECT 1 FROM payments p
             WHERE p.registration_id = r.id AND p.status IN ('pending_review', 'approving', 'paid')
           )
         FOR UPDATE OF r`,
        [candidate.id],
      );
      if (!registration.rowCount) {
        await client.query('COMMIT');
        continue;
      }

      await client.query('DELETE FROM check_ins WHERE registration_id = $1', [candidate.id]);
      await client.query('DELETE FROM tickets WHERE registration_id = $1', [candidate.id]);
      await client.query('DELETE FROM payments WHERE registration_id = $1', [candidate.id]);
      await client.query('DELETE FROM registrations WHERE id = $1', [candidate.id]);
      await client.query(
        `UPDATE event_config SET registered_teams = GREATEST(registered_teams - 1, 0), updated_at = now()
         WHERE key = $1`,
        ['vibecoding-2026'],
      );
      await client.query('COMMIT');
      removed += 1;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  return removed;
}

async function start() {
  await pool.query('SELECT 1');
  await pool.query(
    `INSERT INTO event_config (key, name, venue, event_date, fee, max_teams, schedule)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb) ON CONFLICT (key) DO NOTHING`,
    ['vibecoding-2026', 'Hacknova 2K27', 'CSE Department, ANITS, Visakhapatnam', eventStart, 350, 100, JSON.stringify(eventSchedule)],
  );
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const email = process.env.ADMIN_EMAIL.toLowerCase();
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'admin')
       ON CONFLICT (email) DO UPDATE SET role = 'admin', updated_at = now()`,
      ['Hacknova Organizer', email, await bcrypt.hash(process.env.ADMIN_PASSWORD, 12)],
    );
  }
  if (process.env.JURY_EMAIL && process.env.JURY_PASSWORD) {
    const email = process.env.JURY_EMAIL.toLowerCase();
    const juryAccount = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Hacknova Jury', $1, $2, 'jury')
       ON CONFLICT (email) DO UPDATE
         SET name = 'Hacknova Jury', password_hash = EXCLUDED.password_hash, updated_at = now()
         WHERE users.role = 'jury'
       RETURNING id`,
      [email, await bcrypt.hash(process.env.JURY_PASSWORD, 12)],
    );
    if (!juryAccount.rowCount) {
      throw new Error('JURY_EMAIL is already assigned to an account with a different role.');
    }
  }
  const server = app.listen(port, () => console.log(`Hacknova API listening on http://0.0.0.0:${port} (Neon Postgres)`));
  const cleanupExpiredRegistrations = () => {
    removeExpiredPendingRegistrations()
      .then((count) => {
        if (count) console.log(`Removed ${count} unpaid registration(s) past the 2-hour payment window.`);
      })
      .catch((error) => console.error('Automatic unpaid registration cleanup failed:', error));
  };
  cleanupExpiredRegistrations();
  const registrationCleanupTimer = setInterval(cleanupExpiredRegistrations, 60_000);
  registrationCleanupTimer.unref();
  const shutdown = (signal) => {
    console.log(`${signal} received. Shutting down gracefully.`);
    clearInterval(registrationCleanupTimer);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}
start().catch(async (error) => {
  console.error('API startup failed:', error);
  await pool.end();
  process.exit(1);
});
