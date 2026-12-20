import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BadgeCheck, Check, ClipboardList, Code2, Download, Megaphone, QrCode, RefreshCw, Search, Settings2, Ticket, Trash2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from './api.js';
import './admin.css';
import './admin-modal.css';

function Brand() {
  return <Link className="brand" to="/" aria-label="Hacknova 2K27 home"><span className="brand-mark"><Code2 size={18} /></span><span>hack<span className="brand-light">nova</span><sup>27</sup></span></Link>;
}

const tabs = [
  ['registrations', 'Registrations', Users], ['payments', 'Payments', ClipboardList], ['tickets', 'Tickets', Ticket],
  ['checkins', 'Check-in history', BadgeCheck], ['announcements', 'Announcements', Megaphone], ['event', 'Event settings', Settings2],
];

export default function AdminWorkspace({ user }) {
  const [tab, setTab] = useState('registrations');
  const [state, setState] = useState({ stats: null, registrations: [], payments: [], tickets: [], checkIns: [], announcements: [], event: null });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [announcement, setAnnouncement] = useState({ title: '', body: '', published: true });
  const [scheduleText, setScheduleText] = useState('');
  const [selectedRegistration, setSelectedRegistration] = useState(null);
  const [deletingRegistrationId, setDeletingRegistrationId] = useState('');

  const load = async () => {
    setBusy(true); setError('');
    try {
      const [stats, registrations, payments, tickets, checkIns, announcements, event] = await Promise.all([
        api('/admin/analytics'), api('/admin/registrations'), api('/admin/payments'), api('/admin/tickets'), api('/admin/check-ins'), api('/admin/announcements'), api('/event'),
      ]);
      setState({ stats, registrations: registrations.registrations, payments: payments.payments, tickets: tickets.tickets, checkIns: checkIns.checkIns, announcements: announcements.announcements, event: event.event });
      setScheduleText((event.event.schedule || []).map((item) => `${item.time} | ${item.title} | ${item.detail}`).join('\n'));
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const reviewPayment = async (paymentId, action) => {
    setError(''); setNotice('');
    if (action === 'approve' && !window.confirm('Confirm you checked the incoming transfer in the organizer account and matched the amount and UPI reference?')) return;
    try {
      await api(`/admin/payments/${paymentId}/${action}`, { method: 'POST' });
      setNotice(action === 'approve' ? 'Payment verified and registration confirmed.' : 'Payment reference rejected.');
      await load();
    } catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); }, []);

  const registrations = useMemo(() => state.registrations.filter((row) => {
    const matchesStatus = filter === 'all' || row.paymentStatus === filter;
    const text = `${row.registrationId} ${row.teamName} ${row.leader.name} ${row.leader.email}`.toLowerCase();
    return matchesStatus && text.includes(query.toLowerCase());
  }), [state.registrations, filter, query]);
  const payments = useMemo(() => state.payments.filter((row) => `${row.paymentReference || ''} ${row.registration?.teamName || ''} ${row.registration?.registrationId || ''}`.toLowerCase().includes(query.toLowerCase())), [state.payments, query]);
  const tickets = useMemo(() => state.tickets.filter((row) => `${row.ticketId} ${row.registration?.teamName || ''} ${row.registration?.registrationId || ''}`.toLowerCase().includes(query.toLowerCase())), [state.tickets, query]);

  const checkInTeam = async (id) => {
    setError(''); setNotice('');
    try { await api(`/admin/registrations/${id}/check-in`, { method: 'POST' }); setNotice('Team checked in.'); await load(); }
    catch (e) { setError(e.message); }
  };
  const deleteRegistration = async (row) => {
    const confirmed = window.confirm(
      `Permanently delete ${row.teamName} (${row.registrationId})? This also deletes its payment records, ticket, and check-in history. This cannot be undone.`,
    );
    if (!confirmed) return;
    setError(''); setNotice(''); setDeletingRegistrationId(row._id);
    try {
      await api(`/admin/registrations/${row._id}`, { method: 'DELETE' });
      setSelectedRegistration((current) => current?._id === row._id ? null : current);
      setNotice(`Registration ${row.registrationId} deleted.`);
      await load();
    } catch (e) { setError(e.message); }
    finally { setDeletingRegistrationId(''); }
  };
  const exportCsv = () => {
    const columns = ['Registration ID', 'Team', 'Leader', 'Email', 'College', 'Team size', 'Payment status', 'Payment ID', 'Amount', 'Registered at'];
    const rows = registrations.map((row) => [row.registrationId, row.teamName, row.leader.name, row.leader.email, row.college, row.members.length + 1, row.paymentStatus, row.payment?.paymentReference || '', row.amount, new Date(row.createdAt).toISOString()]);
    const csv = [columns, ...rows].map((row) => row.map((field) => `"${String(field ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'hacknova-registrations.csv'; anchor.click(); URL.revokeObjectURL(url);
  };
  const saveEvent = async (e) => {
    e.preventDefault(); setNotice(''); setError('');
    const schedule = scheduleText.split('\n').map((line) => line.split('|').map((part) => part.trim())).filter((parts) => parts.some(Boolean)).map(([time, title, detail]) => ({ time, title, detail }));
    if (schedule.some((item) => !item.time || !item.title || !item.detail)) return setError('Use one complete schedule item per line: time | title | detail.');
    try { await api('/admin/event', { method: 'PUT', body: JSON.stringify({ ...state.event, schedule }) }); setNotice('Event details saved.'); await load(); }
    catch (e) { setError(e.message); }
  };
  const publishAnnouncement = async (e) => {
    e.preventDefault(); setNotice(''); setError('');
    try {
      const response = await api('/admin/announcements', { method: 'POST', body: JSON.stringify(announcement) });
      setNotice(announcement.published ? `Announcement published. Email sent to ${response.emailed} paid team leaders.` : 'Announcement saved as a draft.');
      setAnnouncement({ title: '', body: '', published: true }); await load();
    } catch (e) { setError(e.message); }
  };
  const stat = state.stats || {};
  const title = tabs.find(([key]) => key === tab)?.[1];
  return <main className="admin-workspace">
    <aside className="admin-workspace-sidebar"><Brand /><div className="workspace-label">VIBECODING 2026</div><nav>{tabs.map(([key, label, Icon]) => <button key={key} className={`admin-workspace-link ${tab === key ? 'active' : ''}`} onClick={() => { setTab(key); setQuery(''); setError(''); setNotice(''); }}><Icon size={16} />{label}</button>)}</nav><div className="workspace-account"><span>{user?.name?.slice(0, 1) || 'A'}</span><div><strong>{user?.name || 'Organizer'}</strong><small>EVENT ADMIN</small></div></div></aside>
    <section className="admin-workspace-main"><header className="workspace-heading"><div><div className="section-index">ORGANIZER WORKSPACE / ANITS</div><h1>{title}</h1></div><button className="button button-outline" disabled={busy} onClick={load}><RefreshCw size={14} /> Refresh</button></header>
      {error && <div className="notice notice-error">{error}</div>}{notice && <div className="notice notice-success"><Check size={14} />{notice}</div>}
      {tab === 'registrations' && <>
        <div className="workspace-stats">{[['TOTAL TEAMS', stat.totalRegistrations ?? 0], ['PAYMENTS SUCCESSFUL', stat.successfulPayments ?? 0], ['PAYMENT PENDING', stat.pendingPayments ?? 0], ['REJECTED REFERENCES', stat.failedPayments ?? 0], ['REVENUE', `₹${Number(stat.revenue || 0).toLocaleString('en-IN')}`], ['CHECKED IN', stat.checkedIn ?? 0]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
        <div className="workspace-toolbar"><label className="workspace-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search team, leader, email or registration ID" /></label><select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Payment status filter"><option value="all">All payments</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="failed">Failed</option></select><button className="button button-dark" onClick={exportCsv}><Download size={14} /> Export CSV</button></div>
        <div className="workspace-table-wrap"><table><thead><tr><th>TEAM / REGISTRATION</th><th>TEAM LEADER</th><th>SIZE</th><th>PAYMENT</th><th>REGISTERED</th><th>ENTRY</th><th>ACTION</th></tr></thead><tbody>{registrations.map((row) => <tr key={row._id}><td><button className="registration-detail-trigger" onClick={() => setSelectedRegistration(row)}>{row.teamName}</button><small>{row.registrationId}</small></td><td><strong>{row.leader.name}</strong><small>{row.leader.email}</small></td><td>{row.members.length + 1}</td><td><span className={`status-pill status-${row.paymentStatus}`}>{row.paymentStatus}</span></td><td>{new Date(row.createdAt).toLocaleDateString()}</td><td>{row.checkedInAt ? <span className="checked-label"><Check size={13} /> Checked in</span> : row.paymentStatus === 'paid' ? <button className="table-action" onClick={() => checkInTeam(row._id)}>Check in <ArrowUpRight size={13} /></button> : 'Not eligible'}</td><td><div className="payment-review-actions"><button className="table-action payment-reject" disabled={Boolean(deletingRegistrationId)} onClick={() => deleteRegistration(row)}>{deletingRegistrationId === row._id ? 'Deleting...' : <><Trash2 size={13} /> Delete</>}</button></div></td></tr>)}</tbody></table>{!busy && registrations.length === 0 && <div className="table-empty">No registrations match this view.</div>}</div><div className="workspace-table-caption">{registrations.length} matching teams</div>
      </>}
      {tab === 'payments' && <><div className="upi-review-warning">Verify each UPI transaction in the receiving bank account before approving it. A submitted reference alone is not proof of payment.</div><div className="workspace-toolbar"><label className="workspace-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search team, registration or UPI reference" /></label></div><div className="workspace-table-wrap"><table><thead><tr><th>TEAM</th><th>PROVIDER</th><th>UPI TRANSACTION REFERENCE</th><th>AMOUNT</th><th>STATUS</th><th>UPDATED</th><th>REVIEW</th></tr></thead><tbody>{payments.map((row) => <tr key={row._id}><td><strong>{row.registration?.teamName || 'Registration'}</strong><small>{row.registration?.registrationId}</small></td><td>{row.provider === 'upi_manual' ? 'UPI' : row.provider}</td><td>{row.paymentReference || '—'}</td><td>₹{(row.amount / 100).toLocaleString('en-IN')}</td><td><span className={`status-pill status-${row.status}`}>{row.status.replace('_', ' ')}</span></td><td>{new Date(row.updatedAt).toLocaleString()}</td><td>{row.provider === 'upi_manual' && row.status === 'pending_review' ? <div className="payment-review-actions"><button className="table-action" onClick={() => reviewPayment(row._id, 'approve')}>Verify & approve <Check size={13} /></button><button className="table-action payment-reject" onClick={() => reviewPayment(row._id, 'reject')}>Reject</button></div> : '—'}</td></tr>)}</tbody></table>{!busy && payments.length === 0 && <div className="table-empty">No payments found.</div>}</div></>}
      {tab === 'tickets' && <><div className="ticket-admin-callout"><div><QrCode size={18} /><div><strong>At the door?</strong><small>Use the live scanner to verify QR tokens and prevent repeat entry.</small></div></div><Link className="button button-lime" to="/scanner">Open scanner <ArrowUpRight size={14} /></Link></div><div className="workspace-toolbar"><label className="workspace-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ticket ID, team or registration ID" /></label></div><div className="workspace-table-wrap"><table><thead><tr><th>TICKET ID</th><th>TEAM</th><th>REGISTRATION</th><th>PAYMENT</th><th>ISSUED</th><th>CHECK-IN</th></tr></thead><tbody>{tickets.map((row) => <tr key={row._id}><td><strong>{row.ticketId}</strong></td><td>{row.registration?.teamName}</td><td>{row.registration?.registrationId}</td><td><span className={`status-pill status-${row.registration?.paymentStatus}`}>{row.registration?.paymentStatus}</span></td><td>{new Date(row.issuedAt).toLocaleDateString()}</td><td>{row.checkedInAt ? new Date(row.checkedInAt).toLocaleString() : 'Unused'}</td></tr>)}</tbody></table>{!busy && tickets.length === 0 && <div className="table-empty">No tickets match this search.</div>}</div></>}
      {tab === 'checkins' && <div className="workspace-table-wrap"><table><thead><tr><th>TEAM</th><th>REGISTRATION</th><th>TEAM LEADER</th><th>CHECKED IN AT</th><th>ORGANIZER</th></tr></thead><tbody>{state.checkIns.map((row) => <tr key={row._id}><td><strong>{row.registration?.teamName}</strong></td><td>{row.registration?.registrationId}</td><td>{row.registration?.leader?.name}</td><td>{new Date(row.checkedInAt).toLocaleString()}</td><td>{row.checkedInBy?.name}</td></tr>)}</tbody></table>{!busy && state.checkIns.length === 0 && <div className="table-empty">No check-ins recorded.</div>}</div>}
      {tab === 'announcements' && <div className="announcements-admin"><form className="announcement-form" onSubmit={publishAnnouncement}><div className="section-index">SEND AN EVENT UPDATE</div><h2>Say something useful.</h2><label className="field">Announcement title<input required minLength="3" maxLength="120" value={announcement.title} onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })} placeholder="What should teams know?" /></label><label className="field">Message<textarea required minLength="3" maxLength="2000" rows="5" value={announcement.body} onChange={(e) => setAnnouncement({ ...announcement, body: e.target.value })} placeholder="Write your update…" /></label><label className="announcement-publish"><input type="checkbox" checked={announcement.published} onChange={(e) => setAnnouncement({ ...announcement, published: e.target.checked })} /> Publish now and email paid team leaders</label><button className="button button-lime">{announcement.published ? 'Publish announcement' : 'Save draft'} <ArrowUpRight size={14} /></button></form><div className="announcement-history"><div className="section-index">RECENT UPDATES</div>{state.announcements.length ? state.announcements.map((item) => <article key={item._id}><div><strong>{item.title}</strong><small>{item.published ? 'PUBLISHED' : 'DRAFT'} · {new Date(item.updatedAt).toLocaleDateString()}</small></div><p>{item.body}</p></article>) : <div className="table-empty">No announcements yet.</div>}</div></div>}
      {tab === 'event' && state.event && <form className="event-settings workspace-event-settings" onSubmit={saveEvent}><div className="settings-intro"><span className="section-index">PUBLIC EVENT DETAILS</span><h2>Keep the details current.</h2><p>Changes here affect the public event page and new registrations.</p></div><div className="input-grid"><label className="field">Event name<input required value={state.event.name || ''} onChange={(e) => setState({ ...state, event: { ...state.event, name: e.target.value } })} /></label><label className="field">Venue<input required value={state.event.venue || ''} onChange={(e) => setState({ ...state, event: { ...state.event, venue: e.target.value } })} /></label><label className="field">Event date<input required type="datetime-local" value={state.event.eventDate ? new Date(state.event.eventDate).toISOString().slice(0, 16) : ''} onChange={(e) => setState({ ...state, event: { ...state.event, eventDate: e.target.value ? new Date(e.target.value).toISOString() : '' } })} /></label><label className="field field-wide">Team pricing<span className="field-hint">Pricing is fixed per team size: 2 members ₹700 · 3 ₹999 · 4 ₹1,300 · 5 ₹1,500.</span></label><label className="field">Maximum teams<input required type="number" min="1" value={state.event.maxTeams ?? 100} onChange={(e) => setState({ ...state, event: { ...state.event, maxTeams: Number(e.target.value) } })} /></label><label className="announcement-publish"><input type="checkbox" checked={state.event.registrationOpen ?? true} onChange={(e) => setState({ ...state, event: { ...state.event, registrationOpen: e.target.checked } })} /> Registration is open</label><label className="field field-wide">Schedule <span className="field-hint">One event per line: time | title | detail</span><textarea rows="7" value={scheduleText} onChange={(e) => setScheduleText(e.target.value)} placeholder={'8:30 AM · 5 Jan | Team reporting | Check-in with your college ID'} /></label></div><button className="button button-lime">Save event details <Check size={14} /></button></form>}
      {selectedRegistration && <div className="registration-modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setSelectedRegistration(null); }}><section className="registration-modal" role="dialog" aria-modal="true" aria-label={`Team details for ${selectedRegistration.teamName}`}><header><div><span className="section-index">{selectedRegistration.registrationId} / COMPLETE TEAM</span><h2>{selectedRegistration.teamName}</h2></div><button className="icon-button" aria-label="Close team details" onClick={() => setSelectedRegistration(null)}>×</button></header><div className="registration-modal-meta"><span>{selectedRegistration.college}</span><span>{selectedRegistration.members.length + 1} team members</span><span>{new Date(selectedRegistration.createdAt).toLocaleString()}</span></div><h3>Team leader</h3><div className="registration-person"><strong>{selectedRegistration.leader.name}</strong><span>{selectedRegistration.leader.email}</span><span>{selectedRegistration.leader.phone}</span><small>TEAM LEAD</small></div><h3>Team members</h3><div className="registration-people">{selectedRegistration.members.map((member, index) => <article className="registration-person" key={`${member.email}-${index}`}><strong>{member.name}</strong><span>{member.email}</span><span>{member.phone}</span><small>{member.department} · {member.year}</small></article>)}</div><div className="registration-modal-payment"><span>Payment status</span><strong>{selectedRegistration.paymentStatus} · ₹{selectedRegistration.amount}</strong>{selectedRegistration.payment?.paymentReference && <small>UPI reference: {selectedRegistration.payment.paymentReference}</small>}</div></section></div>}
    </section>
  </main>;
}
