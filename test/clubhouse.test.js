import assert from "node:assert/strict";
import test from "node:test";
import { championship, recentMoves } from "../src/data/clubhouse.js";
import { publicFiles } from "../src/public-files.js";
import { buildFacts } from "../src/analysis/facts.js";
import { renderClubhouse } from "../src/site/clubhouse.js";

function sample() {
  const team = (id, score) => ({
    roster_id: id,
    owner_id: "u" + id,
    players: ["p" + id],
    settings: {
      wins: Number(id === 1),
      losses: Number(id === 2),
      fpts: score,
      fpts_against: 21 - score,
    },
  });
  const row = (id, score) => ({
    roster_id: id,
    matchup_id: 1,
    points: score,
    starters: ["p" + id],
    players: ["p" + id],
    starters_points: [score],
    players_points: { ["p" + id]: score },
  });
  return {
    league: {
      league_id: "42",
      season: "2027",
      name: "League",
      total_rosters: 2,
      roster_positions: ["QB"],
      scoring_settings: { rec: 1, pass_td: 6, rush_td: 6, rec_td: 6 },
      settings: {
        last_scored_leg: 1,
        playoff_week_start: 3,
        playoff_round_type: 0,
        playoff_teams: 2,
      },
    },
    week: 1,
    directory: { p1: { name: "Player A" }, p2: { name: "Player B" } },
    users: [1, 2].map((id) => ({
      user_id: "u" + id,
      display_name: "Manager " + id,
    })),
    rosters: [team(1, 11), team(2, 10)],
    history: [[row(1, 11), row(2, 10)]],
    next: [row(1, 0), row(2, 0)],
    bracket: [],
  };
}
const issue = { season: "2027", week: 1, publishedAt: "2027-09-09T00:00:00Z" };
test("a corrected official score changes season and cutoff facts without publishing a new Post", async () => {
  const s = sample();
  const before = await publicFiles(
    s,
    buildFacts(s),
    issue,
    null,
    {},
    async () => [],
  );
  s.history[0][1].custom_points = 12;
  Object.assign(s.rosters[1].settings, { wins: 1, losses: 0, fpts: 12 });
  Object.assign(s.rosters[0].settings, {
    wins: 0,
    losses: 1,
    fpts_against: 12,
  });
  const after = await publicFiles(
    s,
    buildFacts(s),
    issue,
    JSON.parse(before["clubhouse.json"]),
    {},
    async () => [],
  );
  const rounds = JSON.parse(
    after["docs/season.html"].match(/id="season-data">([^<]+)/)[1],
  ).rounds;
  assert.equal(rounds[0].lines[2].score, 1200);
  assert.equal(rounds[0].lines[2].rank, 1);
  assert.notEqual(before["docs/season.html"], after["docs/season.html"]);
  assert.match(after["docs/index.html"], /2027-09-09T00:00:00Z/);
  assert.ok(!("docs/post.html" in after) && !("edition.json" in after));
});

test("a failed or regressed feed produces no publishable file set or new checked time", async () => {
  const s = sample(),
    f = buildFacts(s);
  const good = await publicFiles(s, f, issue, null, {}, async () => []);
  const saved = JSON.parse(good["clubhouse.json"]),
    old = structuredClone(saved);
  await assert.rejects(
    publicFiles(s, f, issue, saved, {}, async () => {
      throw new Error("Sleeper unavailable");
    }),
    /unavailable/,
  );
  await assert.rejects(
    publicFiles(s, f, issue, saved, {}, async () => null),
    /transaction feed/,
  );
  await assert.rejects(
    publicFiles(s, f, issue, { ...saved, week: 2 }, {}, async () => []),
    /older/,
  );
  assert.deepEqual(saved, old);
});

test("a bracket leads through the playoffs and only a recorded first-place result opens a championship", () => {
  const s = sample(),
    f = { ...buildFacts(s), nextPlayoff: true };
  const title = { m: 1, r: 1, p: 1, t1: 1, t2: 2, w: null, l: null };
  s.bracket = [title];
  const data = { checkedAt: issue.publishedAt, moves: [], champions: [] };
  assert.equal(championship(s.league, s.bracket, [], [], [], {}, null), null);
  assert.match(renderClubhouse(f, issue, s, data), /The playoff bracket/);
  Object.assign(title, { w: 1, l: 2 });
  s.league.settings.last_scored_leg = 3;
  const final = championship(
    s.league,
    s.bracket,
    s.history[0],
    s.users,
    s.rosters,
    s.directory,
  );
  assert.equal(final.week, 3);
  assert.deepEqual(final.starters, [
    { id: "p1", name: "Player A", slot: "QB", score: 1100 },
  ]);
  data.champions.push(final);
  assert.match(renderClubhouse(f, issue, s, data), /Manager 1 takes the title/);
  const corrected = structuredClone(s.history[0]);
  corrected[0].custom_points = 14.25;
  s.users[0].display_name = "Later name";
  assert.equal(
    championship(
      s.league,
      s.bracket,
      corrected,
      s.users,
      s.rosters,
      s.directory,
      final,
    ).winner.name,
    "Manager 1",
  );
  assert.equal(
    championship(
      s.league,
      s.bracket,
      corrected,
      s.users,
      s.rosters,
      s.directory,
      final,
    ).winnerScore,
    1425,
  );
});

test("transactions include paired moves, zero-dollar claims, picks and FAAB, newest completed first", () => {
  const s = sample(),
    teams = buildFacts(s).teams;
  const tx = {
    transaction_id: "a",
    status: "complete",
    status_updated: 100,
    type: "waiver",
    adds: { p1: 1 },
    drops: { p2: 1 },
    settings: { waiver_bid: 0 },
  };
  const deal = {
    ...tx,
    transaction_id: "b",
    status_updated: 200,
    type: "trade",
    adds: null,
    drops: null,
    draft_picks: [
      {
        season: "2028",
        round: 1,
        roster_id: 1,
        owner_id: 2,
        previous_owner_id: 1,
      },
    ],
    waiver_budget: [{ sender: 2, receiver: 1, amount: 3 }],
  };
  const moves = recentMoves(
    [
      [tx, deal, { ...tx, status: "failed" }, { ...tx, status: "pending" }],
      [tx],
    ],
    s.directory,
    teams,
  );
  assert.deepEqual(
    moves.map((m) => m.id),
    ["b", "a"],
  );
  assert.equal(moves[1].bid, 0);
  assert.deepEqual(moves[1].lines, [
    [1, ["Added Player A", "Dropped Player B"]],
  ]);
  assert.ok(
    moves[0].lines.flat(2).includes("Received 2028 round 1 pick (Manager 1)"),
  );
});
