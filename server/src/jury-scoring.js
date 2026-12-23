const rounds = [1, 2];

function average(scores) {
  return Math.round((scores.reduce((total, score) => total + score, 0) / scores.length) * 100) / 100;
}

function compareRankedTeams(left, right) {
  return right.overallAverage - left.overallAverage
    || right.rounds[2].average - left.rounds[2].average
    || right.rounds[1].average - left.rounds[1].average
    || left.teamName.localeCompare(right.teamName)
    || left.registrationId.localeCompare(right.registrationId);
}

export function buildLeaderboard(registrations, scoreRows) {
  const scoresByRegistration = new Map();
  for (const row of scoreRows) {
    if (!scoresByRegistration.has(row.registration_id)) scoresByRegistration.set(row.registration_id, []);
    scoresByRegistration.get(row.registration_id).push({
      round: Number(row.round),
      participantEmail: row.participant_email,
      participantName: row.participant_name,
      score: Number(row.score),
      scorerName: row.scorer_name,
      updatedAt: row.updated_at,
    });
  }

  const teams = registrations.map((registration) => {
    const participants = [
      { ...registration.leader, role: 'TEAM LEAD' },
      ...registration.members.map((member) => ({ ...member, role: 'TEAM MEMBER' })),
    ];
    const scores = scoresByRegistration.get(registration.id) || [];
    const roundsResult = Object.fromEntries(rounds.map((round) => {
      const roundScores = scores.filter((score) => score.round === round);
      const scoreByEmail = new Map(roundScores.map((score) => [score.participantEmail, score]));
      const participantScores = participants.map((participant) => ({
        participantName: participant.name,
        participantEmail: participant.email,
        role: participant.role,
        score: scoreByEmail.get(participant.email)?.score ?? null,
        scorerName: scoreByEmail.get(participant.email)?.scorerName ?? null,
        updatedAt: scoreByEmail.get(participant.email)?.updatedAt ?? null,
      }));
      const complete = participantScores.every((participant) => participant.score !== null);
      return [round, {
        complete,
        average: complete ? average(participantScores.map((participant) => participant.score)) : null,
        scores: participantScores,
      }];
    }));
    const complete = rounds.every((round) => roundsResult[round].complete);
    return {
      id: registration.id,
      registrationId: registration.registration_id,
      teamName: registration.team_name,
      college: registration.college,
      teamSize: participants.length,
      rounds: roundsResult,
      overallAverage: complete ? average(rounds.map((round) => roundsResult[round].average)) : null,
      rank: null,
      award: null,
    };
  });

  const ranked = teams.filter((team) => team.overallAverage !== null).sort(compareRankedTeams);
  const awards = ['1st Place', '2nd Place', '3rd Place', 'Consolation Prize 1', 'Consolation Prize 2'];
  ranked.forEach((team, index) => {
    team.rank = index + 1;
    team.award = awards[index] || null;
  });
  teams.sort((left, right) => {
    if (left.rank && right.rank) return left.rank - right.rank;
    if (left.rank) return -1;
    if (right.rank) return 1;
    return left.teamName.localeCompare(right.teamName);
  });

  return { teams, rankedTeams: ranked };
}
