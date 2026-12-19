export const TEAM_PRICING = Object.freeze({
  2: 700,
  3: 999,
  4: 1300,
  5: 1500,
});

export function getTeamPrice(teamSize) {
  const price = TEAM_PRICING[teamSize];
  if (!price) throw new RangeError('Hacknova teams must have between 2 and 5 members.');
  return price;
}
