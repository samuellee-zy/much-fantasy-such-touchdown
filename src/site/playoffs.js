import { esc } from "./html.js";
import { page } from "./clubhouse.js";
import { dateLabel } from "./components/club-nav.js";
import { mascot, sprites } from "./components/mascots.js";
import { ordinal, points, record } from "../analysis/format.js";
import { scout, series } from "../analysis/scouting.js";

const cupName = (cup) => (cup === "title" ? "Championship" : "Toilet Bowl");
const badge = (g) => (g.cup === "title" ? "C" : "T") + g.m;
const gameName = (g) => "Week " + g.week + " · " + g.label;
const delta = (n) => (n > 0 ? "+" : "") + points(n);
const trophy = `<svg class="cup" viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges"><path fill="#192b2a" d="M4 1h16v2h4v7h-2v2h-2v1h-3v2h-2v4h4v4H5v-4h4v-4H7v-2H4v-1H2v-2H0V3h4z"/><path fill="#ed9427" d="M6 3h12v8h-2v2h-2v2h-1v5h4v1H7v-1h4v-5h-1v-2H8v-2H6zM2 5h2v4h2v2H4V9H2zm20 0h-2v4h-2v2h2V9h2z"/><path fill="#ffcd37" d="M6 3h10v7h-2v3h-4v-1H8v-2H6z"/><path fill="#fff4bd" d="M6 3h12v1H6zm2 2h2v4H8z"/></svg>`;

const margin = (g) => Math.abs(g.scores[0] - g.scores[1]);
const resultLabel = (g) =>
  margin(g) ? points(margin(g)) + " pts" : "Tiebreak";

function side(g, i, profiles) {
  const t = profiles[g.ids[i]];
  const from = g.sources[i];
  const link =
    from &&
    `<a class="origin" href="#${g.cup}-${from.m}">${from.outcome === "w" ? "Winner" : "Loser"} of ${badge({ ...g, m: from.m })}</a>`;
  if (!t) return `<div class="open-side">${link}</div>`;
  const bye = g.r > 1 && !from;
  const team = `<a class="contender" href="#team-${t.id}">${mascot(t.id)}<span>${esc(t.name)}${bye ? "<small>First-round bye</small>" : ""}</span>${g.scores ? "" : "<b>" + record(t) + "</b>"}</a>`;
  if (!g.scores) return team;
  const won = g.w === t.id;
  const outcome = won ? "Won" : "Lost";
  return `<div class="scored" data-outcome="${won ? "win" : "loss"}">${team}<a class="box-score" href="#vs-${g.key}" aria-label="${esc(t.name)} · ${points(g.scores[i])} · ${outcome} · Replay">${points(g.scores[i])}<small>${outcome}</small></a></div>`;
}

function card(g, profiles) {
  const ready = g.ids.every((id) => id != null);
  const teams = g.ids.map((id) => profiles[id]?.name);
  const action = ready
    ? `<a class="fight" href="#vs-${g.key}" aria-label="${g.w ? "Replay final score" : "Face-off"} · ${esc(teams.join(" vs "))}"><span>${badge(g)}</span><strong>${g.w ? "Replay · " + resultLabel(g) : "Face-off"} <span aria-hidden="true">→</span></strong></a>`
    : `<div class="waiting"><span>${badge(g)}</span> ${g.label}</div>`;
  return `<article class="tie${ready ? " ready" : ""}" id="${g.key}" tabindex="-1" data-next="${g.to[g.cup === "title" ? "w" : "l"] ? g.cup + "-" + g.to[g.cup === "title" ? "w" : "l"] : ""}">${side(g, 0, profiles)}${action}${side(g, 1, profiles)}</article>`;
}

function tree(cup, games, profiles, week) {
  const title = cup === "title";
  const rounds = Map.groupBy(
    games.filter((g) => g.primary),
    (g) => g.r,
  );
  const places = games.filter((g) => !g.primary);
  const final = games.find((g) => g.primary && g.p);
  const heading = final.w
    ? title
      ? `${esc(profiles[final.w].name)} wins the championship.`
      : `${esc(profiles[final.l].name)} finishes last.`
    : title
      ? "Winners advance."
      : "Lose twice and you finish last. Opening winners play for seventh.";
  return `<section class="draw" data-cup="${cup}" aria-label="${cupName(cup)} bracket">
  <p class="draw-note">${heading} <span>${games.some((g) => g.scores) ? "Replay a result or pick a team to scout." : "Pick a team to scout or open a face-off."}</span></p>
  <div class="tree" style="--rounds:${rounds.size}">${[...rounds.values()]
    .map((round) => {
      const first = round[0];
      return `<section class="round${first.week === week + 1 ? " current" : ""}"><h2>${first.label}<small>Week ${first.week}</small></h2><div class="pairings">${round.map((g) => `<div class="branch">${card(g, profiles)}</div>`).join("")}</div></section>`;
    })
    .join("")}</div>
  <div class="placements">${places.map((g) => `<section><h3>${g.label}<small>Week ${g.week}</small></h3>${card(g, profiles)}</section>`).join("")}</div></section>`;
}

function roast(t, profiles) {
  const loss = t.weeks
    .filter((w) => w.result === "L")
    .sort((a, b) => b.against - b.score - (a.against - a.score))[0];
  switch (t.name) {
    case "Cooked by Flowers":
      return `Scored ${points(t.peak.score)} in Week ${t.peak.week} and finished ${record(t)}. Nobody told them the points don’t roll over.`;
    case "CashCab2":
      if (loss)
        return `Lost to ${profiles[loss.opponent].name} by ${points(loss.against - loss.score)} points. The meter was running. The cab was parked.`;
      break;
    case "I love land":
      return `Averaged ${points(t.units.find((u) => u.slot === "FLEX").average)} at FLEX. Plenty of land, still waiting for planning permission to build a lineup.`;
    case "prateekrai":
      return `The kicker averaged ${points(t.units.find((u) => u.slot === "K").average)} points. The two running backs combined for ${points(t.units.find((u) => u.slot === "RB").average)}. At least somebody used their feet.`;
  }
  return `A season high of ${points(t.peak.score)} and a low of ${points(t.low.score)}. Apparently the lineup has a holiday allowance.`;
}

function danger(t) {
  const best = t.units[0],
    star = t.stars[0];
  const edge =
    best.edge > 0
      ? `That’s ${points(best.edge)} above the league average.`
      : `The league averaged ${points(best.leagueAvg)} there.`;
  const leader = star
    ? ` ${star.name} supplied ${points(star.points)} points in ${star.starts} starts.`
    : "";
  const top = t.units.filter((u) => u.rank === 1);
  const strongest = `The ${best.slot} unit ranked ${ordinal(best.rank)} at ${points(best.average)} points a week. ${edge}`;
  if (top.length > 1)
    return `Led the league at ${top.map((u) => u.slot).join(", ")}. The biggest edge came at ${best.slot}, worth ${points(best.edge)} points a week over the league average.${leader}`;
  return strongest + leader;
}

function profile(t, profiles, cup) {
  const row = (a, b, c) =>
    `<tr><th scope="row">${esc(a)}</th><td>${b}</td><td>${c}</td></tr>`;
  const opponents = Object.values(profiles)
    .filter((other) => other.id !== t.id)
    .sort((a, b) => a.rank - b.rank);
  return `<article class="scout" id="team-${t.id}" data-cup="${cup}">
  <div class="scout-head">${mascot(t.id)}<div><h2>${esc(t.name)}</h2><p>${ordinal(t.rank)} in the regular season · ${record(t)} · ${points(t.average)} per week</p></div></div>
  <p>${esc(danger(t))}</p>
${cup === "toilet" ? `<blockquote>${esc(roast(t, profiles))}</blockquote>` : ""}
  <p>Last three <strong>${t.form} · ${points(t.recent)} average</strong>. Weekly standard deviation <strong>${points(t.deviation)}</strong>. Scores ranged from ${points(t.low.score)} to ${points(t.peak.score)}.</p>
  <div class="scout-tables"><table><caption>Lineup strengths &amp; weaknesses</caption><thead><tr><th>Slot · rank</th><th>Avg</th><th>vs league</th></tr></thead><tbody>${t.units.map((u) => row(u.slot + " · " + ordinal(u.rank), points(u.average), delta(u.edge))).join("")}</tbody></table>
  <table><caption>Most valuable starters</caption><thead><tr><th>Player</th><th>Starts</th><th>Points</th></tr></thead><tbody>${t.stars.map((p) => row(p.name, p.starts, points(p.points))).join("")}</tbody></table></div>
  <h3>Against the field</h3><p>Each line shows weeks ahead, behind and tied across the full regular season. Expand for actual meetings, with ${esc(t.name)}’s score first.</p>
  ${opponents
    .map((other) => {
      const { ahead, behind, even, meetings } = series(t, other);
      return `<details><summary>${esc(other.name)} <b>${ahead}–${behind}${even ? "–" + even : ""}</b></summary>${meetings.map((w) => `<p>Week ${w.week} · ${w.result} · ${points(w.score)}–${points(w.against)}</p>`).join("") || "No meetings"}</details>`;
    })
    .join("")}
  <a class="post-link" href="./post.html#manager-${t.id}">Manager profile in the Post →</a></article>`;
}

function routes(g, draw, profiles) {
  return ["w", "l"]
    .map((outcome) => {
      const to = draw.find(
        (other) => other.cup === g.cup && other.m === g.to[outcome],
      );
      if (!to) return "";
      const opponent = to.ids.find((id) => id != null && !g.ids.includes(id));
      const dest = to.label.toLowerCase();
      const subject = g[outcome]
        ? esc(profiles[g[outcome]].name)
        : outcome === "w"
          ? "Winner"
          : "Loser";
      return `<a href="#${to.key}">${subject} → ${dest}${opponent ? " vs " + esc(profiles[opponent].name) : ""}</a>`;
    })
    .join("");
}

function matchupStory(a, b, defender) {
  const { wins, losses, meetings, ahead, behind } = series(a, b);
  const last = meetings.at(-1);
  const champ = [a, b].find((t) => t.id === defender);
  const subject = champ || (ahead >= behind ? a : b);
  const other = subject === a ? b : a;
  const count = subject === a ? ahead : behind;
  if (
    meetings.length > 1 &&
    (wins === meetings.length || losses === meetings.length)
  ) {
    const winner = wins ? a : b;
    return `${winner.name} swept the season series ${meetings.length}–0, including a ${points(Math.max(last.score, last.against))}–${points(Math.min(last.score, last.against))} win in Week ${last.week}.`;
  }
  const split =
    meetings.length && wins === losses && wins > 0
      ? " They split their regular-season meetings."
      : "";
  return `${champ ? "Defending champion " : ""}${subject.name} finished ${record(subject)} and outscored ${other.name} in ${count} of ${a.weeks.length} weeks.${split}`;
}

// These overlays sit above the same hand-drawn helmet on either side.
const crown = `<svg class="victory-crown" viewBox="0 0 30 18" shape-rendering="crispEdges" aria-hidden="true">
  <path fill="#121623" d="M0 0h5v3h3v2h3V3h2V0h4v3h2v2h3V3h3V0h5v7h-2v6h-2v5H4v-5H2V7H0z"/>
  <path fill="#ffbe24" d="M2 2h2v3h3v2h5V5h2V2h2v3h2v2h5V5h3V2h2v4h-2v5h-2v5H6v-5H4V6H2z"/>
  <path fill="#fff6b4" d="M4 6h2v5H4zm2 7h18v1H6zm8-11h2v4h-2z"/>
  <path fill="#bf4129" d="M13 8h4v3h-4zM6 8h2v2H6zm16 0h2v2h-2z"/>
</svg>`;
const star = `<svg viewBox="0 0 12 12" aria-hidden="true" shape-rendering="crispEdges"><path fill="#182134" d="M4 0h4v3h4v5H9v4H3V8H0V3h4z"/><path fill="#ffdd53" d="M5 1h2v3h4v2H8v2H7v3H5V8H4V6H1V4h4z"/><path fill="#fffbe5" d="M4 4h3v2H4z"/></svg>`;

function podium(t, g) {
  const won = t.id === g.w;
  const score = points(g.scores[g.ids.indexOf(t.id)]);
  const art = won
    ? crown + `<span class="sparks">${star.repeat(4)}</span>`
    : `<span class="dazed">${star.repeat(3)}</span>`;
  return `<a class="fighter" href="#team-${t.id}" data-outcome="${won ? "win" : "loss"}">
    <span class="pose" aria-hidden="true">${mascot(t.id)}${art}</span>
    <strong><span class="final-points"><b>${won ? "Winner" : "Defeated"}</b> ${score}</span>${esc(t.name)}<small>Scout team →</small></strong></a>`;
}

function recap(g, f) {
  const winner = f.teams[g.w],
    loser = f.teams[g.l];
  const outcome = margin(g)
    ? "won by " + points(margin(g))
    : "won on the tiebreak";
  const last =
    g.cup === "toilet" && g.p && g.primary
      ? " " + loser.name + " finished last."
      : "";
  const verdict = `<p class="verdict">${esc(winner.name)} ${outcome}.${esc(last)}</p>`;
  if (g.week !== f.week) return verdict;
  const edge = winner.lineup.edges[0],
    leader = winner.top;
  const notes = [];
  if (leader)
    notes.push(
      `${leader.name} led ${winner.name} with ${points(leader.score)}.`,
    );
  if (edge?.delta > 0)
    notes.push(
      `The biggest edge came at ${edge.slot}, ${points(edge.own)} to ${points(edge.opponent)}.`,
    );
  const swap = loser.bench;
  if (swap && !loser.lineup.adjusted && swap.gain > margin(g))
    notes.push(
      `Starting ${swap.name} over ${swap.starter} would have given ${loser.name} a ${points(swap.gain - margin(g))}-point win.`,
    );
  return verdict + `<p class="turning-point">${esc(notes.join(" "))}</p>`;
}

function stakes(g, f) {
  if (!f.playoff || g.week !== f.week + 1) return "";
  const previous = g.ids.map((id) => {
    const team = f.teams[id];
    if (team.score == null) return `${team.name} had a bye.`;
    const outcome = team.result === "win" ? "beat" : "lost to";
    const opponent = f.teams[team.opponent];
    return `${team.name} ${outcome} ${opponent.name} ${points(team.score)}–${points(opponent.score)}.`;
  });
  const prize =
    g.cup === "toilet" && g.primary
      ? "The loser finishes last."
      : g.p
        ? g.p === 1
          ? "The winner takes the title."
          : `The winner takes ${g.label.toLowerCase()}.`
        : "The winner plays for the title.";
  return `<p class="verdict">${prize}</p><p class="turning-point">Week ${f.week} · ${esc(previous.join(" "))}</p>`;
}

function showdown(g, profiles, f, defender) {
  const [a, b] = g.ids.map((id) => profiles[id]);
  const { wins, losses, ties, ahead, behind, even, meetings } = series(a, b);
  const side = (t) =>
    g.scores
      ? podium(t, g)
      : `<a class="fighter" href="#team-${t.id}">${mascot(t.id)}<strong>${esc(t.name)}<small>Scout team →</small></strong></a>`;
  const metric = (label, x, y) =>
    `<tr><td>${esc(x)}</td><th scope="row">${label}</th><td>${esc(y)}</td></tr>`;
  const snapshot = (t) =>
    `<p><b>${esc(t.name)}</b> · ${esc(danger(t))}${g.cup === "toilet" ? " " + esc(roast(t, profiles)) : ""}</p>`;
  return `<article id="vs-${g.key}" data-cup="${g.cup}" class="showdown">
    <h2>${cupName(g.cup)} · ${gameName(g)}</h2>
    <div class="arena${g.scores ? " settled" : ""}"><div class="stadium"></div>${side(a)}${side(b)}${g.scores ? '<span class="final-stamp">Final</span>' : `<div class="burst" aria-label="versus"><svg viewBox="0 0 80 52" aria-hidden="true"><path fill="#182134" d="M0 1h36v8l7-8h37l-4 17h-4l3 6-6 21-8 7H26l1-7-5 7H5z"/><path fill="#ec602c" d="M6 10h9l1 23 11-23h11L19 47h-9zm36 0h31l-2 9H49l-1 5h16l5 5-4 13-6 5H32l2-9h21l1-6H40l-4-5z"/><path fill="#ffdf58" d="M5 5h10l1 23L27 5h11L19 42h-9zm38 0h31l-3 9H50l-2 5h16l5 5-4 13-6 5H32l2-9h21l1-6H40l-4-5z"/><path fill="#fffce5" d="M5 5h10v3H5zm22 0h11v3H27zm16 0h31v3H43z"/></svg></div>`}</div>
    <div class="fight-data">${g.scores ? recap(g, f) : stakes(g, f)}
    <div class="routes">${routes(g, f.draw, profiles)}</div>
    <table><caption>Regular season · ${a.weeks.length} weeks</caption><thead class="sr-only"><tr><th scope="col">${esc(a.name)}</th><th scope="col">Measure</th><th scope="col">${esc(b.name)}</th></tr></thead><tbody>
    ${metric("Record", record(a), record(b))}
    ${metric("Points per week", points(a.average), points(b.average))}
    ${metric("Last three · avg", a.form + " · " + points(a.recent), b.form + " · " + points(b.recent))}
    ${metric("Weekly std. dev.", points(a.deviation), points(b.deviation))}
    ${metric("Best vs league", a.units[0].slot + " " + delta(a.units[0].edge), b.units[0].slot + " " + delta(b.units[0].edge))}
    ${metric("Weakest vs league", a.units.at(-1).slot + " " + delta(a.units.at(-1).edge), b.units.at(-1).slot + " " + delta(b.units.at(-1).edge))}
    ${metric("Head-to-head wins" + (ties ? " · " + ties + " tied" : ""), wins, losses)}
    ${metric("Weeks ahead" + (even ? " · " + even + " tied" : ""), ahead, behind)}
    ${meetings.map((w) => metric("Week " + w.week, points(w.score), points(w.against))).join("")}
    </tbody></table>
    <p class="method">Weeks ahead counts every week one side outscored the other, regardless of opponent. Lower standard deviation means steadier scoring.</p>
    <p class="story">${esc(matchupStory(a, b, defender))}</p><div class="fight-copy">${snapshot(a)}${snapshot(b)}</div>
    </div></article>`;
}

export function renderPlayoffs(f, snapshot, data, season) {
  const render = (body) =>
    page(
      f,
      "playoffs",
      "Playoffs",
      "The championship draw, Toilet Bowl, scores and team scouting reports.",
      body,
    );
  if (!f.draw.length)
    return render(
      `<h1>Playoffs</h1><p>The draw will appear after the regular season. <a href="./season.html#race">View standings</a></p>`,
    );
  const profiles = scout(snapshot, season);
  const reigning = data.champions.find(
    (c) => Number(c.season) === Number(f.season) - 1,
  );
  const defender = f.standings.find(
    (t) => t.manager === reigning?.winner.manager,
  )?.id;
  const cups = [...Map.groupBy(f.draw, (g) => g.cup)];
  const entrants = new Map(
    f.draw.flatMap((g) => g.ids.map((id) => [id, g.cup])),
  );
  return render(`${sprites()}<div class="playoff-heading"><h1>${trophy}Challenge board</h1><div><span>${esc(f.season)} playoffs</span><br><span>Checked ${dateLabel(data.checkedAt, true)}</span></div></div>
    <nav class="draw-nav" aria-label="Playoff brackets">${cups.map(([cup]) => `<a href="#${cup}" id="${cup}">${cupName(cup)}</a>`).join("")}${f.playoff ? '<a class="board-link" href="./season.html#leaderboard">Leaderboard →</a>' : ""}</nav>
    ${cups.map(([cup, games]) => tree(cup, games, profiles, f.week)).join("")}
    <div class="freshness"><span>Records and scouting cover Weeks ${season.rounds[0].week}–${season.rounds.at(-1).week}. Repeated slots are combined.</span><a href="./guide.html#qualification">Who qualifies?</a><a href="./season.html#race">Regular-season table →</a></div>
    <div id="reports">${f.draw
      .filter((g) => g.ids.every((id) => id != null))
      .map((g) => showdown(g, profiles, f, defender))
      .join("")}${Object.values(profiles)
      .map((t) => profile(t, profiles, entrants.get(t.id)))
      .join("")}</div>
    <dialog id="arcade" aria-label="Playoff scouting"><div class="arcade-bar"><button data-back>← Bracket</button><button data-replay>Replay</button><button data-share>Copy link</button><span role="status" class="sr-only"></span><input aria-label="Share link" hidden readonly></div><div id="stage"></div></dialog>`);
}
