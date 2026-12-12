import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, CalendarDays, Check, Download, LockKeyhole, QrCode, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from './api.js';
import UpiPayment from './UpiPayment.jsx';

const defaultDate = '2026-12-12T09:00:00+05:30';
const money = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;
const eventDateLabel = (value) => new Date(value || defaultDate).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function ParticipantDashboard({ user }) {
  const [data, setData] = useState(null);
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = async () => {
    setLoading(true); setError('');
    try { const [registrations, eventResponse] = await Promise.all([api('/registrations/mine'), api('/event')]); setData(registrations); setEvent(eventResponse.event); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const downloadTicket = async (registration) => {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [170, 100] });
    const ticket = registration.ticket;
    const date = eventDateLabel(ticket?.eventDate || event?.eventDate);
    const venue = ticket?.venue || event?.venue || 'ANITS, Visakhapatnam';
    pdf.setFillColor(11, 12, 24); pdf.rect(0, 0, 170, 100, 'F');
    pdf.setTextColor(197, 247, 107); pdf.setFontSize(11); pdf.text('VIBECODING 2026  /  ANITS', 12, 15);
    pdf.setTextColor(255, 255, 255); pdf.setFontSize(27); pdf.text(registration.teamName, 12, 38);
    pdf.setFontSize(10); pdf.setTextColor(182, 183, 197); pdf.text(`TEAM LEAD  ${registration.leader.name}`, 12, 52); pdf.text(`COLLEGE  ${registration.college}`, 12, 61);
    pdf.setTextColor(197, 247, 107); pdf.text(`TICKET ID  ${ticket.ticketId}`, 12, 73);
    const registeredAt = new Date(ticket.issuedAt || ticket.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    pdf.setFontSize(8); pdf.text(`REGISTERED  ${registeredAt}`, 12, 79); pdf.text('PAYMENT VERIFIED', 12, 84);
    pdf.setTextColor(182, 183, 197); pdf.text(`${date} · ${venue}`, 12, 89, { maxWidth: 105 });
    if (ticket.qrCode) pdf.addImage(ticket.qrCode, 'PNG', 122, 24, 34, 34);
    pdf.save(`${ticket.ticketId}.pdf`);
  };

  return <main className="dashboard-page"><div className="dashboard-top"><div><div className="section-index">PARTICIPANT PORTAL / 2026</div><h1>Hey, {user?.name?.split(' ')[0] || 'maker'}<span>.</span></h1><p>Your team’s VibeCoding home base.</p></div><div className="dashboard-mark"><span className="brand-mark"><Ticket size={18} /></span></div></div>{error && <div className="notice notice-error">{error}</div>}{loading ? <div className="loading-state"><span className="spinner" /> Loading your dashboard…</div> : !data?.registrations?.length ? <div className="empty-state"><div className="empty-icon"><Ticket /></div><span className="section-index">NO TEAM YET</span><h2>Your seat is still open.</h2><p>Register your team to get started. It takes about five minutes.</p><Link className="button button-lime" to="/register">Register a team <ArrowRight size={16} /></Link></div> : <div className="dashboard-content">{data.registrations.map((registration) => {
    const teamSize = registration.members.length + 1;
    const date = registration.ticket?.eventDate || event?.eventDate;
    const venue = registration.ticket?.venue || event?.venue || 'ANITS, Visakhapatnam';
    return <section className="team-dashboard" key={registration._id}><div className="team-topline"><div><span className="section-index">YOUR TEAM / {registration.registrationId}</span><h2>{registration.teamName}</h2><p>{registration.college}</p></div><span className={`status-pill status-${registration.paymentStatus}`}>{registration.paymentStatus === 'paid' ? <Check size={13} /> : <span className="status-dot" />}{registration.paymentStatus}</span></div><div className="dashboard-facts"><div><small>REGISTRATION ID</small><strong>{registration.registrationId}</strong></div><div><small>TEAM SIZE</small><strong>{teamSize} makers</strong></div><div><small>PAYMENT</small><strong>{money(registration.amount)} · {registration.paymentStatus}</strong></div><div><small>STATUS</small><strong>{registration.status}</strong></div></div>{registration.paymentStatus === 'paid' && registration.ticket ? <div className="ticket-layout"><div className="ticket-card"><div className="ticket-header"><span className="brand"><span className="brand-mark"><Ticket size={14} /></span><span>vibe<span className="brand-light">coding</span><sup>26</sup></span></span><span>OFFICIAL ENTRY PASS</span></div><div className="ticket-main"><div><span className="section-index">TEAM PASS · {registration.ticket.ticketId}</span><h3>{registration.teamName}</h3><p>Team lead · {registration.leader.name}</p><p>{registration.college}</p></div><img src={registration.ticket.qrCode} alt={`QR code for ${registration.teamName} ticket`} /></div><div className="ticket-footer"><span>{eventDateLabel(date)} <i>·</i> {venue}</span><span><BadgeCheck size={15} /> PAYMENT VERIFIED</span></div></div><button className="button button-outline" onClick={() => downloadTicket(registration)}><Download size={16} /> Download PDF</button></div> : <div className="pending-payment"><div><LockKeyhole size={18} /><div><strong>Ticket unlocks after payment</strong><p>Payment is {registration.paymentStatus}. Finish checkout to confirm your team and receive tickets.</p></div></div><RetryPayment registration={registration} onPaid={load} /></div>}<div className="team-roster"><div className="roster-title"><strong>Team roster</strong><span>{teamSize} PEOPLE</span></div>{[{ ...registration.leader, role: 'TEAM LEAD' }, ...registration.members].map((person, index) => <div className="roster-row" key={`${person.email}-${index}`}><span className="roster-avatar">{person.name?.slice(0, 1)}</span><div><strong>{person.name}</strong><small>{person.email}</small></div><span className="roster-role">{person.role || person.year || 'TEAMMATE'}</span></div>)}</div></section>;
  })}<aside className="dashboard-event"><div><span className="section-index">SAVE THE DATE</span><h3>We’ll see you<br />at ANITS.</h3><p>{eventDateLabel(event?.eventDate)}<br />{event?.venue || 'ANITS, Visakhapatnam'}</p></div><CalendarDays /></aside></div>}</main>;
}

function RetryPayment({ registration, onPaid }) {
  const [upiOpen, setUpiOpen] = useState(false);
  return <><div className="retry-wrap"><button className="button button-lime" type="button" onClick={() => setUpiOpen(true)}><QrCode size={15} /> Pay {money(registration.amount)} with UPI</button></div>{upiOpen && <UpiPayment registrationId={registration._id} registrationName={registration.teamName} amount={registration.amount} onPaid={onPaid} onClose={() => setUpiOpen(false)} />}</>;
}
