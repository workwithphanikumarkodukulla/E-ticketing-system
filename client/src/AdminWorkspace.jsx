import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BadgeCheck, Check, ClipboardList, Code2, Download, ExternalLink, Eye, EyeOff, Megaphone, QrCode, RefreshCw, Search, Settings2, Ticket, Trash2, Trophy, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from './api.js';
import './admin.css';
import './admin-leaderboard.css';
import './admin-modal.css';

function Brand() {
  return <Link className="brand" to="/" aria-label="Hacknova 2K27 home"><span className="brand-mark"><Code2 size={18} /></span><span>hack<span className="brand-light">nova</span><sup>27</sup></span></Link>;
}

const tabs = [
  ['registrations', 'Registrations', ClipboardList], ['teams', 'Teams', Users], ['submissions', 'Submissions', ExternalLink],
  ['payments', 'Payments', ClipboardList], ['tickets', 'Tickets', Ticket],
  ['checkins', 'Check-in & attendance', BadgeCheck], ['leaderboard', 'Leaderboard', Trophy], ['announcements', 'Announcements', Megaphone], ['event', 'Event settings', Settings2],
];

function downloadCsv(filename, columns, rows) {
  const csv = [columns, ...rows].map((row) => row.map((field) => {
    const value = String(field ?? '');
    const safeValue = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safeValue.replaceAll('"', '""')}"`;
  }).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function AdminWorkspace({ user }) {
  const [tab, setTab] = useState('registrations');
  const [state, setState] = useState({ stats: null, registrations: [], payments: [], tickets: [], attendance: [], submissions: [], leaderboard: { teams: [], awards: [] }, announcements: [], event: null });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [announcement, setAnnouncement] = useState({ title: '', body: '', published: true });
  const [scheduleText, setScheduleText] = useState('');
  const [selectedRegistration, setSelectedRegistration] = useState(null);
  const [deletingRegistrationId, setDeletingRegistrationId] = useState('');
  const [leaderPassword, setLeaderPassword] = useState('');
  const [showLeaderPassword, setShowLeaderPassword] = useState(false);
  const [passwordResetBusy, setPasswordResetBusy] = useState(false);
  const [passwordResetNotice, setPasswordResetNotice] = useState('');
  const [passwordResetError, setPasswordResetError] = useState('');

  const load = async () => {
    setBusy(true); setError('');
    try {
      const [stats, registrations, payments, tickets, attendance, submissions, leaderboard, announcements, event] = await Promise.all([
        api('/admin/analytics'), api('/admin/registrations'), api('/admin/payments'), api('/admin/tickets'), api('/admin/attendance'), api('/admin/submissions'), api('/admin/leaderboard'), api('/admin/announcements'), api('/event'),
      ]);
      setState({ stats, registrations: registrations.registrations, payments: payments.payments, tickets: tickets.tickets, attendance: attendance.students, submissions: submissions.submissions, leaderboard, announcements: announcements.announcements, event: event.event });
      setScheduleText((event.event.schedule || []).map((item) => `${item.time} | ${item.title} | ${item.detail}`).join('\n'));
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const refreshLeaderboard = async () => {
    setError('');
    try {
      const leaderboard = await api('/admin/leaderboard');
      setState((current) => ({ ...current, leaderboard }));
    } catch (e) {
      setError(e.message);
    }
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
  useEffect(() => { if (tab === 'leaderboard') refreshLeaderboard(); }, [tab]);

  const registrations = useMemo(() => state.registrations.filter((row) => {
    const matchesStatus = filter === 'all' || row.paymentStatus === filter;
    const text = `${row.registrationId} ${row.teamName} ${row.leader.name} ${row.leader.email} ${JSON.stringify(row.members)}`.toLowerCase();
    return row.status !== 'cancelled' && matchesStatus && text.includes(query.toLowerCase());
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
  const closeRegistrationDetails = () => {
    setSelectedRegistration(null);
    setLeaderPassword('');
    setShowLeaderPassword(false);
    setPasswordResetNotice('');
    setPasswordResetError('');
  };
  const openRegistrationDetails = (registration) => {
    setLeaderPassword('');
    setShowLeaderPassword(false);
    setPasswordResetNotice('');
    setPasswordResetError('');
    setSelectedRegistration(registration);
  };
  const updateLeaderPassword = async (event) => {
    event.preventDefault();
    if (!selectedRegistration) return;
    setPasswordResetBusy(true);
    setPasswordResetNotice('');
    setPasswordResetError('');
    try {
      const result = await api(`/admin/registrations/${selectedRegistration._id}/leader-password`, {
        method: 'PUT',
        body: JSON.stringify({ password: leaderPassword }),
      });
      setPasswordResetNotice(result.accountCreated
        ? 'Participant account created and password set. Share the team lead email and password securely.'
        : 'Team lead password updated. Share the new password securely.');
    } catch (e) {
      setPasswordResetError(e.message);
    } finally {
      setPasswordResetBusy(false);
    }
  };
  const exportCsv = () => downloadCsv('hacknova-registrations.csv', [
    'Registration record ID', 'Leader account ID', 'Registration ID', 'Team', 'College', 'Team size', 'Team lead details', 'Team member details',
    'Registration status', 'Payment status', 'Amount (INR)', 'Payment details', 'Ticket ID',
    'Ticket issued at', 'Event date', 'Venue', 'Checked in at', 'Code of conduct accepted at',
    'GitHub repository', 'GitHub submitted at', 'Deployment URL', 'Deployment submitted at', 'Registered at',
  ], registrations.map((row) => [
    row._id, row.user, row.registrationId, row.teamName, row.college, row.members.length + 1,
    JSON.stringify(row.leader), JSON.stringify(row.members), row.status, row.paymentStatus,
    row.amount, JSON.stringify(row.payment), row.ticket?.ticketId || '', row.ticket?.issuedAt || '',
    row.ticket?.eventDate || '', row.ticket?.venue || '', row.checkedInAt || '', row.conductAcceptedAt || '',
    row.projectSubmission?.githubRepoUrl || '', row.projectSubmission?.githubSubmittedAt || '',
    row.projectSubmission?.deploymentUrl || '', row.projectSubmission?.deploymentSubmittedAt || '',
    row.createdAt ? new Date(row.createdAt).toISOString() : '',
  ]));
  const exportAttendance = () => downloadCsv('hacknova-check-in-attendance.csv', [
    'Attendance', 'Student name', 'Email', 'Phone', 'Role', 'Department', 'Year',
    'Team', 'Registration ID', 'College', 'Payment status', 'Registration status', 'Checked in at',
    'Checked in by',
  ], state.attendance.map((row) => [
    row.attendance, row.name, row.email, row.phone, row.role, row.department, row.year,
    row.teamName, row.registrationId, row.college, row.paymentStatus, row.registrationStatus, row.checkedInAt || '', row.checkedInBy || '',
  ]));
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
    <aside className="admin-workspace-sidebar"><Brand /><div className="workspace-label">VIBECODING 2026</div><nav>{tabs.map(([key, label, Icon]) => <button key={key} className={`admin-workspace-link ${tab === key ? 'active' : ''}`} onClick={() => { setTab(key); setQuery(''); setFilter('all'); setError(''); setNotice(''); }}><Icon size={16} />{label}</button>)}</nav><div className="workspace-account"><span>{user?.name?.slice(0, 1) || 'A'}</span><div><strong>{user?.name || 'Organizer'}</strong><small>EVENT ADMIN</small></div></div></aside>
    <section className="admin-workspace-main"><header className="workspace-heading"><div><div className="section-index">ORGANIZER WORKSPACE / ANITS</div><h1>{title}</h1></div><button className="button button-outline" disabled={busy} onClick={load}><RefreshCw size={14} /> Refresh</button></header>
      {error && <div className="notice notice-error">{error}</div>}{notice && <div className="notice notice-success"><Check size={14} />{notice}</div>}
      {tab === 'registrations' && <>
        <div className="workspace-stats">{[['TOTAL TEAMS', stat.totalRegistrations ?? 0], ['TOTAL STUDENTS', stat.totalStudents ?? 0], ['PAYMENTS SUCCESSFUL', stat.successfulPayments ?? 0], ['PAYMENT PENDING', stat.pendingPayments ?? 0], ['REJECTED REFERENCES', stat.failedPayments ?? 0], ['REVENUE', `₹${Number(stat.revenue || 0).toLocaleString('en-IN')}`], ['CHECKED IN', stat.checkedIn ?? 0]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
        <div className="workspace-toolbar"><label className="workspace-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search team, leader, email or registration ID" /></label><select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Payment status filter"><option value="all">All payments</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="failed">Failed</option></select><button className="button button-dark" onClick={exportCsv}><Download size={14} /> Export CSV</button></div>
        <div className="workspace-table-wrap"><table><thead><tr><th>TEAM / REGISTRATION</th><th>TEAM LEADER</th><th>SIZE</th><th>PAYMENT</th><th>REGISTERED</th><th>ENTRY</th><th>ACTION</th></tr></thead><tbody>{registrations.map((row) => <tr key={row._id}><td><button className="registration-detail-trigger" onClick={() => openRegistrationDetails(row)}>{row.teamName}</button><small>{row.registrationId}</small></td><td><strong>{row.leader.name}</strong><small>{row.leader.email}</small></td><td>{row.members.length + 1}</td><td><span className={`status-pill status-${row.paymentStatus}`}>{row.paymentStatus}</span></td><td>{new Date(row.createdAt).toLocaleDateString()}</td><td>{row.checkedInAt ? <span className="checked-label"><Check size={13} /> Checked in</span> : row.paymentStatus === 'paid' ? <button className="table-action" onClick={() => checkInTeam(row._id)}>Check in <ArrowUpRight size={13} /></button> : 'Not eligible'}</td><td><div className="payment-review-actions"><button className="table-action payment-reject" disabled={Boolean(deletingRegistrationId)} onClick={() => deleteRegistration(row)}>{deletingRegistrationId === row._id ? 'Deleting...' : <><Trash2 size={13} /> Delete</>}</button></div></td></tr>)}</tbody></table>{!busy && registrations.length === 0 && <div className="table-empty">No registrations match this view.</div>}</div><div className="workspace-table-caption">{registrations.length} matching teams</div>
      </>}
      {tab === 'teams' && <>
        <div className="workspace-stats">{[['REGISTERED TEAMS', stat.totalRegistrations ?? 0], ['REGISTERED STUDENTS', stat.totalStudents ?? 0]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
        <div className="workspace-toolbar"><label className="workspace-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search teams, leaders, members or registration ID" /></label><button className="button button-dark" onClick={exportCsv}><Download size={14} /> Export all team data</button></div>
        <div className="workspace-table-wrap"><table><thead><tr><th>TEAM / REGISTRATION</th><th>TEAM LEAD</th><th>TEAM MEMBERS</th><th>COLLEGE</th><th>SIZE</th><th>PAYMENT</th><th>ROSTER</th></tr></thead><tbody>{registrations.map((row) => <tr key={row._id}><td><strong>{row.teamName}</strong><small>{row.registrationId}</small></td><td><strong>{row.leader.name}</strong><small>{row.leader.email} · {row.leader.phone}</small></td><td>{row.members.map((member) => member.name).join(', ') || '—'}<small>{row.members.map((member) => member.email).join(', ')}</small></td><td>{row.college}</td><td>{row.members.length + 1}</td><td><span className={`status-pill status-${row.paymentStatus}`}>{row.paymentStatus}</span></td><td><button className="table-action" onClick={() => openRegistrationDetails(row)}>View details <ArrowUpRight size={13} /></button></td></tr>)}</tbody></table>{!busy && registrations.length === 0 && <div className="table-empty">No teams match this search.</div>}</div><div className="workspace-table-caption">{registrations.length} matching teams · full roster and contact details available from View details</div>
      </>}
      {tab === 'submissions' && <>
        <div className="workspace-toolbar"><label className="workspace-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search teams, registration IDs or leaders" /></label></div>
        <div className="workspace-table-wrap"><table><thead><tr><th>TEAM / REGISTRATION</th><th>TEAM LEAD</th><th>GITHUB REPOSITORY</th><th>DEPLOYMENT URL</th><th>SUBMITTED</th></tr></thead><tbody>{state.submissions.filter((row) => `${row.teamName} ${row.registrationId} ${row.leader.name}`.toLowerCase().includes(query.toLowerCase())).map((row) => <tr key={row._id}><td><strong>{row.teamName}</strong><small>{row.registrationId}</small></td><td>{row.leader.name}<small>{row.leader.email}</small></td><td>{row.projectSubmission?.githubRepoUrl ? <a href={row.projectSubmission.githubRepoUrl} target="_blank" rel="noopener noreferrer">{row.projectSubmission.githubRepoUrl}</a> : 'Not submitted'}<small>{row.projectSubmission?.githubSubmittedAt ? new Date(row.projectSubmission.githubSubmittedAt).toLocaleString() : ''}</small></td><td>{row.projectSubmission?.deploymentUrl ? <a href={row.projectSubmission.deploymentUrl} target="_blank" rel="noopener noreferrer">{row.projectSubmission.deploymentUrl}</a> : 'Not submitted'}<small>{row.projectSubmission?.deploymentSubmittedAt ? new Date(row.projectSubmission.deploymentSubmittedAt).toLocaleString() : ''}</small></td><td>{row.projectSubmission?.updatedAt ? new Date(row.projectSubmission.updatedAt).toLocaleString() : 'No submissions'}</td></tr>)}</tbody></table>{!busy && state.submissions.length === 0 && <div className="table-empty">No teams registered yet.</div>}</div>
      </>}
      {tab === 'leaderboard' && <>
        <div className="leaderboard-intro">
          <div><Trophy size={20} /><div><strong>Jury-scored standings</strong><small>Team averages include every registered participant. Final ranking requires scores in both rounds.</small></div></div>
          <button className="button button-outline" onClick={refreshLeaderboard}><RefreshCw size={14} /> Refresh standings</button>
        </div>
        <div className="leaderboard-awards">
          {state.leaderboard.awards.map((award) => <article className={`leaderboard-award award-rank-${award.rank}`} key={award.rank}>
            <span>{award.award}</span><strong>{award.teamName}</strong><small>{award.overallAverage.toFixed(2)} / 100 · Rank {award.rank}</small>
          </article>)}
          {!state.leaderboard.awards.length && <div className="leaderboard-empty">Awards will appear when at least one team has complete marks for both rounds.</div>}
        </div>
        <div className="workspace-table-wrap leaderboard-table-wrap"><table><thead><tr><th>RANK / TEAM</th><th>ROUND 1 AVG</th><th>ROUND 2 AVG</th><th>OVERALL / AWARD</th><th>INDIVIDUAL MARKS</th></tr></thead><tbody>
          {state.leaderboard.teams.map((team) => <tr key={team.id}>
            <td><strong>{team.rank ? `#${team.rank} · ` : ''}{team.teamName}</strong><small>{team.registrationId} · {team.teamSize} members</small></td>
            <td>{team.rounds[1].average === null ? 'Awaiting all scores' : `${team.rounds[1].average.toFixed(2)} / 100`}</td>
            <td>{team.rounds[2].average === null ? 'Awaiting all scores' : `${team.rounds[2].average.toFixed(2)} / 100`}</td>
            <td>{team.overallAverage === null ? 'Not ranked yet' : <><strong>{team.overallAverage.toFixed(2)} / 100</strong><small>{team.award || `Rank ${team.rank}`}</small></>}</td>
            <td><details className="leaderboard-details"><summary>View marks</summary>{[1, 2].map((round) => <section key={round}><strong>Round {round}</strong>{team.rounds[round].scores.map((person) => <p key={person.participantEmail}>{person.participantName}: {person.score === null ? 'Not scored' : `${person.score} / 100`}</p>)}</section>)}</details></td>
          </tr>)}
        </tbody></table>{!busy && state.leaderboard.teams.length === 0 && <div className="table-empty">No paid, confirmed teams to rank yet.</div>}</div>
        <p className="leaderboard-tiebreak">Tie-break order: overall average, Round 2 average, Round 1 average, then team name.</p>
      </>}
      {tab === 'payments' && <><div className="upi-review-warning">Verify each UPI transaction in the receiving bank account before approving it. A submitted reference alone is not proof of payment.</div><div className="workspace-toolbar"><label className="workspace-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search team, registration or UPI reference" /></label></div><div className="workspace-table-wrap"><table><thead><tr><th>TEAM</th><th>PROVIDER</th><th>UPI TRANSACTION REFERENCE</th><th>AMOUNT</th><th>STATUS</th><th>UPDATED</th><th>REVIEW</th></tr></thead><tbody>{payments.map((row) => <tr key={row._id}><td><strong>{row.registration?.teamName || 'Registration'}</strong><small>{row.registration?.registrationId}</small></td><td>{row.provider === 'upi_manual' ? 'UPI' : row.provider}</td><td>{row.paymentReference || '—'}</td><td>₹{(row.amount / 100).toLocaleString('en-IN')}</td><td><span className={`status-pill status-${row.status}`}>{row.status.replace('_', ' ')}</span></td><td>{new Date(row.updatedAt).toLocaleString()}</td><td>{row.provider === 'upi_manual' && row.status === 'pending_review' ? <div className="payment-review-actions"><button className="table-action" onClick={() => reviewPayment(row._id, 'approve')}>Verify & approve <Check size={13} /></button><button className="table-action payment-reject" onClick={() => reviewPayment(row._id, 'reject')}>Reject</button></div> : '—'}</td></tr>)}</tbody></table>{!busy && payments.length === 0 && <div className="table-empty">No payments found.</div>}</div></>}
      {tab === 'tickets' && <><div className="ticket-admin-callout"><div><QrCode size={18} /><div><strong>At the door?</strong><small>Use the live scanner to verify QR tokens and prevent repeat entry.</small></div></div><Link className="button button-lime" to="/scanner">Open scanner <ArrowUpRight size={14} /></Link></div><div className="workspace-toolbar"><label className="workspace-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ticket ID, team or registration ID" /></label></div><div className="workspace-table-wrap"><table><thead><tr><th>TICKET ID</th><th>TEAM</th><th>REGISTRATION</th><th>PAYMENT</th><th>ISSUED</th><th>CHECK-IN</th></tr></thead><tbody>{tickets.map((row) => <tr key={row._id}><td><strong>{row.ticketId}</strong></td><td>{row.registration?.teamName}</td><td>{row.registration?.registrationId}</td><td><span className={`status-pill status-${row.registration?.paymentStatus}`}>{row.registration?.paymentStatus}</span></td><td>{new Date(row.issuedAt).toLocaleDateString()}</td><td>{row.checkedInAt ? new Date(row.checkedInAt).toLocaleString() : 'Unused'}</td></tr>)}</tbody></table>{!busy && tickets.length === 0 && <div className="table-empty">No tickets match this search.</div>}</div></>}
      {tab === 'checkins' && <>
        <div className="upi-review-warning">Attendance is recorded per team: scanning or checking in a team ticket marks every listed team member present.</div>
        <div className="workspace-stats">{[['PRESENT STUDENTS', state.attendance.filter((row) => row.attendance === 'Present').length], ['ABSENT STUDENTS', state.attendance.filter((row) => row.attendance === 'Absent').length], ['TOTAL STUDENTS', state.attendance.length]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
        <div className="workspace-toolbar"><label className="workspace-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search student, team or registration ID" /></label><select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Attendance filter"><option value="all">Everyone</option><option value="Present">Present</option><option value="Absent">Absent</option></select><button className="button button-dark" onClick={exportAttendance}><Download size={14} /> Download attendance CSV</button></div>
        <div className="workspace-table-wrap"><table><thead><tr><th>ATTENDANCE</th><th>STUDENT</th><th>EMAIL / PHONE</th><th>TEAM / REGISTRATION</th><th>ROLE</th><th>PAYMENT</th><th>CHECKED IN AT</th><th>CHECKED IN BY</th></tr></thead><tbody>{state.attendance.filter((row) => (filter === 'all' || row.attendance === filter) && `${row.name} ${row.email} ${row.teamName} ${row.registrationId}`.toLowerCase().includes(query.toLowerCase())).map((row, index) => <tr key={`${row.registrationId}-${row.email}-${index}`}><td><span className={`status-pill status-${row.attendance.toLowerCase()}`}>{row.attendance}</span></td><td><strong>{row.name}</strong></td><td>{row.email}<small>{row.phone}</small></td><td>{row.teamName}<small>{row.registrationId}</small></td><td>{row.role}</td><td><span className={`status-pill status-${row.paymentStatus}`}>{row.paymentStatus}</span></td><td>{row.checkedInAt ? new Date(row.checkedInAt).toLocaleString() : '—'}</td><td>{row.checkedInBy || '—'}</td></tr>)}</tbody></table>{!busy && state.attendance.length === 0 && <div className="table-empty">No registrations found.</div>}</div>
      </>}
      {tab === 'announcements' && <div className="announcements-admin"><form className="announcement-form" onSubmit={publishAnnouncement}><div className="section-index">SEND AN EVENT UPDATE</div><h2>Say something useful.</h2><label className="field">Announcement title<input required minLength="3" maxLength="120" value={announcement.title} onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })} placeholder="What should teams know?" /></label><label className="field">Message<textarea required minLength="3" maxLength="2000" rows="5" value={announcement.body} onChange={(e) => setAnnouncement({ ...announcement, body: e.target.value })} placeholder="Write your update…" /></label><label className="announcement-publish"><input type="checkbox" checked={announcement.published} onChange={(e) => setAnnouncement({ ...announcement, published: e.target.checked })} /> Publish now and email paid team leaders</label><button className="button button-lime">{announcement.published ? 'Publish announcement' : 'Save draft'} <ArrowUpRight size={14} /></button></form><div className="announcement-history"><div className="section-index">RECENT UPDATES</div>{state.announcements.length ? state.announcements.map((item) => <article key={item._id}><div><strong>{item.title}</strong><small>{item.published ? 'PUBLISHED' : 'DRAFT'} · {new Date(item.updatedAt).toLocaleDateString()}</small></div><p>{item.body}</p></article>) : <div className="table-empty">No announcements yet.</div>}</div></div>}
      {tab === 'event' && state.event && <form className="event-settings workspace-event-settings" onSubmit={saveEvent}><div className="settings-intro"><span className="section-index">PUBLIC EVENT DETAILS</span><h2>Keep the details current.</h2><p>Changes here affect the public event page and new registrations.</p></div><div className="input-grid"><label className="field">Event name<input required value={state.event.name || ''} onChange={(e) => setState({ ...state, event: { ...state.event, name: e.target.value } })} /></label><label className="field">Venue<input required value={state.event.venue || ''} onChange={(e) => setState({ ...state, event: { ...state.event, venue: e.target.value } })} /></label><label className="field">Event date<input required type="datetime-local" value={state.event.eventDate ? new Date(state.event.eventDate).toISOString().slice(0, 16) : ''} onChange={(e) => setState({ ...state, event: { ...state.event, eventDate: e.target.value ? new Date(e.target.value).toISOString() : '' } })} /></label><label className="field field-wide">Team pricing<span className="field-hint">Pricing is fixed per team size: 2 members ₹700 · 3 ₹999 · 4 ₹1,300 · 5 ₹1,500.</span></label><label className="field">Maximum teams<input required type="number" min="1" value={state.event.maxTeams ?? 100} onChange={(e) => setState({ ...state, event: { ...state.event, maxTeams: Number(e.target.value) } })} /></label><label className="announcement-publish"><input type="checkbox" checked={state.event.registrationOpen ?? true} onChange={(e) => setState({ ...state, event: { ...state.event, registrationOpen: e.target.checked } })} /> Registration is open</label><label className="field field-wide">Schedule <span className="field-hint">One event per line: time | title | detail</span><textarea rows="7" value={scheduleText} onChange={(e) => setScheduleText(e.target.value)} placeholder={'8:30 AM · 5 Jan | Team reporting | Check-in with your college ID'} /></label></div><button className="button button-lime">Save event details <Check size={14} /></button></form>}
      {selectedRegistration && <div className="registration-modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) closeRegistrationDetails(); }}><section className="registration-modal" role="dialog" aria-modal="true" aria-label={`Team details for ${selectedRegistration.teamName}`}><header><div><span className="section-index">{selectedRegistration.registrationId} / COMPLETE TEAM</span><h2>{selectedRegistration.teamName}</h2></div><button className="icon-button" aria-label="Close team details" onClick={closeRegistrationDetails}>×</button></header><div className="registration-modal-meta"><span>{selectedRegistration.college}</span><span>{selectedRegistration.members.length + 1} team members</span><span>{new Date(selectedRegistration.createdAt).toLocaleString()}</span></div><h3>Team leader</h3><div className="registration-person"><strong>{selectedRegistration.leader.name}</strong><span>{selectedRegistration.leader.email}</span><span>{selectedRegistration.leader.phone}</span><small>TEAM LEAD</small></div><form className="registration-password-form" onSubmit={updateLeaderPassword}><div><strong>Set team lead password</strong><p>This resets the participant account password or creates an account if the team was added before the lead had one. Share the password with the lead through a secure channel.</p></div><label className="field">New password (at least 8 characters)<span className="registration-password-input"><input type={showLeaderPassword ? 'text' : 'password'} required minLength={8} maxLength={128} autoComplete="new-password" value={leaderPassword} onChange={(event) => setLeaderPassword(event.target.value)} /><button type="button" className="icon-button" aria-label={showLeaderPassword ? 'Hide password' : 'Show password'} onClick={() => setShowLeaderPassword((visible) => !visible)}>{showLeaderPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>{passwordResetError && <p className="registration-password-error" role="alert">{passwordResetError}</p>}{passwordResetNotice && <p className="registration-password-success" role="status">{passwordResetNotice}</p>}<button className="button button-lime" type="submit" disabled={passwordResetBusy || leaderPassword.length < 8}>{passwordResetBusy ? 'Updating password…' : 'Update lead password'}</button></form><h3>Team members</h3><div className="registration-people">{selectedRegistration.members.map((member, index) => <article className="registration-person" key={`${member.email}-${index}`}><strong>{member.name}</strong><span>{member.email}</span><span>{member.phone}</span><small>{member.department} · {member.year}</small></article>)}</div><div className="registration-modal-payment"><span>Payment status</span><strong>{selectedRegistration.paymentStatus} · ₹{selectedRegistration.amount}</strong>{selectedRegistration.payment?.paymentReference && <small>UPI reference: {selectedRegistration.payment.paymentReference}</small>}</div></section></div>}
    </section>
  </main>;
}
