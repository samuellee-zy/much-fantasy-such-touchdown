import test from "node:test";
import assert from "node:assert/strict";
import { buildFacts } from "../src/analysis/facts.js";
import { buildSeason } from "../src/analysis/season.js";
import { scout, series } from "../src/analysis/scouting.js";
import { publicFiles } from "../src/public-files.js";
import { managerStories } from "../src/site/components/wrapped.js";

const ids = Array.from({ length: 10 }, (_, i) => i + 1);
function row(id, score) {
  // This schedule deliberately never agrees with the edited draw.
  const players = ["q" + id, "a" + id, "b" + id];
  return {
    roster_id: id,
    matchup_id: Math.ceil(id / 2),
    points: score,
    players,
    starters: players,
    starters_points: [score - id * 3, id, 2 * id],
    players_points: {},
  };
}
function sample() {
  return {
    league: {
      league_id: "900",
      season: "2026",
      name: "Test & League",
      total_rosters: 10,
      roster_positions: ["QB", "WR", "WR"],
      scoring_settings: { rec: 1, pass_td: 4, rush_td: 6, rec_td: 6 },
      settings: {
        start_week: 1,
        playoff_week_start: 15,
        playoff_teams: 6,
        playoff_round_type: 0,
        last_scored_leg: 14,
      },
    },
    week: 14,
    users: ids.map((id) => ({
      user_id: String(id),
      display_name: "Team " + id,
    })),
    rosters: ids.map((id) => ({
      owner_id: String(id),
      roster_id: id,
      settings: {
        wins: id % 2 ? 0 : 14,
        losses: id % 2 ? 14 : 0,
        fpts: (100 + id) * 14,
      },
    })),
    directory: {},
    history: Array.from({ length: 14 }, () =>
      ids.map((id) => row(id, 100 + id)),
    ),
    next: ids.map((id) => row(id, 9999)),
    bracket: [
      { r: 1, m: 1, t1: 2, t2: 5, t2_original: 9 },
      { r: 1, m: 2, t1: 3, t2: 1, t1_original: 5 },
      { r: 2, m: 3, t1: 4, t2_from: { w: 1 } },
      { r: 2, m: 4, t1: 6, t2_from: { w: 2 } },
      { r: 2, m: 5, p: 5, t1_from: { l: 1 }, t2_from: { l: 2 } },
      { r: 3, m: 6, p: 1, t1_from: { w: 3 }, t2_from: { w: 4 } },
      { r: 3, m: 7, p: 3, t1_from: { l: 3 }, t2_from: { l: 4 } },
    ],
    losersBracket: [
      { r: 1, m: 1, t1: 7, t2: 9, t2_original: 3 },
      { r: 1, m: 2, t1: 10, t2: 8 },
      { r: 2, m: 3, p: 1, t1_from: { w: 1 }, t2_from: { w: 2 } },
      { r: 2, m: 4, p: 3, t1_from: { l: 1 }, t2_from: { l: 2 } },
    ],
  };
}

function advance(s) {
  const next = buildFacts(s).draw.filter((g) => g.week === s.week + 1);
  s.league.settings.last_scored_leg = ++s.week;
  s.history.push(ids.map((id) => row(id, 150 + id)));
  for (const {
    cup,
    m,
    ids: [t1, t2],
  } of next) {
    const games = cup === "title" ? s.bracket : s.losersBracket;
    Object.assign(
      games.find((g) => g.m === m),
      { t1, t2, w: Math.max(t1, t2), l: Math.min(t1, t2) },
    );
  }
  return s;
}

async function pages(s, previous = null) {
  return publicFiles(
    s,
    buildFacts(s),
    { week: 14, publishedAt: "2026-12-15" },
    previous,
    {},
    async () => [],
  );
}

test("edited seed slots replace the Week 15 schedule everywhere and byes are not matchups", async () => {
  const s = sample(),
    f = buildFacts(s);
  assert.deepEqual(Object.fromEntries(f.upcoming.map((g) => [g.key, g.ids])), {
    "title-1": [2, 5],
    "title-2": [3, 1],
    "toilet-1": [7, 9],
    "toilet-2": [10, 8],
  });
  assert.equal(f.standings[0].id, 10);
  assert.equal(
    f.upcoming.find((g) => g.key === "title-1").lastMeeting,
    undefined,
  );
  assert.match(
    managerStories(f, f.teams[2], { managers: {} }, true).at(-1).title,
    /Team 5/,
  );
  const files = await pages(s),
    html = files["docs/playoffs.html"];
  assert.equal((html.match(/First-round bye/g) || []).length, 2);
  assert.equal((html.match(/class="scout"/g) || []).length, 10);
  assert.equal((html.match(/class="showdown"/g) || []).length, 4);
  assert.doesNotMatch(html, /9999|NaN|undefined|id="vs-title-3"/);
  assert.match(files["docs/index.html"], /playoffs.html#vs-toilet-1/);
  assert.match(files["docs/guide.html"], /participating in the pot/);
  assert.ok(!("docs/post.html" in files));
});

test("results and previews follow different brackets even when game IDs and weekly schedules collide", () => {
  const s = advance(sample()),
    f = buildFacts(s);
  assert.equal(f.games.length, 4);
  assert.equal(f.teams[2].opponent, 5);
  assert.equal(f.teams[7].opponent, 9);
  assert.equal(f.teams[4].score, null);
  assert.equal(f.teams[6].lineup, undefined);
  assert.deepEqual(Object.fromEntries(f.upcoming.map((g) => [g.key, g.ids])), {
    "title-3": [4, 5],
    "title-4": [6, 3],
    "title-5": [2, 1],
    "toilet-3": [9, 10],
    "toilet-4": [7, 8],
  });
  assert.equal(f.draw.find((g) => g.key === "toilet-4").label, "Last place");
  assert.equal(f.draw.find((g) => g.key === "toilet-3").label, "7th place");
  assert.equal(s.history[14][3].matchup_id, 2);
  assert.equal(f.champion, undefined);
});

test("regular-season scouting combines duplicate slots, credits actual starts, handles ties and excludes playoffs", () => {
  const s = advance(sample());
  s.history[0][0].custom_points = 102;
  s.history[1][0].custom_points = 104;
  const season = buildSeason(s, buildFacts(s)),
    p = scout(s, season);
  assert.equal(p[10].weeks.length, 14);
  assert.equal(p[10].units.find((u) => u.slot === "WR").average, 3000);
  assert.equal(p[10].units[0].rank, 1);
  assert.equal(p[10].deviation, 0);
  assert.equal(p[10].stars[0].points, 8000 * 14);
  assert.equal(p[10].form, "WWW");
  assert.equal(p[1].recent, 10100);
  assert.equal(p[1].average, 10129);
  assert.equal(p[1].wins, 1);
  const { wins, losses, ties, ahead, behind, even } = series(p[1], p[2]);
  assert.deepEqual(
    [wins, losses, ties, ahead, behind, even],
    [1, 12, 1, 1, 12, 1],
  );
});

test("Toilet Bowl last place is settled before the title, and a Bowl p=1 never crowns a champion", async () => {
  const s = advance(advance(sample())),
    f = buildFacts(s);
  assert.equal(f.championId, undefined);
  assert.deepEqual(
    f.upcoming.map((g) => g.ids),
    [
      [5, 6],
      [4, 3],
    ],
  );
  const files = await pages(s);
  assert.match(files["docs/playoffs.html"], /Team 7 finishes last/);
  assert.deepEqual(JSON.parse(files["clubhouse.json"]).champions, []);
  assert.match(files["docs/index.html"], /playoffs.html#vs-title-6/);
});

test("championship, third place, archive and champion lineup follow the official Week 17 result and corrections", async () => {
  const s = advance(advance(advance(sample())));
  const f = buildFacts(s);
  assert.equal(f.championId, 6);
  assert.deepEqual(f.upcoming, []);
  assert.equal(f.games.length, 2);
  assert.equal(f.teams[10].score, null);
  const files = await pages(s);
  assert.match(files["docs/playoffs.html"], /Team 6 wins the championship/);
  assert.match(files["docs/playoffs.html"], /id="vs-title-7"/);
  const archive = JSON.parse(files["clubhouse.json"]);
  assert.equal(archive.champions[0].winnerScore, 15600);
  s.history[16][4].custom_points = 165.75;
  assert.throws(() => buildFacts(s), /scores and bracket disagree/);
  Object.assign(s.bracket[5], { w: 5, l: 6 });
  const corrected = await pages(s, archive);
  const [entry] = JSON.parse(corrected["clubhouse.json"]).champions;
  assert.deepEqual(
    [entry.week, entry.winner.id, entry.winnerScore, entry.starters[0].id],
    [17, 5, 16575, "q5"],
  );
  for (const page of ["index", "playoffs", "champions"])
    assert.match(corrected["docs/" + page + ".html"], /165\.75/);
});

test("a corrected zero moves the other team forward and a tie uses Sleeper’s winner", () => {
  const s = advance(sample());
  s.history[14][4].custom_points = 0;
  Object.assign(s.bracket[0], { w: 2, l: 5 });
  const f = buildFacts(s);
  assert.deepEqual(f.draw[0].scores, [15200, 0]);
  assert.deepEqual(f.draw[2].ids, [4, 2]);
  assert.deepEqual(f.draw[4].ids, [5, 1]);
  s.history[14][4].custom_points = 152;
  assert.deepEqual(buildFacts(s).draw[2].ids, [4, 2]);
});

test("incomplete feeds and stale advancement fail closed instead of substituting the weekly schedule", () => {
  for (const change of [
    (s) => (s.losersBracket = []),
    (s) => (s.bracket[2].t1 = 7),
    (s) => (s.bracket[2].t2 = 2),
    (s) => (s.bracket[0].w = null),
    (s) => (s.losersBracket[2].t1_from = { w: 99 }),
    (s) => s.history[14].shift(),
    (s) => (s.league.settings.playoff_round_type = 1),
  ]) {
    const s = advance(sample());
    change(s);
    assert.throws(() => buildFacts(s));
  }
});

test("Sleeper Toilet Bowl advances low scores to p=1 while winners play for seventh", async () => {
  const s = advance(sample());
  s.league.settings.playoff_type = 0;
  s.losersBracket = [
    { r: 1, m: 1, t1: 7, t2: 9, w: 7, l: 9, t2_original: 3 },
    { r: 1, m: 2, t1: 10, t2: 8, w: 8, l: 10 },
    { r: 2, m: 3, p: 1, t1: 7, t2: 8, t1_from: { w: 1 }, t2_from: { w: 2 } },
    { r: 2, m: 4, p: 3, t1: 9, t2: 10, t1_from: { l: 1 }, t2_from: { l: 2 } },
  ];
  const scores = { 7: 116.96, 8: 110.08, 9: 130.94, 10: 154.94 };
  for (const [id, score] of Object.entries(scores))
    s.history[14][id - 1] = row(Number(id), score);
  const f = buildFacts(s);
  const games = f.draw.filter((g) => g.cup === "toilet");
  assert.deepEqual(
    games.slice(0, 2).map((g) => [g.w, g.l]),
    [
      [9, 7],
      [10, 8],
    ],
  );
  assert.deepEqual(games[0].to, { w: 4, l: 3 });
  assert.deepEqual(
    games.slice(2).map((g) => [g.key, g.label, g.ids]),
    [
      ["toilet-3", "Last place", [7, 8]],
      ["toilet-4", "7th place", [9, 10]],
    ],
  );
  assert.equal(f.teams[10].result, "win");
  assert.equal(f.teams[7].result, "loss");
  assert.equal(s.losersBracket[0].w, 7);
  const files = await pages(s);
  const html = files["docs/playoffs.html"];
  const replay = html.split('id="vs-toilet-1"')[1].split("</article>")[0];
  assert.match(replay, /href="#team-7" data-outcome="loss"/);
  assert.match(replay, /href="#team-9" data-outcome="win"/);
  assert.match(replay, /Team 9 won by 13\.98/);
  assert.match(replay, /href="#toilet-4">Team 9 → 7th place vs Team 10/);
  assert.match(replay, /href="#toilet-3">Team 7 → last place vs Team 8/);
  assert.match(html, /The loser finishes last\./);
  assert.equal((html.match(/class="victory-crown"/g) || []).length, 4);
  assert.equal((html.match(/class="dazed"/g) || []).length, 4);

  s.history[14][6].custom_points = 140;
  assert.throws(() => buildFacts(s), /scores and bracket disagree/);
  s.history[14][6].custom_points = scores[9];
  assert.equal(buildFacts(s).teams[9].result, "win");
  s.history[14][6].custom_points = null;
  s.week = s.league.settings.last_scored_leg = 16;
  s.history.push(ids.map((id) => row(id, 130 + id)));
  for (const game of f.upcoming) {
    const table = game.cup === "title" ? s.bracket : s.losersBracket;
    const match = table.find((m) => game.key === game.cup + "-" + m.m);
    const [high, low] = game.ids.toSorted((a, b) => b - a);
    const [w, l] = game.cup === "title" ? [high, low] : [low, high];
    Object.assign(match, { w, l, t1: game.ids[0], t2: game.ids[1] });
  }
  const next = await pages(s);
  assert.match(next["docs/playoffs.html"], /Team 7 finishes last/);
  assert.match(next["docs/season.html"], /#vs-toilet-3">10th place/);
  assert.match(next["docs/season.html"], /#vs-toilet-4">7th place/);
  assert.equal(buildFacts(s).champion, undefined);
});

test("leaderboard ranks only active teams, respects byes and keeps regular-season results separate", async () => {
  const before = sample(),
    regular = buildFacts(before);
  assert.equal(regular.teams[1].result, "loss");
  assert.equal(regular.teams[2].result, "win");
  assert.ok(regular.games.every((g) => !g.key));
  const s = advance(before);
  const files = await pages(s);
  const board = files["docs/season.html"]
    .split('<ul class="week-board">')[1]
    .split("</ul>")[0];
  assert.equal((board.match(/data-outcome="win"/g) || []).length, 4);
  assert.equal((board.match(/data-outcome="loss"/g) || []).length, 4);
  assert.equal((board.match(/<b>Bye<\/b>/g) || []).length, 2);
  assert.match(board, /board-rank">1<.*?Team 10.*?160\.00/s);
  assert.doesNotMatch(board, /154\.00|156\.00|9999/);
  assert.match(files["docs/index.html"], /season.html#leaderboard/);
  assert.equal(
    (files["docs/index.html"].match(/class="result-link"/g) || []).length,
    4,
  );
});
