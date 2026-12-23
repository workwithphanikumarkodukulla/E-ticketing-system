import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLeaderboard } from '../src/jury-scoring.js';

function registration(id, teamName, emails = ['lead@example.com', 'member@example.com']) {
  return {
    id,
    registration_id: `HN27-${id}`,
    team_name: teamName,
    college: 'ANITS',
    leader: { name: 'Team Lead', email: emails[0] },
    members: emails.slice(1).map((email, index) => ({ name: `Member ${index + 1}`, email })),
  };
}

function scores(registrationId, round, values) {
  return values.map(([participantEmail, score]) => ({
    registration_id: registrationId,
    round,
    participant_email: participantEmail,
    participant_name: participantEmail,
    score,
    scorer_name: 'Jury',
    updated_at: '2026-12-23T00:00:00.000Z',
  }));
}

test('averages participant scores per round and weights each round equally', () => {
  const team = registration('team-a', 'Alpha');
  const result = buildLeaderboard([team], [
    ...scores('team-a', 1, [['lead@example.com', 80], ['member@example.com', 100]]),
    ...scores('team-a', 2, [['lead@example.com', 60], ['member@example.com', 80]]),
  ]);
  assert.equal(result.teams[0].rounds[1].average, 90);
  assert.equal(result.teams[0].rounds[2].average, 70);
  assert.equal(result.teams[0].overallAverage, 80);
  assert.equal(result.teams[0].award, '1st Place');
});

test('keeps teams with missing participant or round scores unranked', () => {
  const team = registration('team-a', 'Alpha');
  const result = buildLeaderboard([team], scores('team-a', 1, [['lead@example.com', 85]]));
  assert.equal(result.rankedTeams.length, 0);
  assert.equal(result.teams[0].rounds[1].average, null);
  assert.equal(result.teams[0].award, null);
});

test('assigns two consolation awards after the top three', () => {
  const teams = Array.from({ length: 6 }, (_, index) => registration(`team-${index}`, `Team ${index}`));
  const allScores = teams.flatMap((team, index) => [
    ...scores(team.id, 1, [['lead@example.com', 100 - index], ['member@example.com', 100 - index]]),
    ...scores(team.id, 2, [['lead@example.com', 100 - index], ['member@example.com', 100 - index]]),
  ]);
  const result = buildLeaderboard(teams, allScores);
  assert.deepEqual(result.rankedTeams.slice(0, 5).map((team) => team.award), [
    '1st Place', '2nd Place', '3rd Place', 'Consolation Prize 1', 'Consolation Prize 2',
  ]);
  assert.equal(result.rankedTeams[5].award, null);
});

test('breaks equal-score ties deterministically by team name', () => {
  const teams = [registration('team-b', 'Bravo'), registration('team-a', 'Alpha')];
  const allScores = teams.flatMap((team) => [
    ...scores(team.id, 1, [['lead@example.com', 90], ['member@example.com', 90]]),
    ...scores(team.id, 2, [['lead@example.com', 90], ['member@example.com', 90]]),
  ]);
  const result = buildLeaderboard(teams, allScores);
  assert.deepEqual(result.rankedTeams.map((team) => team.teamName), ['Alpha', 'Bravo']);
});
