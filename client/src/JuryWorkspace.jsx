import { useEffect, useMemo, useState } from 'react';
import { Check, Code2, RefreshCw, Search, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from './api.js';
import './jury-workspace.css';

const roundDetails = {
  1: { title: 'Round 1', subtitle: 'Idea, prototype & pitch', date: '5 January · 5:00 PM onwards' },
  2: { title: 'Round 2', subtitle: 'Final submission & demo', date: '6 January · 10:00 AM onwards' },
};

function Brand() {
  return <Link className="brand" to="/" aria-label="Hacknova 2K27 home"><span className="brand-mark"><Code2 size={18} /></span><span>hack<span className="brand-light">nova</span><sup>27</sup></span></Link>;
}

export default function JuryWorkspace({ user }) {
  const [round, setRound] = useState(1);
  const [teams, setTeams] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setBusy(true);
    setError('');
    try {
      const response = await api('/jury/teams');
      setTeams(response.teams);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => { load(); }, []);

  const filteredTeams = useMemo(() => teams.filter((team) => (
    `${team.teamName} ${team.registrationId} ${team.college}`.toLowerCase().includes(query.toLowerCase())
  )), [teams, query]);
  const selectedTeam = teams.find((team) => team.id === selectedId);
  const roundData = selectedTeam?.rounds[round];

  useEffect(() => {
    if (!selectedTeam || !roundData) {
      setDraft({});
      return;
    }
    setDraft(Object.fromEntries(roundData.scores.map((person) => [
      person.participantEmail,
      person.score === null ? '' : String(person.score),
    ])));
  }, [selectedId, round, teams]);

  const changeRound = (nextRound) => {
    setRound(nextRound);
    setSelectedId('');
    setNotice('');
    setError('');
  };
  const submitScores = async (event) => {
    event.preventDefault();
    if (!selectedTeam) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const scores = roundData.scores.map((person) => ({
        participantEmail: person.participantEmail,
        score: Number(draft[person.participantEmail]),
      }));
      await api(`/jury/rounds/${round}/registrations/${selectedTeam.id}`, {
        method: 'PUT',
        body: JSON.stringify({ scores }),
      });
      setNotice(`Round ${round} marks saved for ${selectedTeam.teamName}.`);
      await load();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };
  const scoresComplete = roundData?.scores.every((person) => (
    draft[person.participantEmail] !== ''
    && Number.isFinite(Number(draft[person.participantEmail]))
    && Number(draft[person.participantEmail]) >= 0
    && Number(draft[person.participantEmail]) <= 100
  ));

  return <main className="jury-workspace">
    <aside className="jury-sidebar">
      <Brand />
      <div className="jury-label">HACKNOVA · JURY PANEL</div>
      <nav aria-label="Scoring rounds">
        {[1, 2].map((item) => <button key={item} className={`jury-nav-link ${round === item ? 'active' : ''}`} onClick={() => changeRound(item)}>
          <span>0{item}</span>{roundDetails[item].title}
        </button>)}
      </nav>
      <div className="jury-account"><span>{user?.name?.slice(0, 1) || 'J'}</span><div><strong>{user?.name || 'Jury member'}</strong><small>JURY ACCESS</small></div></div>
    </aside>
    <section className="jury-main">
      <header className="jury-heading">
        <div><div className="section-index">JURY WORKSPACE / {roundDetails[round].date}</div><h1>{roundDetails[round].title}<span>.</span></h1><p>{roundDetails[round].subtitle} · Score every team member from 0 to 100.</p></div>
        <button className="button button-outline" disabled={busy} onClick={load}><RefreshCw size={14} /> Refresh teams</button>
      </header>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success"><Check size={14} />{notice}</div>}
      <div className="jury-layout">
        <section className="jury-team-picker" aria-label="Search and select a team">
          <label className="jury-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search teams or registration ID" /></label>
          <div className="jury-team-list">
            {filteredTeams.map((team) => <button key={team.id} className={`jury-team-card ${selectedId === team.id ? 'selected' : ''}`} onClick={() => { setSelectedId(team.id); setNotice(''); }}>
              <span className="jury-team-card-top"><small>{team.registrationId}</small><span className={team.rounds[round].complete ? 'jury-mark-status complete' : 'jury-mark-status'}>{team.rounds[round].complete ? 'SCORED' : 'AWAITING'}</span></span>
              <strong>{team.teamName}</strong>
              <span className="jury-team-card-bottom">{team.teamSize} members <span>{team.rounds[round].average === null ? '— / 100' : `${team.rounds[round].average.toFixed(2)} / 100`}</span></span>
            </button>)}
            {!busy && filteredTeams.length === 0 && <p className="jury-empty">{query ? 'No teams match your search.' : 'No paid, confirmed teams are ready for judging.'}</p>}
            {busy && <p className="jury-empty">Loading teams…</p>}
          </div>
        </section>
        <section className="jury-score-panel">
          {selectedTeam && roundData ? <>
            <div className="jury-selected-heading"><div><div className="section-index">{selectedTeam.registrationId} / {selectedTeam.college}</div><h2>{selectedTeam.teamName}</h2><p>{selectedTeam.teamSize} participant scores · average forms team round score</p></div><Trophy size={22} /></div>
            <form onSubmit={submitScores}>
              <div className="jury-score-list">{roundData.scores.map((person, index) => <label className="jury-score-row" key={person.participantEmail}>
                <span className="jury-person-number">0{index + 1}</span>
                <span className="jury-person-details"><strong>{person.participantName}</strong><small>{person.role} · {person.participantEmail}</small></span>
                <span className="jury-score-input"><input type="number" min="0" max="100" step="0.01" required aria-label={`Score for ${person.participantName}`} value={draft[person.participantEmail] ?? ''} onChange={(event) => setDraft((current) => ({ ...current, [person.participantEmail]: event.target.value }))} /><small>/ 100</small></span>
              </label>)}</div>
              <div className="jury-score-footer"><span>{roundData.complete ? `Current team average: ${roundData.average.toFixed(2)} / 100` : 'Scores save only when every member is evaluated.'}</span><button className="button button-lime" disabled={saving || !scoresComplete}>{saving ? 'Saving marks…' : 'Save round marks'} <Check size={15} /></button></div>
            </form>
          </> : <div className="jury-score-placeholder"><Trophy size={32} /><span className="section-index">SELECT A TEAM</span><h2>Every builder counts.</h2><p>Search for a team, open its card, then score each participant for this round.</p></div>}
        </section>
      </div>
    </section>
  </main>;
}
