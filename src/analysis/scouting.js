import assert from "node:assert/strict";
import { mean } from "./lineups.js";
import { cents } from "./format.js";

// All scores are in hundredths. Combine repeated slots (e.g. both WRs)
// before comparing units. A vacant starting spot contributes zero.
export function scout({ league, history }, { teams, rounds, players }) {
  const slots = league.roster_positions.filter(
    (s) => !["BN", "IR", "TAXI"].includes(s),
  );
  const profiles = teams.map(({ id, name }) => {
    const totals = Object.fromEntries(slots.map((slot) => [slot, 0]));
    const weeks = rounds.map(({ week, lines }, i) => {
      const row = history[i].find((r) => r.roster_id === id);
      assert.equal(
        row.starters.length,
        slots.length,
        "Missing historical slots",
      );
      row.starters.forEach((player, j) => {
        if (player && player !== "0")
          totals[slots[j]] += cents(row.starters_points[j]);
      });
      const { score, opponent } = lines[id];
      const against = lines[opponent].score;
      return {
        week,
        score,
        opponent,
        against,
        result: score > against ? "W" : score < against ? "L" : "T",
      };
    });
    const last = rounds.at(-1).lines[id];
    const average = last.pf / weeks.length;
    const deviation = Math.sqrt(
      weeks.reduce((sum, w) => sum + (w.score - average) ** 2, 0) /
        weeks.length,
    );
    const recent = weeks.slice(-3);
    return {
      id,
      name,
      ...last,
      weeks,
      average: Math.round(average),
      deviation: Math.round(deviation),
      recent: mean(recent.map((w) => w.score)),
      form: recent.map((w) => w.result).join(""),
      totals,
      stars: players.filter((p) => p.team === id).slice(0, 3),
      peak: weeks.reduce((a, b) => (a.score >= b.score ? a : b)),
      low: weeks.reduce((a, b) => (a.score <= b.score ? a : b)),
    };
  });
  for (const t of profiles) {
    t.units = Object.entries(t.totals)
      .map(([slot, sum]) => {
        const field = profiles.map((p) => p.totals[slot]);
        const average = sum / rounds.length;
        const leagueAvg =
          field.reduce((a, b) => a + b, 0) / (rounds.length * field.length);
        return {
          slot,
          average: Math.round(average),
          leagueAvg: Math.round(leagueAvg),
          edge: Math.round(average - leagueAvg),
          rank: 1 + field.filter((n) => n > sum).length,
        };
      })
      .sort((a, b) => b.edge - a.edge);
  }
  return Object.fromEntries(profiles.map((t) => [t.id, t]));
}

export function series(a, b) {
  const meetings = a.weeks.filter((row) => row.opponent === b.id);
  const results = a.weeks.map((w, i) => Math.sign(w.score - b.weeks[i].score));
  return {
    meetings,
    wins: meetings.filter((w) => w.result === "W").length,
    losses: meetings.filter((w) => w.result === "L").length,
    ties: meetings.filter((w) => w.result === "T").length,
    ahead: results.filter((x) => x > 0).length,
    behind: results.filter((x) => x < 0).length,
    even: results.filter((x) => x === 0).length,
  };
}
