import assert from "node:assert/strict";
import { readSleeper } from "./sleeper.js";
import { lineup } from "../analysis/lineups.js";
import { total } from "../analysis/scoring.js";

export function championship(
  league,
  bracket,
  rows,
  users,
  rosters,
  directory,
  previous,
) {
  const final = bracket.find((game) => game.p === 1);
  if (!final?.w) return null;
  const week = finalWeek(league, final);
  assert.ok(week <= league.settings.last_scored_leg, "Title week is not final");
  assert.ok(
    [final.t1, final.t2].includes(final.w) &&
      [final.t1, final.t2].includes(final.l) &&
      final.w !== final.l,
    "Invalid first-place result",
  );
  const [winner, runnerUp] = [final.w, final.l].map((id) =>
    rows.find((row) => row.roster_id === id),
  );
  // Commissioner edits can leave the weekly matchup IDs stale. The
  // first-place game identifies the two roster rows to score.
  assert.ok(winner && runnerUp, "Missing title-game roster");
  assert.ok(
    total(winner) >= total(runnerUp),
    "Title score disagrees with bracket",
  );
  const identity = (id) => {
    const saved = [previous?.winner, previous?.runnerUp].find(
      (team) => team?.id === id,
    );
    if (saved) return saved;
    const owner = rosters.find((r) => r.roster_id === id)?.owner_id;
    const user = users.find((u) => u.user_id === owner);
    assert.ok(user?.display_name, "Missing finalist identity");
    return {
      id,
      name: user.metadata?.team_name || user.display_name,
      manager: user.display_name,
      avatar: /^[a-f0-9]+$/i.test(user.avatar || "") ? user.avatar : null,
    };
  };
  const slots = league.roster_positions.filter(
    (s) => !["BN", "IR", "TAXI"].includes(s),
  );
  const { starters, reserves } = lineup(
    winner,
    slots,
    directory,
    false,
    new Map(),
  ).lineup;
  assert.ok(
    starters.every((p) => winner.players.includes(p.id)),
    "Starter missing from title-game roster",
  );
  const save = ({ id, name, slot, score }) => ({ id, name, slot, score });
  return {
    season: league.season,
    leagueId: league.league_id,
    week,
    winner: identity(final.w),
    runnerUp: identity(final.l),
    winnerScore: total(winner),
    runnerUpScore: total(runnerUp),
    starters: starters.map(save),
    bench: reserves.map(save),
  };
}

function finalWeek(league, game) {
  assert.equal(
    league.settings.playoff_round_type,
    0,
    "Expected single-week playoff rounds",
  );
  return league.settings.playoff_week_start + game.r - 1;
}

async function archives(snapshot, existing, read) {
  const { league, users, rosters, directory, bracket, history } = snapshot;
  const entries = new Map(existing.map((entry) => [entry.leagueId, entry]));
  const current = entries.get(league.league_id);
  const final = bracket.find((game) => game.p === 1);
  if (final?.w) {
    const week = finalWeek(league, final);
    const entry = championship(
      league,
      bracket,
      history[week - (league.settings.start_week || 1)],
      users,
      rosters,
      directory,
      current,
    );
    entries.set(entry.leagueId, entry);
  } else {
    assert.ok(!current, "A previously confirmed championship is missing");
  }
  let id = league.previous_league_id;
  const seen = new Set([league.league_id]);
  while (id && id !== "0" && !entries.has(id)) {
    assert.ok(!seen.has(id), "Cycle in league history");
    seen.add(id);
    const path = "/league/" + encodeURIComponent(id);
    const [past, games, managers, teams] = await Promise.all([
      read(path),
      read(path + "/winners_bracket"),
      read(path + "/users"),
      read(path + "/rosters"),
    ]);
    const title = games.find((g) => g.p === 1);
    assert.ok(
      past?.league_id === id && title?.w,
      "Missing historical title result",
    );
    const rows = await read(path + "/matchups/" + finalWeek(past, title));
    entries.set(
      id,
      championship(past, games, rows, managers, teams, directory),
    );
    if (past.season === "2025") break;
    id = past.previous_league_id;
  }
  return [...entries.values()].sort(
    (a, b) => Number(b.season) - Number(a.season),
  );
}

export function recentMoves(rounds, directory, teams) {
  const moves = new Map();
  for (const transactions of rounds) {
    assert.ok(Array.isArray(transactions), "Missing transaction feed");
    for (const tx of transactions) {
      if (
        tx.status !== "complete" ||
        !["waiver", "free_agent", "trade"].includes(tx.type)
      )
        continue;
      assert.ok(
        tx.transaction_id && Number.isFinite(tx.status_updated ?? tx.created),
        "Incomplete transaction",
      );
      const lines = new Map();
      function add(team, detail) {
        assert.ok(teams[team], "Unknown transaction team");
        if (!lines.has(team)) lines.set(team, []);
        lines.get(team).push(detail);
      }
      for (const [id, team] of Object.entries(tx.adds || {}))
        add(team, "Added " + (directory[id]?.name || id));
      for (const [id, team] of Object.entries(tx.drops || {}))
        add(
          team,
          (tx.type === "trade" ? "Sent " : "Dropped ") +
            (directory[id]?.name || id),
        );
      for (const p of tx.draft_picks || []) {
        const pick =
          p.season +
          " round " +
          p.round +
          " pick (" +
          teams[p.roster_id].name +
          ")";
        add(p.owner_id, "Received " + pick);
        add(p.previous_owner_id, "Sent " + pick);
      }
      for (const b of tx.waiver_budget || []) {
        add(b.receiver, "Received $" + b.amount + " FAAB");
        add(b.sender, "Sent $" + b.amount + " FAAB");
      }
      if (!lines.size) continue;
      const kind =
        tx.type === "trade"
          ? "Trade"
          : tx.type === "waiver"
            ? "Waiver claim"
            : tx.adds && Object.keys(tx.adds).length
              ? "Free-agent signing"
              : "Drop";
      moves.set(tx.transaction_id, {
        id: tx.transaction_id,
        date: new Date(tx.status_updated ?? tx.created).toISOString(),
        kind,
        bid: tx.type === "waiver" ? tx.settings?.waiver_bid : null,
        lines: [...lines],
      });
    }
  }
  return [...moves.values()]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, 12);
}

export async function clubhouseData(
  snapshot,
  facts,
  previous,
  read = readSleeper,
  now = new Date(),
) {
  const { league, week, directory } = snapshot;
  if (
    previous &&
    (Number(previous.season) > Number(league.season) ||
      (previous.leagueId === league.league_id && previous.week > week))
  )
    throw new Error("Sleeper returned an older clubhouse week");
  const path = "/league/" + encodeURIComponent(league.league_id);
  const leg = Math.min(18, Math.max(week + 1, league.settings.leg || 0));
  const [champions, transactions] = await Promise.all([
    archives(snapshot, previous?.champions || [], read),
    Promise.all(
      Array.from({ length: Math.min(leg, 4) }, (_, i) =>
        read(path + "/transactions/" + (leg - i)),
      ),
    ),
  ]);
  return {
    leagueId: league.league_id,
    season: league.season,
    week,
    checkedAt: now.toISOString(),
    champions,
    moves: recentMoves(transactions, directory, facts.teams),
  };
}
