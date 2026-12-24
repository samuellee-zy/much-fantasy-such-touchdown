import { ordinal, points, record } from "../../analysis/format.js";
import { esc } from "../html.js";
import { mascot, sprites } from "./mascots.js";

function destination(f, team) {
  const next = f.upcoming.find((g) => g.ids.includes(team.id));
  if (next) {
    const opponent = next.ids.find((id) => id !== team.id);
    return `<a class="destination" href="./playoffs.html#vs-${next.key}"><span class="next-week">Wk ${f.week + 1} · </span>${next.label} →<small>vs ${esc(f.teams[opponent].name)}</small></a>`;
  }
  const final = f.draw.find((g) => g.p && g.scores && g.ids.includes(team.id));
  if (!final) return "";
  const place =
    (final.cup === "title" ? 0 : f.cutoff) +
    final.p +
    Number(final.l === team.id);
  return `<a class="destination" href="./playoffs.html#vs-${final.key}">${ordinal(place)} place<small>Final result →</small></a>`;
}

export function leaderboard(f) {
  const teams = f.standings.toSorted(
    (a, b) =>
      (a.weekRank ?? f.standings.length + 1) -
      (b.weekRank ?? f.standings.length + 1),
  );
  const rows = teams.map((t) => {
    const other = f.teams[t.opponent];
    const game = f.games.find((g) => g.ids.includes(t.id));
    const team = `<span class="board-team">${mascot(t.id)}<span>${esc(t.name)}<small>${ordinal(t.rank)} regular season · ${record(t)}</small></span></span>`;
    if (!game) {
      const bye = f.upcoming.some((g) => g.ids.includes(t.id));
      return `<li><a class="board-result" href="./playoffs.html#team-${t.id}"><span class="board-rank">–</span>${team}<b>${bye ? "Bye" : "Idle"}</b></a>${destination(f, t)}</li>`;
    }
    const margin = game.margin ? "by " + points(game.margin) : "on tiebreak";
    const star = t.top
      ? `<span class="sr-only">Top starter </span>${esc(t.top.name)}<small>${esc(t.top.slot)} · ${points(t.top.score)}</small>`
      : "—";
    return `<li data-outcome="${t.result}"><a class="board-result" href="./playoffs.html#vs-${game.key}">
      <span class="board-rank">${t.weekRank}</span>${team}<b class="board-points">${points(t.score)}</b>
      <span class="board-margin">${t.result === "win" ? "Won" : "Lost"} ${margin}<small>vs ${esc(other.name)}</small></span>
      <span class="board-star">${star}</span></a>${destination(f, t)}</li>`;
  });
  return `${sprites()}<section class="season-panel" id="leaderboard"><div class="panel-heading">
    <h2>Week ${f.week} leaderboard</h2>
    <p>Ranked by points scored this week. Replay a result or <a href="./playoffs.html">open the challenge board</a>.</p></div>
    <div class="board-head" aria-hidden="true"><span>#</span><span>Team</span><span>Points</span><span>Result</span><span>Top starter</span><span>${f.final ? "Finish" : "Week " + (f.week + 1)}</span></div>
    <ul class="week-board">${rows.join("")}</ul></section>`;
}
