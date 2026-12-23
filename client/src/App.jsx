import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, Check, ChevronDown, CircleHelp, Code2, Download, ExternalLink, Github, Instagram, LockKeyhole, LogOut, Mail, Menu, QrCode, ScanLine, ShieldCheck, Sparkles, Ticket, Trophy, Users, X } from 'lucide-react';
import { api, clearSession, getSession, saveSession } from './api.js';
import QrScanner from './QrScanner.jsx';
import AnnouncementsFeed from './AnnouncementsFeed.jsx';
import UpiPayment from './UpiPayment.jsx';
import HacknovaHome from './HacknovaHome.jsx';
import LoadingIntro from './LoadingIntro.jsx';
import ChristmasDecor from './ChristmasDecor.jsx';

const AdminWorkspace = lazy(() => import('./AdminWorkspace.jsx'));
const ParticipantDashboard = lazy(() => import('./ParticipantDashboard.jsx'));
const JuryWorkspace = lazy(() => import('./JuryWorkspace.jsx'));

const EVENT_DATE = new Date('2027-01-05T10:00:00+05:30');
const TEAM_PRICING = { 2: 700, 3: 999, 4: 1300, 5: 1500 };
const tracks = [
  { id: '01', name: 'Human-first AI', detail: 'Make intelligence feel more human.', color: 'lime' },
  { id: '02', name: 'Climate & Campus', detail: 'Build a better everyday, locally.', color: 'blue' },
  { id: '03', name: 'Open Innovation', detail: 'Your idea, your rules. Surprise us.', color: 'coral' },
];

function Brand({ compact = false }) {
  return <Link className={`brand ${compact ? 'brand-compact' : ''}`} to="/" aria-label="Hacknova 2K27 home"><span className="brand-mark"><Code2 size={18} strokeWidth={2.2} /></span><span>hack<span className="brand-light">nova</span><sup>27</sup></span></Link>;
}

function Header({ user, logout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const portalPath = user?.role === 'admin' ? '/admin' : user?.role === 'jury' ? '/jury' : '/dashboard';
  const portalLabel = user?.role === 'admin' ? 'Organizer' : user?.role === 'jury' ? 'Jury workspace' : 'My dashboard';
  return (
    <header className={`site-header${menuOpen ? " menu-open" : ""}`}>
      <div className="header-inner">
        <Brand />
        <nav
          id="primary-navigation"
          className={`main-nav ${menuOpen ? "is-open" : ""}`}
          aria-label="Primary navigation"
        >
          <Link to="/" onClick={() => setMenuOpen(false)}>Home</Link>
          <a href="/#event-details" onClick={() => setMenuOpen(false)}>Explore</a>
          <a href="/#schedule" onClick={() => setMenuOpen(false)}>Schedule</a>
          <a href="/#prizes" onClick={() => setMenuOpen(false)}>Prizes</a>
          <a href="/#rules" onClick={() => setMenuOpen(false)}>Rules</a>
          <a href="/#contact" onClick={() => setMenuOpen(false)}>Contact</a>
          <div className="mobile-nav-actions">
            {user ? (
              <Link className="nav-login" to={portalPath} onClick={() => setMenuOpen(false)}>
                Dashboard <ArrowUpRight size={15} />
              </Link>
            ) : (
              <Link className="nav-login" to="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
            )}
            <Link className="button button-small" to="/register" onClick={() => setMenuOpen(false)}>
              Register <ArrowUpRight size={15} />
            </Link>
          </div>
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <Link className="nav-login desktop-login" to={portalPath}>
                {portalLabel} <ArrowUpRight size={15} />
              </Link>
              <button className="icon-button header-logout" title="Log out" onClick={logout}>
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <Link className="nav-login desktop-login" to="/login">Log in</Link>
              <Link className="button button-small desktop-cta" to="/register">
                Register <ArrowUpRight size={15} />
              </Link>
            </>
          )}
          <button
            className="icon-button menu-button"
            aria-label="Toggle navigation"
            aria-controls="primary-navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}

function Countdown() {
  const [time, setTime] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setTime(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const distance = Math.max(0, EVENT_DATE.getTime() - time);
  const values = [['days', Math.floor(distance / 86400000)], ['hours', Math.floor(distance / 3600000) % 24], ['mins', Math.floor(distance / 60000) % 60], ['secs', Math.floor(distance / 1000) % 60]];
  return <div className="countdown" aria-label="Countdown to VibeCoding">{values.map(([label, value]) => <div className="countdown-unit" key={label}><strong>{String(value).padStart(2, '0')}</strong><span>{label}</span></div>)}</div>;
}

function LegacyHome() {
  const [faq, setFaq] = useState(0);
  const [event, setEvent] = useState(null);
  useEffect(() => { api('/event').then((r) => setEvent(r.event)).catch(() => {}); }, []);
  const eventDate = event?.eventDate ? new Date(event.eventDate) : EVENT_DATE;
  return <>
    <section className="hero" id="home"><div className="hero-grid" /><div className="hero-inner">
      <div className="hero-copy"><div className="eyebrow"><span className="live-dot" /> ANITS PRESENTS <span className="eyebrow-divider">/</span> 24-HOUR BUILD-A-THON</div><h1>Make it.<br /><span>Make it matter.</span></h1><p className="hero-subtitle">One night. A hundred bright ideas. Build something the world hasn’t seen yet at VibeCoding 2026.</p><div className="hero-buttons"><Link to="/register" className="button button-lime">Claim your team spot <ArrowUpRight size={17} /></Link><a className="text-link" href="#about">Explore the event <ArrowDown size={16} /></a></div><div className="hero-buttons hero-access"><Link to="/login" className="text-link">Participant login <ArrowUpRight size={15} /></Link><Link to="/admin/login" className="text-link">Admin login <LockKeyhole size={15} /></Link></div><div className="hero-proof"><div className="proof-avatars"><span>AK</span><span>SR</span><span>MP</span><span>+</span></div><span><b>Built for curious minds.</b><br />1–4 people, one big idea.</span></div></div>
      <div className="hero-art" aria-label="Abstract VibeCoding event graphic"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit orbit-c"/><div className="art-center"><span className="art-spark"><Sparkles size={26} /></span><span className="art-code">&lt; / &gt;</span><span className="art-caption">IDEA → REALITY</span></div><div className="art-sticker sticker-top"><span>BUILD</span><span>BRAVELY</span></div><div className="art-sticker sticker-bottom"><span>12—13</span><small>DEC · ANITS</small></div><div className="art-cross cross-one">+</div><div className="art-cross cross-two">+</div><div className="art-ring-label">DESIGN · CODE · COLLABORATE · REPEAT · </div></div>
      <div className="hero-bottom"><div className="hero-event"><CalendarDays size={16} /><span>{eventDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} <i>—</i> {event?.venue || 'ANITS, Visakhapatnam'}</span></div><div className="hero-count-label">THE CLOCK IS ALREADY TICKING <Countdown /></div></div>
    </div><div className="hero-side-note">ANITS · VISAKHAPATNAM · INDIA</div></section>
    <section className="ticker" aria-label="Event themes"><div className="ticker-track">{Array.from({ length: 2 }).map((_, i) => <span key={i}>IDEAS INTO IMPACT <b>✳</b> CODE WITH PURPOSE <b>✳</b> MAKE SOMETHING REAL <b>✳</b> VIBECODING 2026 <b>✳</b></span>)}</div></section>
    <section className="intro-section section-wrap" id="about"><div className="section-index">01 / THE GATHERING</div><div className="intro-content"><h2>Less talking.<br /><span>More making.</span></h2><div className="intro-text"><p>VibeCoding is ANITS’s 24-hour creative sprint for students who would rather build the thing than wait for it to exist.</p><p>Bring your team, your half-formed idea, and your willingness to try. We’ll bring the mentors, the caffeine, and a room full of people who get it.</p><Link className="under-link" to="/register">Find your people. Register your team <ArrowRight size={17} /></Link></div></div><div className="intro-stats"><div><strong>24<span>h</span></strong><small>TO MAKE IT REAL</small></div><div><strong>04</strong><small>MAKERS PER TEAM</small></div><div><strong>₹500</strong><small>PER TEAM · ONE TIME</small></div><div><strong>∞</strong><small>WAYS TO BUILD</small></div></div></section>
    <section className="tracks-section section-wrap"><div className="section-heading"><div><div className="section-index">02 / PICK A DIRECTION</div><h2>Choose your <span>rabbit hole.</span></h2></div><p>Starting point, not a box. The best projects tend to wander.</p></div><div className="track-grid">{tracks.map((track) => <article className={`track-card track-${track.color}`} key={track.id}><div className="track-top"><span>{track.id} / TRACK</span><ArrowUpRight size={19} /></div><div className="track-glyph">{track.id === '01' ? <Sparkles /> : track.id === '02' ? <span className="glyph-leaf">✳</span> : <Code2 />}</div><h3>{track.name}</h3><p>{track.detail}</p></article>)}</div></section>
    <section className="prize-section section-wrap" id="prizes"><div className="prize-orb"><Trophy size={30} /><span>THE GOOD<br />STUFF</span></div><div className="prize-copy"><div className="section-index">03 / WORTH THE SLEEP DEBT</div><h2>Big ideas.<br /><span>Bigger bragging rights.</span></h2><p>A prize pool built to back your next move. Final prize details are being locked in with our partners.</p><div className="prize-meta"><div><strong>₹ 1,00,000<span>+</span></strong><small>PRIZE POOL · TO BE CONFIRMED</small></div><div><strong>3</strong><small>TRACK WINNERS</small></div></div><Link className="button button-light" to="/register">Make your entry <ArrowUpRight size={17} /></Link></div><div className="prize-stamp">YOUR<br />NEXT<br />CHAPTER<br /><span>STARTS<br />HERE ↗</span></div></section>
    <section className="schedule-section section-wrap" id="schedule"><div className="section-heading"><div><div className="section-index">04 / THE RUN OF SHOW</div><h2>Twenty-four hours.<br /><span>Zero wasted.</span></h2></div><div className="schedule-date"><CalendarDays size={16} /> {eventDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div></div><div className="timeline">{(event?.schedule?.length ? event.schedule.map((item) => [item.time, item.title, item.detail]) : [['09:00', 'Check-in & coffee', 'Find your crew. Get settled.'], ['10:30', 'Opening notes', 'The brief, the rules, the possibilities.'], ['12:00', 'Build mode: ON', 'Mentors on deck. Lunch on us.'], ['19:00', 'Checkpoint + dinner', 'Show us where you’re at. Keep going.'], ['09:00', 'Demo day', 'Four minutes to make us believe.'], ['12:00', 'Winners & goodbyes', 'Take the idea back out there.']]).map(([time, title, detail], i) => <div className={`timeline-row ${i === 2 ? 'timeline-current' : ''}`} key={`${time}-${title}`}><span className="timeline-time">{time}<small>{i < 4 ? 'DAY 01' : 'DAY 02'}</small></span><span className="timeline-marker" /><div className="timeline-event"><h3>{title}</h3><p>{detail}</p></div><span className="timeline-tag">{i === 2 ? 'THE MAIN EVENT' : i === 5 ? 'WRAP' : ''}</span></div>)}</div></section>
    <section className="faq-section section-wrap" id="faq"><div className="faq-lead"><div className="section-index">05 / GOOD QUESTIONS</div><h2>Before you<br /><span>hit submit.</span></h2><p>Still curious? We like that. Drop us a line at <a href="mailto:vibecoding@anits.edu.in">vibecoding@anits.edu.in</a>.</p></div><div className="faq-list">{[
      ['Who can participate?', 'Any current college student can join. Bring a valid college ID for check-in. Teams can mix departments and years.'],
      ['How big can a team be?', 'Teams can have 1–4 people. The team leader completes registration and payment for the whole team.'],
      ['What should we bring?', 'Your laptop, charger, student ID, and an idea you’re excited about. We’ll share the venue checklist before the event.'],
      ['Is the ₹500 fee refundable?', 'The team registration fee is ₹500, paid once per team. Refunds and cancellation terms will be shared in the registration confirmation.'],
      ['Can we start building before the event?', 'You can think, research, and plan. The project you present should be built during the hackathon.']
    ].map(([question, answer], i) => <div className={`faq-item ${faq === i ? 'faq-open' : ''}`} key={question}><button onClick={() => setFaq(faq === i ? -1 : i)} aria-expanded={faq === i}><span><small>0{i + 1}</small>{question}</span><ChevronDown size={18} /></button><AnimatePresence initial={false}>{faq === i && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .22 }}>{answer}</motion.p>}</AnimatePresence></div>)}</div></section>
    <Footer />
  </>;
}

const emptyMember = () => ({ name: '', email: '', phone: '', department: '', year: '' });
function Register({ user, refreshUser }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ teamName: '', leaderName: '', email: '', phone: '', college: 'Anil Neerukonda Institute of Technology and Sciences (ANITS)', password: '', members: [] });
  const [event, setEvent] = useState(null);
  const [conductAccepted, setConductAccepted] = useState(false);
  const [savedRegistrationId, setSavedRegistrationId] = useState('');
  const [busy, setBusy] = useState(false);
  const [upiRegistrationId, setUpiRegistrationId] = useState('');
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();
  useEffect(() => { api('/event').then((r) => setEvent(r.event)).catch(() => {}); }, []);
  useEffect(() => { if (user) setForm((current) => ({ ...current, leaderName: user.name, email: user.email, phone: user.phone || current.phone })); }, [user]);
  const teamSize = form.members.length + 1;
  const teamFee = event?.teamPricing?.[teamSize] ?? TEAM_PRICING[teamSize] ?? 0;
  const registrationOpen = event?.registrationOpen === true;
  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const setMember = (index, field, value) => setForm((current) => ({ ...current, members: current.members.map((member, i) => i === index ? { ...member, [field]: value } : member) }));
  const addMember = () => form.members.length < 4 && setForm((current) => ({ ...current, members: [...current.members, emptyMember()] }));
  const removeMember = (index) => setForm((current) => ({ ...current, members: current.members.filter((_, i) => i !== index) }));
  const validateStep = () => {
    if (step === 0 && (!form.teamName.trim() || !form.leaderName.trim() || !/^\S+@\S+\.\S+$/.test(form.email) || form.phone.replace(/\D/g, '').length < 10 || !form.college.trim() || (!user && form.password.length < 8))) return 'Complete each field. Password must be at least 8 characters.';
    if (step === 1 && form.members.length < 1) return 'Hacknova teams must have at least 2 members, including the team leader.';
    if (step === 1 && form.members.some((m) => !m.name.trim() || !/^\S+@\S+\.\S+$/.test(m.email) || m.phone.replace(/\D/g, '').length < 10 || !m.department.trim() || !m.year)) return 'Please complete every field for each teammate.';
    return '';
  };
  const proceed = () => { const error = validateStep(); if (error) return setNotice(error); setNotice(''); setStep((s) => Math.min(s + 1, 2)); };
  const openUpiPayment = async () => {
    setBusy(true); setNotice('');
    try {
      if (!registrationOpen) throw new Error('Registration is currently closed. Please try again later.');
      if (!conductAccepted) throw new Error('Accept the code of conduct to continue.');
      let token = localStorage.getItem('vibecoding_token');
      if (!token) {
        const account = await api('/auth/register', { method: 'POST', body: JSON.stringify({ name: form.leaderName, email: form.email, phone: form.phone, password: form.password }) });
        saveSession(account.token, account.user); token = account.token;
      }
      let registrationId = savedRegistrationId;
      if (!registrationId) {
        const created = await api('/registrations', { method: 'POST', body: JSON.stringify({ teamName: form.teamName, college: form.college, leader: { name: form.leaderName, email: form.email, phone: form.phone }, members: form.members, conductAccepted: true }) });
        registrationId = created.registration._id;
        setSavedRegistrationId(registrationId);
        await refreshUser?.();
      }
      setUpiRegistrationId(registrationId);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  };
  return <main className="form-page"><div className="form-shell"><Link className="back-link" to="/"><ArrowLeft size={16} /> Back to Hacknova</Link><div className="form-heading"><div className="section-index">HACKNOVA 2K27 · REGISTRATION</div><h1>Build your<br /><span>team.</span></h1><p>Teams of 2–5 members. Registration and UPI payments are open.</p></div>{event?.registrationOpen === false && <div className="notice">Registration is currently closed. Please check back later.</div>}<div className="stepper">{['Team', 'People', 'Review'].map((label, i) => <div className={`stepper-item ${step === i ? 'active' : ''} ${step > i ? 'done' : ''}`} key={label}><span>{step > i ? <Check size={14} /> : `0${i + 1}`}</span><b>{label}</b></div>)}</div>
    {notice && <div className="notice notice-error" role="alert">{notice}</div>}
    <section className="form-panel">
      {step === 0 && <><div className="panel-heading"><div><span className="step-kicker">STEP 01 / 03</span><h2>First, the team.</h2></div><Users size={20} /></div><div className="input-grid"><label className="field field-wide">Team name<input value={form.teamName} onChange={(e) => setField('teamName', e.target.value)} placeholder="The name you'll be known by" autoComplete="organization-title" /></label><label className="field">Team leader name<input value={form.leaderName} onChange={(e) => setField('leaderName', e.target.value)} placeholder="Full name" autoComplete="name" /></label><label className="field">College / university<input value={form.college} onChange={(e) => setField('college', e.target.value)} autoComplete="organization" /></label><label className="field">Team leader email<input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} placeholder="you@college.edu" autoComplete="email" /></label><label className="field">Mobile number<input type="tel" value={form.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="+91 98765 43210" autoComplete="tel" /></label>{!user && <label className="field field-wide">Create a password <span className="field-hint">(at least 8 characters, for your participant dashboard)</span><input type="password" value={form.password} onChange={(e) => setField('password', e.target.value)} placeholder="Create a secure password" autoComplete="new-password" /></label>}</div></>}
      {step === 1 && <><div className="panel-heading"><div><span className="step-kicker">STEP 02 / 03</span><h2>Meet the makers.</h2></div><Users size={20} /></div><p className="form-helper">{form.members.length === 0 ? 'Add at least one teammate to make a team of 2–5.' : 'All team members must be registered and present at check-in.'} Your team can have up to 5 people, including the leader.</p>{form.members.map((member, i) => <div className="member-block" key={i}><div className="member-label"><span>TEAMMATE 0{i + 2}</span><button className="remove-button" type="button" onClick={() => removeMember(i)}>Remove <X size={13} /></button></div><div className="input-grid"><label className="field">Full name<input value={member.name} onChange={(e) => setMember(i, 'name', e.target.value)} placeholder="Full name" /></label><label className="field">Email address<input type="email" value={member.email} onChange={(e) => setMember(i, 'email', e.target.value)} placeholder="name@email.com" /></label><label className="field">Mobile number<input type="tel" value={member.phone} onChange={(e) => setMember(i, 'phone', e.target.value)} placeholder="+91 98765 43210" /></label><label className="field">Department<input value={member.department} onChange={(e) => setMember(i, 'department', e.target.value)} placeholder="e.g. Computer Science" /></label><label className="field">Year of study<select value={member.year} onChange={(e) => setMember(i, 'year', e.target.value)}><option value="">Select year</option>{['1st year', '2nd year', '3rd year', '4th year', 'Graduate'].map((year) => <option key={year}>{year}</option>)}</select></label></div></div>)}{form.members.length < 4 && <button className="add-member" type="button" onClick={addMember}><span>+</span> Add another teammate</button>}</>}
      {step === 2 && <><div className="panel-heading"><div><span className="step-kicker">STEP 03 / 03</span><h2>One last look.</h2></div><BadgeCheck size={20} /></div><div className="review-block"><div className="review-header"><strong>Team details</strong><button className="edit-link" type="button" onClick={() => setStep(0)}>Edit <ArrowUpRight size={13} /></button></div><div className="review-row"><span>Team name</span><b>{form.teamName}</b></div><div className="review-row"><span>Team leader</span><b>{form.leaderName}</b></div><div className="review-row"><span>Email & mobile</span><b>{form.email} · {form.phone}</b></div><div className="review-row"><span>College</span><b>{form.college}</b></div><div className="review-header review-header-members"><strong>Team members · {teamSize} people</strong><button className="edit-link" type="button" onClick={() => setStep(1)}>Edit <ArrowUpRight size={13} /></button></div><div className="member-chips"><span className="member-chip leader-chip">{form.leaderName || 'Team leader'} <small>LEAD</small></span>{form.members.map((m, i) => <span className="member-chip" key={i}>{m.name || `Teammate ${i + 1}`}</span>)}</div></div><div className="payment-summary"><div><span>Team registration · {teamSize} members</span><small>One-time team payment</small></div><strong>₹{teamFee.toLocaleString('en-IN')}</strong></div><div className="secure-note"><LockKeyhole size={15} /> Pay by UPI QR and submit your transaction reference. An organizer will verify the transfer before confirming your registration.</div><label className="hacknova-conduct-acceptance"><input type="checkbox" checked={conductAccepted} onChange={(e) => setConductAccepted(e.target.checked)} /><span>I confirm that our team has read and agrees to the Hacknova rules and code of conduct. We understand that violations may lead to a warning and disqualification.</span></label></>}
      <div className="form-actions">{step > 0 ? <button className="button button-quiet" type="button" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Back</button> : <span className="form-footnote"><ShieldCheck size={14} /> Secure registration</span>}{step < 2 ? <button className="button button-lime" type="button" onClick={proceed}>Continue <ArrowRight size={16} /></button> : <button className="button button-lime" type="button" onClick={openUpiPayment} disabled={busy || !registrationOpen || !conductAccepted}>{busy ? <span className="spinner" /> : <QrCode size={16} />}{!registrationOpen ? 'Registration closed' : busy ? 'Preparing UPI QR…' : `Pay ₹${teamFee.toLocaleString('en-IN')} with UPI`}</button>}</div>
    </section><div className="form-alternate">Already registered? <Link to="/login">Log in to your dashboard <ArrowRight size={14} /></Link></div>
    {upiRegistrationId && <UpiPayment registrationId={upiRegistrationId} registrationName={form.teamName} amount={teamFee} onPaid={() => { setUpiRegistrationId(''); refreshUser?.(); navigate('/dashboard', { state: { paid: true } }); }} onClose={() => setUpiRegistrationId('')} />}
    </div></main>;
}

function Login({ onLogin }) {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [notice, setNotice] = useState(''); const [busy, setBusy] = useState(false); const navigate = useNavigate();
  const submit = async (e) => { e.preventDefault(); setBusy(true); setNotice(''); try { const result = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); saveSession(result.token, result.user); onLogin(result.user); navigate(result.user.role === 'admin' ? '/admin' : result.user.role === 'jury' ? '/jury' : '/dashboard'); } catch (error) { setNotice(error.message); } finally { setBusy(false); } };
  return <main className="form-page login-page"><div className="login-aside"><Brand /><div><span className="section-index">ANITS · VISAKHAPATNAM</span><h1>Your next<br />big thing<br /><span>is waiting.</span></h1><p>Pick up where your team left off.</p></div><span className="aside-coordinate">17.7966° N · 83.3576° E</span></div><div className="login-main"><Link className="back-link" to="/"><ArrowLeft size={16} /> Back to Hacknova</Link><div className="login-form-wrap"><div className="section-index">PARTICIPANT PORTAL</div><h2>Welcome back.</h2><p>Log in to see your registration and ticket.</p>{notice && <div className="notice notice-error">{notice}</div>}<form onSubmit={submit}><label className="field">Email address<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@college.edu" /></label><label className="field">Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Your password" /></label><button className="button button-lime login-submit" disabled={busy}>{busy ? 'Signing in…' : 'Log in'} <ArrowRight size={16} /></button></form><div className="login-register">New to Hacknova? <Link to="/register">Register a team <ArrowUpRight size={14} /></Link></div></div><span className="login-copyright">HACKNOVA 2K27 · ANITS</span></div></main>;
}

function Dashboard({ user }) {
  const [data, setData] = useState(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(true); const [event, setEvent] = useState(null);
  useEffect(() => { Promise.all([api('/registrations/mine'), api('/event')]).then(([r, e]) => { setData(r); setEvent(e.event); }).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  const downloadTicket = async (registration) => {
    const { jsPDF } = await import('jspdf'); const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [170, 100] });
    pdf.setFillColor(11, 12, 24); pdf.rect(0, 0, 170, 100, 'F'); pdf.setTextColor(197, 247, 107); pdf.setFontSize(11); pdf.text('HACKNOVA 2K27  /  ANITS', 12, 15); pdf.setTextColor(255, 255, 255); pdf.setFontSize(27); pdf.text(registration.teamName, 12, 38); pdf.setFontSize(10); pdf.setTextColor(182, 183, 197); pdf.text(`TEAM LEAD  ${registration.leader.name}`, 12, 52); pdf.text(`COLLEGE  ${registration.college}`, 12, 61); pdf.text(`TICKET ID  ${registration.ticket?.ticketId || 'PENDING'}`, 12, 73); const eventDate = registration.ticket?.eventDate || event?.eventDate || '2027-01-05T10:00:00+05:30'; const dateLabel = new Date(eventDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); pdf.text(`${dateLabel} · ${registration.ticket?.venue || event?.venue || 'CSE Department, ANITS'}`, 12, 88); if (registration.ticket?.qrCode) pdf.addImage(registration.ticket.qrCode, 'PNG', 122, 24, 34, 34); pdf.save(`${registration.ticket?.ticketId || 'hacknova-ticket'}.pdf`);
  };
  return <main className="dashboard-page"><div className="dashboard-top"><div><div className="section-index">PARTICIPANT PORTAL / 2027</div><h1>Hey, {user?.name?.split(' ')[0] || 'maker'}<span>.</span></h1><p>Your Hacknova team home base.</p></div><div className="dashboard-mark"><Brand compact /></div></div>{error && <div className="notice notice-error">{error}</div>}{loading ? <div className="loading-state"><span className="spinner" /> Loading your dashboard…</div> : !data?.registrations?.length ? <div className="empty-state"><div className="empty-icon"><Ticket /></div><span className="section-index">NO TEAM YET</span><h2>Your seat is still open.</h2><p>Register your team to get started. It takes about five minutes.</p><Link className="button button-lime" to="/register">Register a team <ArrowRight size={16} /></Link></div> : <div className="dashboard-content">{data.registrations.map((registration) => <section className="team-dashboard" key={registration._id}><div className="team-topline"><div><span className="section-index">YOUR TEAM / {registration.registrationId}</span><h2>{registration.teamName}</h2><p>{registration.college}</p></div><span className={`status-pill status-${registration.paymentStatus}`}>{registration.paymentStatus === 'paid' ? <Check size={13} /> : <span className="status-dot" />}{registration.paymentStatus}</span></div><div className="dashboard-facts"><div><small>REGISTRATION ID</small><strong>{registration.registrationId}</strong></div><div><small>TEAM SIZE</small><strong>{registration.members.length + 1} makers</strong></div><div><small>PAYMENT</small><strong>{money(registration.amount)} · {registration.paymentStatus}</strong></div><div><small>STATUS</small><strong>{registration.status}</strong></div></div>{registration.paymentStatus === 'paid' && registration.ticket ? <div className="ticket-layout"><div className="ticket-card"><div className="ticket-header"><Brand compact /><span>OFFICIAL ENTRY PASS</span></div><div className="ticket-main"><div><span className="section-index">TEAM PASS · {registration.ticket.ticketId}</span><h3>{registration.teamName}</h3><p>Team lead · {registration.leader.name}</p><p>{registration.college}</p></div><img src={registration.ticket.qrCode} alt={`QR code for ${registration.teamName} ticket`} /></div><div className="ticket-footer"><span>5–6 JAN 2027 <i>·</i> CSE DEPARTMENT, ANITS</span><span><BadgeCheck size={15} /> PAYMENT VERIFIED</span></div></div><button className="button button-outline" onClick={() => downloadTicket(registration)}><Download size={16} /> Download PDF</button></div> : <div className="pending-payment"><div><LockKeyhole size={18} /><div><strong>Ticket unlocks after payment</strong><p>Payment is still {registration.paymentStatus}. Finish checkout to confirm your team and receive tickets.</p></div></div><RetryPayment registration={registration} onPaid={() => window.location.reload()} /></div>}<div className="team-roster"><div className="roster-title"><strong>Team roster</strong><span>{registration.members.length + 1} PEOPLE</span></div>{[{ ...registration.leader, role: 'TEAM LEAD' }, ...registration.members].map((person, i) => <div className="roster-row" key={`${person.email}-${i}`}><span className="roster-avatar">{person.name?.slice(0, 1)}</span><div><strong>{person.name}</strong><small>{person.email}</small></div><span className="roster-role">{person.role || person.year || 'TEAMMATE'}</span></div>)}</div></section>)}<aside className="dashboard-event"><div><span className="section-index">SAVE THE DATE</span><h3>We’ll see you<br />at ANITS.</h3><p>{new Date(event?.eventDate || EVENT_DATE).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}<br />{event?.venue || 'CSE Department, ANITS'}</p></div><CalendarDays /></aside></div>}</main>;
}

function RetryPayment({ registration, onPaid }) {
  const [upiOpen, setUpiOpen] = useState(false);
  return <><div className="retry-wrap"><button className="button button-lime" type="button" onClick={() => setUpiOpen(true)}><QrCode size={15} /> Pay ₹{registration.amount} with UPI</button></div>{upiOpen && <UpiPayment registrationId={registration._id} registrationName={registration.teamName} amount={registration.amount} onPaid={onPaid} onClose={() => setUpiOpen(false)} />}</>;
}

function Admin({ user }) {
  const [data, setData] = useState(null); const [registrations, setRegistrations] = useState([]); const [query, setQuery] = useState(''); const [filter, setFilter] = useState('all'); const [error, setError] = useState(''); const [tab, setTab] = useState('registrations'); const [event, setEvent] = useState({}); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(true);
  const load = async () => { setBusy(true); try { const [stats, regs, evt] = await Promise.all([api('/admin/analytics'), api('/admin/registrations'), api('/event')]); setData(stats); setRegistrations(regs.registrations); setEvent(evt.event); } catch (e) { setError(e.message); } finally { setBusy(false); } };
  useEffect(() => { load(); }, []);
  const filtered = registrations.filter((r) => (filter === 'all' || r.paymentStatus === filter) && `${r.teamName} ${r.leader.name} ${r.leader.email} ${r.registrationId}`.toLowerCase().includes(query.toLowerCase()));
  const checkIn = async (id) => { try { await api(`/admin/registrations/${id}/check-in`, { method: 'POST' }); load(); } catch (e) { setError(e.message); } };
  const exportCsv = () => { const columns = ['Registration ID', 'Team', 'Leader', 'Email', 'College', 'Members', 'Payment', 'Amount', 'Created']; const rows = filtered.map((r) => [r.registrationId, r.teamName, r.leader.name, r.leader.email, r.college, r.members.length + 1, r.paymentStatus, r.payment?.amount || 0, new Date(r.createdAt).toISOString()]); const csv = [columns, ...rows].map((row) => row.map((field) => `"${String(field ?? '').replaceAll('"', '""')}"`).join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'vibecoding-registrations.csv'; a.click(); URL.revokeObjectURL(a.href); };
  const saveEvent = async (e) => { e.preventDefault(); setMessage(''); try { await api('/admin/event', { method: 'PUT', body: JSON.stringify(event) }); setMessage('Event details saved.'); } catch (err) { setError(err.message); } };
  return <main className="admin-page"><aside className="admin-sidebar"><Brand /><div className="admin-side-label">WORKSPACE</div><button className={`admin-side-link ${tab === 'registrations' ? 'active' : ''}`} onClick={() => setTab('registrations')}><Users size={17} /> Registrations</button><button className={`admin-side-link ${tab === 'tickets' ? 'active' : ''}`} onClick={() => setTab('tickets')}><QrCode size={17} /> Ticket scanner</button><button className={`admin-side-link ${tab === 'event' ? 'active' : ''}`} onClick={() => setTab('event')}><CalendarDays size={17} /> Event settings</button><div className="admin-side-bottom"><span className="admin-avatar">{user?.name?.slice(0, 1) || 'A'}</span><div><strong>{user?.name || 'Organizer'}</strong><small>EVENT ADMIN</small></div></div></aside><section className="admin-main"><div className="admin-topbar"><div><span className="section-index">VIBECODING 2026 / ORGANIZER</span><h1>{tab === 'registrations' ? 'Registration overview' : tab === 'tickets' ? 'Entry control' : 'Event settings'}</h1></div><button className="button button-outline" onClick={load}>Refresh data <ArrowUpRight size={15} /></button></div>{error && <div className="notice notice-error">{error}</div>}{message && <div className="notice notice-success"><Check size={15} /> {message}</div>}
    {tab === 'registrations' && <>{data && <div className="analytics-grid">{[['TOTAL TEAMS', data.totalRegistrations, Users], ['PAID', data.successfulPayments, BadgeCheck], ['PAYMENT PENDING', data.pendingPayments, CircleHelp], ['REVENUE', `₹${Number(data.revenue || 0).toLocaleString('en-IN')}`, Trophy], ['CHECKED IN', data.checkedIn, ScanLine]].map(([label, value, Icon]) => <div className="analytics-card" key={label}><div><span>{label}</span><Icon size={16} /></div><strong>{value}</strong></div>)}</div>}<div className="admin-toolbar"><div className="search-box"><input aria-label="Search registrations" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search team, leader, email, ID…" /><span>⌕</span></div><select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by payment status"><option value="all">All payment statuses</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="failed">Failed</option></select><button className="button button-dark" onClick={exportCsv}><Download size={15} /> Export CSV</button></div><div className="registrations-table-wrap"><table className="registrations-table"><thead><tr><th>TEAM / REG ID</th><th>TEAM LEAD</th><th>TEAM</th><th>PAYMENT</th><th>CHECK-IN</th><th>ACTION</th></tr></thead><tbody>{filtered.map((r) => <tr key={r._id}><td><strong>{r.teamName}</strong><small>{r.registrationId}</small></td><td><strong>{r.leader.name}</strong><small>{r.leader.email}</small></td><td>{r.members.length + 1} people</td><td><span className={`status-pill status-${r.paymentStatus}`}>{r.paymentStatus}</span></td><td>{r.checkedInAt ? new Date(r.checkedInAt).toLocaleString() : '—'}</td><td>{r.paymentStatus === 'paid' && !r.checkedInAt && <button className="table-action" onClick={() => checkIn(r._id)}>Check in <ArrowUpRight size={13} /></button>}{r.checkedInAt && <span className="checked-label"><Check size={13} /> Checked in</span>}{r.paymentStatus !== 'paid' && '—'}</td></tr>)}</tbody></table>{!busy && filtered.length === 0 && <div className="table-empty">No registrations match that search.</div>}{busy && <div className="table-empty"><span className="spinner" /> Loading registration data…</div>}</div><div className="admin-table-footer">Showing {filtered.length} of {registrations.length} teams <span>Data refreshes when you select Refresh data.</span></div></>}
    {tab === 'tickets' && <div className="scanner-admin"><div className="scanner-info"><ScanLine size={25} /><div className="section-index">AT THE DOOR</div><h2>Keep the line moving.</h2><p>Scan a team’s QR ticket to verify payment and record their entry. Each registration can be checked in once.</p><Link to="/scanner" className="button button-lime">Open scanner <ArrowUpRight size={16} /></Link></div><div className="scanner-art"><QrCode size={120} strokeWidth={1} /><span>AUTHORIZED CHECK-IN</span></div></div>}
    {tab === 'event' && <form className="event-settings" onSubmit={saveEvent}><div className="settings-intro"><span className="section-index">PUBLIC EVENT DETAILS</span><h2>Keep the details current.</h2><p>Updates here are shown on the public event page and participant dashboard.</p></div><div className="input-grid"><label className="field">Event name<input value={event.name || ''} onChange={(e) => setEvent({ ...event, name: e.target.value })} /></label><label className="field">Venue<input value={event.venue || ''} onChange={(e) => setEvent({ ...event, venue: e.target.value })} /></label><label className="field">Event date<input type="datetime-local" value={event.eventDate ? new Date(event.eventDate).toISOString().slice(0, 16) : ''} onChange={(e) => setEvent({ ...event, eventDate: new Date(e.target.value).toISOString() })} /></label><label className="field">Team registration fee (INR)<input type="number" min="1" value={event.fee ?? 500} onChange={(e) => setEvent({ ...event, fee: Number(e.target.value) })} /></label><label className="field">Maximum teams<input type="number" min="1" value={event.maxTeams ?? 100} onChange={(e) => setEvent({ ...event, maxTeams: Number(e.target.value) })} /></label><label className="field field-toggle"><input type="checkbox" checked={event.registrationOpen ?? true} onChange={(e) => setEvent({ ...event, registrationOpen: e.target.checked })} /><span>Accept new registrations</span></label></div><button className="button button-lime">Save event details <Check size={15} /></button></form>}
    </section></main>;
}

function Scanner() {
  const [status, setStatus] = useState(''); const [result, setResult] = useState(null); const [scannerError, setScannerError] = useState(''); const [manual, setManual] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { let scanner; let alive = true; import('html5-qrcode').then(({ Html5Qrcode }) => { if (!alive) return; scanner = new Html5Qrcode('qr-reader'); scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 240, height: 240 } }, (text) => { scanner.pause(true); verify(text, scanner, setBusy, setResult, setStatus, setScannerError); }, () => {}).catch((error) => { if (alive) setScannerError(error?.message || 'Camera permission is unavailable.'); }); }); return () => { alive = false; if (scanner?.isScanning) scanner.stop().catch(() => {}); }; }, []);
  const verify = async (token, scanner, setBusy, setResult, setStatus, setError) => { setBusy(true); setError(''); setStatus(''); try { const response = await api('/tickets/verify', { method: 'POST', body: JSON.stringify({ token }) }); setResult(response); setStatus(response.status); } catch (error) { setResult({ status: 'invalid', message: error.message }); setStatus('invalid'); setError(error.message); } finally { setBusy(false); setTimeout(() => { try { scanner?.resume(); } catch {} }, 4500); } };
  const verifyManual = async (e) => { e.preventDefault(); await verify(manual, null, setBusy, setResult, setStatus, setScannerError); };
  return <main className="scanner-page"><header className="scanner-header"><Brand /><Link className="nav-login" to="/admin"><ArrowLeft size={15} /> Organizer</Link></header><div className="scanner-content"><div className="section-index">VIBECODING 2026 / DOOR CHECK-IN</div><h1>Scan in.<br /><span>Make it count.</span></h1><p>Point the camera at the QR code on a team ticket.</p><div className="scanner-frame"><div id="qr-reader" /><div className="scanner-corners"><i /><i /><i /><i /></div></div>{scannerError && <p className="scanner-error">{scannerError}</p>}{busy && <div className="scanner-status"><span className="spinner" /> Verifying ticket…</div>}{result && <div className={`scan-result scan-${status}`}><div>{status === 'valid' ? <Check /> : status === 'checked-in' ? <BadgeCheck /> : <X />}</div><section><strong>{status === 'valid' ? 'Verified — Entry Allowed' : status === 'checked-in' ? 'Already Checked In' : 'Invalid Ticket'}</strong><p>{result.registration?.teamName || result.message || 'No registration found for this ticket.'}</p>{result.registration?.leader && <small>{result.registration.leader.name} · {result.registration.registrationId}</small>}</section>{status === 'valid' && <button className="button button-lime" onClick={async () => { setBusy(true); try { await api('/tickets/check-in', { method: 'POST', body: JSON.stringify({ token: result.token }) }); setResult({ ...result, status: 'checked-in' }); setStatus('checked-in'); } catch (e) { setScannerError(e.message); } finally { setBusy(false); } }}>Confirm entry <Check size={15} /></button>}</div>}<form className="manual-ticket" onSubmit={verifyManual}><label htmlFor="ticket-token">Camera trouble? Enter ticket token</label><div><input id="ticket-token" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Paste secure ticket token" /><button className="button button-dark" disabled={busy || !manual}>Verify <ArrowRight size={15} /></button></div></form><p className="scanner-note"><ShieldCheck size={14} /> Only paid registrations can be checked in. Each ticket is single-use.</p></div></main>;
}

function Footer() {
  return <footer className="site-footer" id="contact"><div className="footer-top"><div><Brand /><p>Good ideas don't build themselves.<br />Come make something with us.</p></div><div className="footer-links"><div><span>EXPLORE</span><a href="/#about">About VibeCoding</a><a href="/#schedule">Schedule</a><a href="/#prizes">Prizes</a></div><div><span>FIND US</span><a href="mailto:vibecoding@anits.edu.in"><Mail size={14} /> Email the team</a><a href="https://www.instagram.com/" target="_blank" rel="noreferrer"><Instagram size={14} /> Instagram <ExternalLink size={12} /></a><a href="https://github.com/" target="_blank" rel="noreferrer"><Github size={14} /> GitHub <ExternalLink size={12} /></a></div><div><span>BUILT AT</span><p>Anil Neerukonda Institute of<br />Technology and Sciences</p><p>Sangivalasa, Visakhapatnam</p></div></div></div><div className="footer-bottom"><span>© 2026 VIBECODING · ANITS</span><span>MADE FOR THE MAKERS <span className="footer-star">✳</span></span><Link to="/admin/login">ORGANIZER ACCESS</Link></div></footer>;
}

function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const navigate = useNavigate();
  const submit = async (e) => { e.preventDefault(); setBusy(true); setError(''); try { const result = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); if (result.user.role !== 'admin') throw new Error('This account does not have organizer access.'); saveSession(result.token, result.user); onLogin(result.user); navigate('/admin'); } catch (e) { setError(e.message); } finally { setBusy(false); } };
  return <main className="form-page admin-login-page"><div className="login-form-wrap"><Brand /><div className="section-index">ORGANIZER ACCESS</div><h2>Backstage pass.</h2><p>Authorized Hacknova organisers only.</p>{error && <div className="notice notice-error">{error}</div>}<form onSubmit={submit}><label className="field">Admin email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label><label className="field">Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label><button className="button button-lime login-submit" disabled={busy}>{busy ? 'Signing in…' : 'Open dashboard'} <ArrowRight size={16} /></button></form><Link className="back-link" to="/jury/login">Jury portal access</Link><Link className="back-link" to="/">← Back to event</Link></div></main>;
}

function JuryLogin({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      if (result.user.role !== 'jury') throw new Error('This account does not have jury access.');
      saveSession(result.token, result.user);
      onLogin(result.user);
      navigate('/jury');
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  };
  return <main className="form-page admin-login-page"><div className="login-form-wrap"><Brand /><div className="section-index">JURY ACCESS</div><h2>Judge the build.</h2><p>Sign in to score teams in both Hacknova rounds.</p>{error && <div className="notice notice-error">{error}</div>}<form onSubmit={submit}><label className="field">Jury email<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" /></label><label className="field">Password<input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" /></label><button className="button button-lime login-submit" disabled={busy}>{busy ? 'Signing in…' : 'Open jury portal'} <ArrowRight size={16} /></button></form><Link className="back-link" to="/">← Back to event</Link></div></main>;
}

export default function App() {
  const [user, setUser] = useState(getSession);
  const [introComplete, setIntroComplete] = useState(false);
  const location = useLocation();
  const logout = () => { clearSession(); setUser(null); window.location.assign('/'); };
  const refreshUser = async () => { try { const response = await api('/auth/me'); setUser(response.user); } catch {} };
  const finishIntro = useCallback(() => setIntroComplete(true), []);
  useEffect(() => {
    if (location.pathname !== '/' || !location.hash || !introComplete) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [location.pathname, location.hash, introComplete]);
  const isIntroPlaying = location.pathname === '/' && !introComplete;
  if (isIntroPlaying) return <LoadingIntro onComplete={finishIntro} />;
  return <div className="app-layout xmas-app"><ChristmasDecor /><Header user={user} logout={logout} /><Suspense fallback={<main className="loading-state"><span className="spinner" /> Loading portal…</main>}><Routes><Route path="/" element={<HacknovaHome showCredit showNotice />} /><Route path="/register" element={<Register user={user} refreshUser={refreshUser} />} /><Route path="/login" element={<Login onLogin={setUser} />} /><Route path="/dashboard" element={user?.role === 'participant' ? <><AnnouncementsFeed /><ParticipantDashboard user={user} /></> : user?.role === 'admin' ? <AdminWorkspace user={user} /> : user?.role === 'jury' ? <JuryWorkspace user={user} /> : <Login onLogin={setUser} />} /><Route path="/admin/login" element={<AdminLogin onLogin={setUser} />} /><Route path="/admin" element={user?.role === 'admin' ? <AdminWorkspace user={user} /> : <AdminLogin onLogin={setUser} />} /><Route path="/jury/login" element={<JuryLogin onLogin={setUser} />} /><Route path="/jury" element={user?.role === 'jury' ? <JuryWorkspace user={user} /> : <JuryLogin onLogin={setUser} />} /><Route path="/scanner" element={user?.role === 'admin' ? <QrScanner /> : <AdminLogin onLogin={setUser} />} /><Route path="*" element={<HacknovaHome />} /></Routes></Suspense>{location.pathname !== '/' && <footer className="site-credit-band"><span>Website Designed by</span><a href="https://www.linkedin.com/in/phanikumarkodukulla" target="_blank" rel="noopener noreferrer">K.V.K. Phani Kumar</a></footer>}</div>;
}
