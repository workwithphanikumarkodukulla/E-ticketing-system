import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, CalendarDays, Check, Download, ExternalLink, LockKeyhole, QrCode, Ticket, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from './api.js';
import UpiPayment from './UpiPayment.jsx';
import './participant-dashboard.css';

const defaultDate = '2027-01-05T10:00:00+05:30';
const money = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;
const eventDateLabel = (value) => new Date(value || defaultDate).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dashboardPages = [['overview', 'Overview'], ['squad', 'My Squad'], ['submissions', 'Submissions']];

export default function ParticipantDashboard({ user }) {
  const [data, setData] = useState(null);
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState('overview');
  const [submissionDrafts, setSubmissionDrafts] = useState({});
  const [submitting, setSubmitting] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [registrations, eventResponse] = await Promise.all([api('/registrations/mine'), api('/event')]);
      setData(registrations);
      setEvent(eventResponse.event);
      setSubmissionDrafts((current) => {
        const next = { ...current };
        registrations.registrations.forEach((registration) => {
          next[`${registration._id}:github`] ??= registration.projectSubmission?.githubRepoUrl || '';
          next[`${registration._id}:deployment`] ??= registration.projectSubmission?.deploymentUrl || '';
        });
        return next;
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const setSubmissionDraft = (registrationId, kind, value) => {
    setSubmissionDrafts((current) => ({ ...current, [`${registrationId}:${kind}`]: value }));
  };
  const submitProjectLink = async (registration, kind) => {
    const key = `${registration._id}:${kind}`;
    setError('');
    setSubmitting(key);
    try {
      const result = await api(`/registrations/${registration._id}/submissions/${kind}`, {
        method: 'PUT',
        body: JSON.stringify({ url: submissionDrafts[key]?.trim() || '' }),
      });
      setData((current) => ({
        ...current,
        registrations: current.registrations.map((item) => item._id === registration._id
          ? { ...item, projectSubmission: result.submission }
          : item),
      }));
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting('');
    }
  };

  const downloadTicket = async (registration) => {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [170, 115] });
    const ticket = registration.ticket;
    const date = eventDateLabel(ticket?.eventDate || event?.eventDate);
    const venue = ticket?.venue || event?.venue || 'ANITS, Visakhapatnam';
    const memberNames = registration.members.map((member) => member.name).filter(Boolean).join(', ') || 'No team members listed';
    pdf.setFillColor(11, 12, 24); pdf.rect(0, 0, 170, 115, 'F');
    pdf.setTextColor(197, 247, 107); pdf.setFontSize(11); pdf.text('HACKNOVA 2K27  /  ANITS', 12, 15);
    pdf.setTextColor(255, 255, 255); pdf.setFontSize(24); pdf.text(registration.teamName, 12, 36, { maxWidth: 105 });
    pdf.setFontSize(9); pdf.setTextColor(182, 183, 197);
    pdf.text(`TEAM LEAD  ${registration.leader.name}`, 12, 48);
    pdf.text(`COLLEGE  ${registration.college}`, 12, 56, { maxWidth: 105 });
    pdf.text(pdf.splitTextToSize(`TEAM MEMBERS  ${memberNames}`, 105), 12, 65);
    pdf.setTextColor(197, 247, 107); pdf.text(`TICKET ID  ${ticket.ticketId}`, 12, 82);
    const registeredAt = new Date(ticket.issuedAt || ticket.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    pdf.setFontSize(8); pdf.text(`REGISTERED  ${registeredAt}`, 12, 89); pdf.text('PAYMENT VERIFIED', 12, 95);
    pdf.setTextColor(182, 183, 197); pdf.text(`${date} · ${venue}`, 12, 103, { maxWidth: 105 });
    if (ticket.qrCode) pdf.addImage(ticket.qrCode, 'PNG', 122, 24, 34, 34);
    pdf.save(`${ticket.ticketId}.pdf`);
  };

  const registrations = data?.registrations || [];
  return <main className="dashboard-page">
    <div className="dashboard-top">
      <div><div className="section-index">PARTICIPANT PORTAL / 2027</div><h1>Hey, {user?.name?.split(' ')[0] || 'maker'}<span>.</span></h1><p>Your Hacknova team home base.</p></div>
      <div className="dashboard-mark"><span className="brand-mark"><Ticket size={18} /></span></div>
    </div>
    {error && <div className="notice notice-error">{error}</div>}
    {loading ? <div className="loading-state"><span className="spinner" /> Loading your dashboard…</div>
      : !registrations.length ? <div className="empty-state"><div className="empty-icon"><Ticket /></div><span className="section-index">NO TEAM YET</span><h2>Your seat is still open.</h2><p>Register your team to get started. It takes about five minutes.</p><Link className="button button-lime" to="/register">Register a team <ArrowRight size={16} /></Link></div>
        : <>
          <nav className="participant-dashboard-nav" aria-label="Participant dashboard pages">
            {dashboardPages.map(([id, label]) => <button key={id} type="button" className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined} onClick={() => setPage(id)}>{label}</button>)}
          </nav>
          {page === 'overview' && <div className="dashboard-content">
            {registrations.map((registration) => <TeamOverview key={registration._id} registration={registration} event={event} onDownload={() => downloadTicket(registration)} onPaid={load} />)}
            <aside className="dashboard-event"><div><span className="section-index">SAVE THE DATE</span><h3>We’ll see you<br />at ANITS.</h3><p>{eventDateLabel(event?.eventDate)}<br />{event?.venue || 'ANITS, Visakhapatnam'}</p></div><CalendarDays /></aside>
          </div>}
          {page === 'squad' && <section className="participant-page-panel">
            <div className="participant-page-heading"><Users size={18} /><div><h2>My Squad</h2><p>Team lead and member contact details from registration.</p></div></div>
            {registrations.map((registration) => <div className="squad-team" key={registration._id}>
              <div className="squad-team-heading"><div><span className="section-index">{registration.registrationId}</span><h3>{registration.teamName}</h3><p>{registration.college}</p></div><span>{registration.members.length + 1} PEOPLE</span></div>
              <div className="squad-roster">{[{ ...registration.leader, role: 'TEAM LEAD' }, ...registration.members.map((member) => ({ ...member, role: 'TEAM MEMBER' }))].map((person, index) => <article className="squad-person" key={`${person.email}-${index}`}>
                <span className="roster-avatar">{person.name?.slice(0, 1)}</span><div className="squad-person-main"><strong>{person.name}</strong><small>{person.role}</small></div>
                <div className="squad-person-details"><a href={`mailto:${person.email}`}>{person.email}</a>{person.phone && <a href={`tel:${person.phone}`}>{person.phone}</a>}{person.department && <span>{person.department}</span>}{person.year && <span>{person.year}</span>}</div>
              </article>)}</div>
            </div>)}
          </section>}
          {page === 'submissions' && <section className="participant-page-panel">
            <div className="participant-page-heading"><ExternalLink size={18} /><div><h2>Project submissions</h2><p>Submit or update each link independently for your team.</p></div></div>
            {registrations.map((registration) => <div className="submission-team" key={registration._id}>
              <div className="squad-team-heading"><div><span className="section-index">{registration.registrationId}</span><h3>{registration.teamName}</h3></div><span>{registration.paymentStatus === 'paid' ? 'CONFIRMED' : 'PAYMENT PENDING'}</span></div>
              <div className="submission-forms">
                <SubmissionField
                  label="GitHub repository"
                  placeholder="https://github.com/owner/repository"
                  value={submissionDrafts[`${registration._id}:github`] ?? ''}
                  submittedAt={registration.projectSubmission?.githubSubmittedAt}
                  busy={submitting === `${registration._id}:github`}
                  onChange={(value) => setSubmissionDraft(registration._id, 'github', value)}
                  onSubmit={() => submitProjectLink(registration, 'github')}
                />
                <SubmissionField
                  label="Deployment URL"
                  placeholder="https://your-project.example"
                  value={submissionDrafts[`${registration._id}:deployment`] ?? ''}
                  submittedAt={registration.projectSubmission?.deploymentSubmittedAt}
                  busy={submitting === `${registration._id}:deployment`}
                  onChange={(value) => setSubmissionDraft(registration._id, 'deployment', value)}
                  onSubmit={() => submitProjectLink(registration, 'deployment')}
                />
              </div>
            </div>)}
          </section>}
        </>}
  </main>;
}

function TeamOverview({ registration, event, onDownload, onPaid }) {
  const teamSize = registration.members.length + 1;
  return <section className="team-dashboard" key={registration._id}>
    <div className="team-topline"><div><span className="section-index">YOUR TEAM / {registration.registrationId}</span><h2>{registration.teamName}</h2><p>{registration.college}</p></div><span className={`status-pill status-${registration.paymentStatus}`}>{registration.paymentStatus === 'paid' ? <Check size={13} /> : <span className="status-dot" />}{registration.paymentStatus}</span></div>
    <div className="dashboard-facts"><div><small>REGISTRATION ID</small><strong>{registration.registrationId}</strong></div><div><small>TEAM SIZE</small><strong>{teamSize} makers</strong></div><div><small>PAYMENT</small><strong>{money(registration.amount)} · {registration.paymentStatus}</strong></div><div><small>STATUS</small><strong>{registration.status}</strong></div></div>
    {registration.paymentStatus === 'paid' && registration.ticket ? <div className="ticket-layout">
      <div className="ticket-card">
        <div className="ticket-header"><span className="brand"><span className="brand-mark"><Ticket size={14} /></span><span>hack<span className="brand-light">nova</span><sup>27</sup></span></span><span>OFFICIAL ENTRY PASS</span></div>
        <div className="ticket-main"><div><span className="section-index">TEAM PASS · {registration.ticket.ticketId}</span><h3>{registration.teamName}</h3><p>Team lead · {registration.leader.name}</p><p>{registration.college}</p><p className="ticket-member-names">Team members · {registration.members.map((member) => member.name).filter(Boolean).join(', ') || 'None listed'}</p></div><img src={registration.ticket.qrCode} alt={`QR code for ${registration.teamName} ticket`} /></div>
        <div className="ticket-footer"><span>5–6 JAN 2027 <i>·</i> CSE DEPARTMENT, ANITS</span><span><BadgeCheck size={15} /> PAYMENT VERIFIED</span></div>
      </div>
      <button className="button button-outline" onClick={onDownload}><Download size={16} /> Download PDF</button>
    </div> : <div className="pending-payment"><div><LockKeyhole size={18} /><div><strong>Ticket unlocks after payment</strong><p>Payment is {registration.paymentStatus}. Finish checkout to confirm your team and receive tickets.</p></div></div><RetryPayment registration={registration} onPaid={onPaid} /></div>}
  </section>;
}

function SubmissionField({ label, placeholder, value, submittedAt, busy, onChange, onSubmit }) {
  return <form className="submission-field" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
    <label>{label}<input type="url" required maxLength={1000} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>
    <div className="submission-field-footer"><span>{submittedAt ? `Last submitted ${new Date(submittedAt).toLocaleString()}` : 'Not submitted yet'}</span><button className="button button-lime" disabled={busy || !value.trim()}>{busy ? 'Submitting…' : submittedAt ? 'Update link' : 'Submit link'} <ArrowRight size={14} /></button></div>
  </form>;
}

function RetryPayment({ registration, onPaid }) {
  const [upiOpen, setUpiOpen] = useState(false);
  return <><div className="retry-wrap"><button className="button button-lime" type="button" onClick={() => setUpiOpen(true)}><QrCode size={15} /> Pay {money(registration.amount)} with UPI</button></div>{upiOpen && <UpiPayment registrationId={registration._id} registrationName={registration.teamName} amount={registration.amount} onPaid={onPaid} onClose={() => setUpiOpen(false)} />}</>;
}
