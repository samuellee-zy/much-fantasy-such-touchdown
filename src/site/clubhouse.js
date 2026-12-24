import { mascot, sprites } from "./components/mascots.js";
import { existsSync } from "node:fs";
import { esc } from "./html.js";
import { ordinal, points, record } from "../analysis/format.js";
import { avatar } from "./components/identity.js";
import { clubHeader, dateLabel } from "./components/club-nav.js";

const teamLink = (team) =>
  `<a href="./post.html#manager-${team.id}">${esc(team.name)}</a>`;
const api = (id) =>
  "https://api.sleeper.app/v1/league/" + encodeURIComponent(id);

export function page(f, tab, title, description, content) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · ${esc(f.name)}</title><meta property="og:title" content="${esc(title)} · ${esc(f.name)}"><meta name="description" content="${esc(description)}"><meta property="og:description" content="${esc(description)}"><meta name="theme-color" content="#163e32"><link rel="stylesheet" href="./assets/paper.css"><link rel="stylesheet" href="./assets/club.css">${tab === "playoffs" ? '<link rel="stylesheet" href="./assets/playoffs.css"><script type="module" src="./assets/js/playoffs.js"></script>' : ""}${tab === "home" ? '<script src="./assets/js/legacy-links.js"></script>' : ""}</head><body>${clubHeader(f, tab)}<main class="club-main wrap" id="main">${content}</main><footer><div class="wrap"><b>${esc(f.name)}</b><a href="https://sleeper.com/leagues/${encodeURIComponent(f.leagueId)}">League on Sleeper ↗</a></div></footer></body></html>\n`;
}

function table(headings, body, caption) {
  return `<table class="club-table"><caption class="sr-only">${esc(caption)}</caption><thead><tr>${headings.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table>`;
}

function cutoff(f) {
  const teams = f.standings.slice(Math.max(0, f.cutoff - 3), f.cutoff + 2);
  return `<aside class="cutoff"><h2>Playoff cutoff</h2><p>Standings through Week ${f.week}</p>${table(["Rank", "Team", "W–L", "PF"], teams.map((t) => `<tr${t.rank === f.cutoff ? ' class="cut-line"' : ""}><td>${t.rank}</td><th scope="row">${teamLink(t)}</th><td>${record(t)}</td><td>${points(t.pf)}</td></tr>`).join(""), "Standings around the final playoff place")}<p>Only teams in the pot qualify. PF = points for.</p><div class="cut-links"><a href="./season.html#race">Full standings →</a><a href="./guide.html#tiebreaks">Tiebreak rule →</a></div></aside>`;
}

function raceLead(f, league) {
  const inside = f.standings[f.cutoff - 1],
    outside = f.standings[f.cutoff];
  const bubble =
    inside &&
    outside &&
    f.upcoming.find(
      (g) => g.ids.includes(inside.id) && g.ids.includes(outside.id),
    );
  const game =
    bubble ||
    f.upcoming.find((g) => g.ids.includes(inside?.id)) ||
    f.upcoming[0];
  if (!game) return "<h1>Waiting for the next slate</h1>";
  const pair = bubble ? [inside, outside] : game.ids.map((id) => f.teams[id]);
  const finalWeek = f.week + 2 === league.settings.playoff_week_start;
  const headline = bubble
    ? "The race for the last spot."
    : "The matchup to watch.";
  let stakes = `${esc(pair[0].name)} meets ${esc(pair[1].name)} in Week ${f.week + 1}. Only teams in the pot qualify for the championship.`;
  if (bubble) {
    const tied = record(inside) === record(outside);
    const setting = finalWeek ? "the regular-season finale" : "this week";
    stakes = tied
      ? `${esc(inside.name)} and ${esc(outside.name)} enter ${setting} at ${record(inside)}. ${esc(inside.name)} holds the ${ordinal(f.cutoff)} and final playoff spot by ${points(inside.pf - outside.pf)} points for.`
      : `${esc(inside.name)} holds the last of ${f.cutoff} playoff spots. ${esc(outside.name)} is first in line below the cut.`;
  }
  return `<section class="race-lead"><div class="race-copy"><h1>${bubble && finalWeek ? "One spot on the line." : headline}</h1><p>${stakes}</p></div><div class="match-poster"><img src="./assets/rivalry.webp" width="1200" height="800" alt="" fetchpriority="high"><div class="poster-teams">${pair.map((t) => `<div>${avatar(t)}<div><a href="./post.html#manager-${t.id}">${esc(t.name)}</a><small>${ordinal(t.rank)} place · ${record(t)}</small></div></div>`).join('<span class="vs">vs</span>')}</div></div></section>`;
}

function playoffLead(f, data) {
  const entry = data.champions.find((c) => c.leagueId === f.leagueId);
  const bracket = f.playoff
    ? `<div class="board-links"><a class="full-draw" href="./playoffs.html">Challenge board →</a><a class="full-draw" href="./season.html#leaderboard">Leaderboard →</a></div>`
    : '<a class="full-draw" href="./playoffs.html">The playoff bracket →</a>';
  const games = f.upcoming.filter((g) => g.key);
  if (entry)
    return `<section class="postseason-lead"><h1>${esc(entry.winner.name)} takes the title.</h1><p>${esc(entry.winner.name)} defeated ${esc(entry.runnerUp.name)}, ${points(entry.winnerScore)}–${points(entry.runnerUpScore)}.</p><div class="entry-links"><a href="./champions.html#season-${entry.season}">See the championship lineup →</a>${bracket}</div></section>`;
  if (!games.length) return `<section><h1>Playoffs</h1>${bracket}</section>`;
  const current = games[0];
  const byes = f.draw
    .filter((g) => g.cup === "title" && g.r === 2 && g.primary)
    .flatMap((g) => g.ids.filter((id, i) => id && !g.sources[i]));
  const names = byes.map((id) => esc(f.teams[id].name)).join(" and ");
  const semis = games.filter(
    (g) => g.cup === "title" && g.label === "Semifinals",
  );
  const rematches =
    semis.length === 2 &&
    names &&
    semis.every((g) => {
      const bye = g.ids.findIndex((id) => byes.includes(id));
      return (
        bye !== -1 &&
        g.lastMeeting &&
        g.lastMeeting[bye] < g.lastMeeting[1 - bye]
      );
    });
  const challengers = semis.flatMap((g) =>
    g.ids.filter((id) => !byes.includes(id)),
  );
  const detail =
    current.label === "Quarterfinals" && names
      ? `${names} have first-round byes.`
      : current.label === "Semifinals"
        ? rematches
          ? `${challengers.map((id) => esc(f.teams[id].name)).join(" and ")} each beat their semifinal opponent the last time they met. Can the top two turn it around?`
          : "Two wins from the title. The Toilet Bowl settles last place this week."
        : "One game decides the title.";
  const list = (cup, label) => {
    const ties = games.filter((g) => g.cup === cup && g.primary);
    if (!ties.length) return "";
    return `<h2>${label}</h2>${ties.map((g) => `<a class="bill" href="./playoffs.html#vs-${g.key}">${g.ids.map((id) => `<span>${mascot(id)}${esc(f.teams[id].name)}</span>`).join("<em>vs</em>")}</a>`).join("")}`;
  };
  const other = games.filter((g) => !g.primary);
  return `<div class="lead-grid"><section class="postseason-lead"><h1>${current.label}.</h1><p>${detail}</p><img class="draw-print" src="./assets/rivalry.webp" width="1200" height="800" alt="">${bracket}</section><section class="fight-bill">${list("title", current.label === "Championship" ? "Title game" : "Championship")}${list("toilet", f.playoff ? "Toilet Bowl · Last place" : "Toilet Bowl")}${other.map((g) => `<a class="minor-game" href="./playoffs.html#vs-${g.key}">${g.label} · ${g.ids.map((id) => esc(f.teams[id].name)).join(" vs ")}</a>`).join("")}</section></div>`;
}

function slate(f) {
  return `<section class="slate"><div class="club-heading"><h2>Week ${f.week + 1} schedule</h2></div>${
    f.upcoming.length
      ? `<ul>${[...f.upcoming]
          .sort((a, b) => a.id - b.id)
          .map(
            (g) =>
              `<li>${g.ids
                .map((id) => {
                  const t = f.teams[id];
                  return `<div>${avatar(t)}<div>${teamLink(t)}<small>${record(t)}</small></div></div>`;
                })
                .join('<span class="vs">vs</span>')}</li>`,
          )
          .join("")}</ul>`
      : "<p>Pairings will appear when Sleeper assigns them.</p>"
  }</section>`;
}

function moves(data, teams) {
  const items = data.moves.map(
    (move) =>
      `<li><div class="move-date">${dateLabel(move.date.slice(0, 10))}</div><div><strong>${esc(move.kind)}${move.bid != null ? " · $" + esc(move.bid) : ""}</strong>${move.lines.map(([id, details]) => `<p>${teamLink(teams[id])} · ${details.map(esc).join(" · ")}</p>`).join("")}</div></li>`,
  );
  return `<section class="moves"><div class="club-heading"><h2>Recent Moves</h2></div>${items.length ? `<ul>${items.slice(0, 4).join("")}</ul>${items.length > 4 ? `<details><summary>More recent moves (${items.length - 4})</summary><ul>${items.slice(4).join("")}</ul></details>` : ""}` : "<p>No completed moves in the latest transaction weeks.</p>"}</section>`;
}

function playoffRecap(f, issue) {
  const results = f.draw.filter((g) => g.week === f.week && g.scores);
  const cards = results.map((g) => {
    const team = (id) =>
      `<span data-outcome="${id === g.w ? "win" : "loss"}">${mascot(id)}<span class="sr-only">${id === g.w ? "Winner" : "Defeated"} </span>${esc(f.teams[id].name)}<b>${points(f.teams[id].score)}</b></span>`;
    return `<a class="result-link" href="./playoffs.html#vs-${g.key}">${team(g.w)}${team(g.l)}<small>Replay →</small></a>`;
  });
  return `<section><div class="club-heading"><h2>Week ${results.length ? f.week + " results" : issue.week + " in the Post"}</h2></div>
  ${cards.join("")}<div class="entry-links"><a href="./post.html#recap">Week ${issue.week} match reports →</a><a href="./season.html#race">Regular-season standings →</a><a href="./playoffs.html#toilet">Toilet Bowl bracket →</a></div></section>`;
}

export function renderClubhouse(f, issue, snapshot, data) {
  const playoff = f.nextPlayoff || f.playoff;
  const directory = `<details class="team-directory"><summary>Find my team</summary><ul>${f.standings.map((t) => `<li><a id="manager-${t.id}" href="./post.html#manager-${t.id}">${esc(t.name)} · @${esc(t.manager)}</a> <a id="wrapped-${t.id}" href="./post.html#wrapped-${t.id}">Wrapped</a></li>`).join("")}</ul></details>`;
  return page(
    f,
    "home",
    "Clubhouse",
    playoff
      ? "The league playoff bracket and championship results."
      : "The playoff cutoff, upcoming slate and latest roster moves.",
    `<div class="club-dateline"><span>${esc(f.season)} season · ${f.final ? "Season finale" : "Week " + (f.week + 1)}</span>${directory}</div>${playoff ? sprites() + playoffLead(f, data) : `<div class="lead-grid">${raceLead(f, snapshot.league)}${cutoff(f)}</div>`}<div class="freshness"><span>Data checked ${dateLabel(data.checkedAt, true)}</span><a href="./post.html">The Touchdown Post · Week ${issue.week} · Edition published ${dateLabel(issue.publishedAt)}</a></div><div class="club-columns">${playoff ? playoffRecap(f, issue) : !f.final ? slate(f) : ""}${moves(data, f.teams)}</div>`,
  );
}

const label = (team) =>
  team.name === team.manager
    ? esc(team.name)
    : `${esc(team.name)} (${esc(team.manager)})`;
function playerTable(players, caption) {
  return table(
    ["Slot", "Player", "Points"],
    players
      .map(
        (p) =>
          `<tr data-title-player="${esc(p.id)}"><td>${esc(p.slot)}</td><th scope="row">${esc(p.name)}</th><td>${p.score == null ? "—" : points(p.score)}</td></tr>`,
      )
      .join(""),
    caption,
  );
}

export function renderChampions(f, data) {
  const entries = data.champions.map((c) => {
    const link = api(c.leagueId);
    const photos = c.starters
      .map((p) => {
        const id = encodeURIComponent(p.id);
        const defense = p.slot === "DEF";
        const local = `assets/champions/${encodeURIComponent(c.season)}/${id}.${defense ? "png" : "jpg"}`;
        const cdn = defense
          ? "images/team_logos/nfl/" + id.toLowerCase() + ".png"
          : "content/nfl/players/thumb/" + id + ".jpg";
        const src = existsSync(new URL("../../docs/" + local, import.meta.url))
          ? "./" + local
          : "https://sleepercdn.com/" + cdn;
        return `<span><img alt="" src="${esc(src)}"><b>${esc(defense ? p.id : p.slot)}</b></span>`;
      })
      .join("");
    return `<article class="champ-entry" id="season-${esc(c.season)}"><div class="champ-frame"><div class="frame-inside"><p class="club-kicker">${esc(c.season)} · League champions</p><h2>${esc(c.winner.name)}</h2><div class="team-photo" aria-hidden="true">${photos}</div><p>${label(c.winner)} defeated ${label(c.runnerUp)}, <strong>${points(c.winnerScore)}–${points(c.runnerUpScore)}</strong></p></div></div><div class="champ-lineup"><h3>Title-game starters</h3><p>Week ${c.week} · Championship lineup</p>${playerTable(c.starters, "Title-game starters")}<details><summary>Bench (${c.bench.length})</summary>${playerTable(c.bench, "Title-game bench")}</details><div class="entry-links"><a href="#season-${esc(c.season)}">Permalink to ${esc(c.season)}</a><a href="${link}/winners_bracket">Sleeper bracket ↗</a><a href="${link}/matchups/${c.week}">Box score ↗</a></div></div></article>`;
  });
  return page(
    f,
    "champions",
    "Champions",
    "The title game and winning lineup from every completed season.",
    `<div class="club-page-title"><h1>Champions</h1><p>League champions since the inaugural 2025 season.</p></div>${entries.join("") || "<p>The first championship is still to come.</p>"}`,
  );
}

export function renderGuide(f, league) {
  const s = league.settings,
    score = league.scoring_settings;
  const slots = [...new Set(league.roster_positions)]
    .map(
      (slot) =>
        `<span><b>${league.roster_positions.filter((p) => p === slot).length}</b> ${esc(slot === "BN" ? "bench" : slot)}</span>`,
    )
    .join("");
  const waiver =
    s.waiver_type === 2
      ? `FAAB · $${s.waiver_budget} budget with a $${s.waiver_bid_min} minimum bid. Equal bids use rolling waiver priority.`
      : s.waiver_type === 1
        ? "Reverse standings waiver priority."
        : "Rolling waiver priority.";
  const day = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ][s.waiver_day_of_week];
  const rule = (title, body, id) =>
    `<section${id ? ` id="${id}"` : ""}><h2>${title}</h2><div>${body}</div></section>`;
  return page(
    f,
    "guide",
    "League Guide",
    "League lineup, scoring, waiver, trade and playoff rules.",
    `<div class="club-page-title"><h1>League Guide</h1><p>Rules for the ${esc(f.season)} season</p></div><div class="guide-rules">${rule("Lineup slots", `<div class="slots">${slots}</div><p>FLEX accepts a running back, wide receiver or tight end.</p>`)}${rule("Scoring", `<p>${score.rec === 1 ? "Full PPR" : esc(score.rec) + " PPR"} · ${score.rec} point per reception. A passing touchdown earns ${score.pass_td} points. Rushing and receiving touchdowns earn ${score.rush_td} and ${score.rec_td} points respectively.</p>`)}${rule("Waivers", `<p>${waiver} Weekly claims clear on ${day}. Dropped players are subject to a ${s.waiver_clear_days}-day waiver period.</p>`)}${rule("Trade deadline", `<p>${s.trade_deadline ? "Week " + s.trade_deadline + " is the final week for trades." : "The league has no trade deadline."}</p>`)}${rule("Playoff qualification", `<p>Only teams participating in the pot qualify for the championship playoffs. The commissioner sets the ${s.playoff_teams}-team draw on Sleeper after Week ${s.playoff_week_start - 1}. The regular-season standings keep every team in its earned place.</p><p>Play begins in Week ${s.playoff_week_start}. Championship winners advance toward the title. In the Toilet Bowl the losers advance, and the final loser finishes last.</p><a href="./playoffs.html">See both brackets →</a>`, "qualification")}${rule("Tiebreaks", '<p>Rank teams by regular-season record, then total points for, then higher points against. If all three are tied, Sleeper uses a coin flip unless the commissioner sets custom seeds. A tied playoff game goes to the higher seed.</p><a href="https://support.sleeper.com/en/articles/4238872-can-i-set-tiebreakers">Sleeper’s tiebreak rules ↗</a>', "tiebreaks")}${rule("Commissioner notes", '<p><time datetime="2026-12-08">8 Dec 2026</time> · The commissioner confirmed 2025 as the inaugural season.</p>')}<p><a href="${api(f.leagueId)}">League settings on Sleeper ↗</a></p></div>`,
  );
}
