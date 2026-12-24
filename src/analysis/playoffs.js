import assert from "node:assert/strict";
import { total } from "./scoring.js";
import { ordinal } from "./format.js";

// In Sleeper's Toilet Bowl (playoff_type 0), "w" advances toward last
// place and p=1 decides the bottom pair. Translate the whole tree once
// so w always means the football winner, including for tied scores.
function toiletGames(games, size) {
  const flip = (ref) => ref && (ref.w != null ? { l: ref.w } : { w: ref.l });
  return games.map((g) => ({
    ...g,
    w: g.l,
    l: g.w,
    t1_from: flip(g.t1_from),
    t2_from: flip(g.t2_from),
    p: g.p == null ? g.p : size - g.p,
  }));
}

// Game numbers and places start at one in EACH Sleeper bracket.
function draw(games, cup, start, offset, size, entrants) {
  const toilet = cup === "toilet";
  const byNumber = new Map();
  const count = entrants.size;
  assert.ok(
    Array.isArray(games) && games.length,
    "Missing " + cup + " bracket",
  );
  const rounds = Math.max(...games.map((g) => g.r));
  const mainPlace = toilet ? size - 1 : 1;
  const result = games
    .toSorted((a, b) => a.r - b.r || a.m - b.m)
    .map((g) => {
      const { r, m, p, w, l } = g;
      assert.ok(
        Number.isInteger(r) &&
          r > 0 &&
          Number.isInteger(m) &&
          m > 0 &&
          !byNumber.has(m),
        "Invalid bracket game",
      );
      const sources = ["t1_from", "t2_from"].map((key) => {
        const ref = g[key];
        if (!ref) return null;
        const outcome = ref.w != null ? "w" : "l";
        const from = byNumber.get(ref[outcome]);
        assert.ok(
          from && from.r < r && !from.to[outcome],
          "Invalid advancement path",
        );
        from.to[outcome] = m;
        return { m: from.m, outcome };
      });
      const ids = sources.map((source, i) => {
        const id = g["t" + (i + 1)];
        if (source) {
          const advanced = byNumber.get(source.m)[source.outcome];
          assert.ok(
            id == null || id === advanced,
            "Inconsistent bracket advancement",
          );
          return id ?? advanced ?? null;
        }
        // t1_original / t2_original are the superseded, unedited seeds.
        assert.ok(
          id != null && !entrants.has(id),
          "Missing or duplicate entrant",
        );
        entrants.add(id);
        return id;
      });
      const primary = !p || p === mainPlace;
      const label = !primary
        ? ordinal(offset + p) + " place"
        : r === rounds
          ? toilet
            ? "Last place"
            : "Championship"
          : r === rounds - 1
            ? "Semifinals"
            : "Quarterfinals";
      const game = {
        cup,
        m,
        r,
        p,
        week: start + r - 1,
        key: cup + "-" + m,
        label,
        primary,
        ids,
        sources,
        to: {},
        w,
        l,
      };
      byNumber.set(m, game);
      return game;
    });
  assert.equal(entrants.size - count, size, "Incomplete bracket field");
  assert.equal(
    result.filter((g) => g.p === mainPlace).length,
    1,
    "Missing or duplicate final",
  );
  for (const g of result) {
    if (!g.p) assert.ok(g.to.w && g.to.l, "Missing advancement path");
  }
  return result;
}

export function postseason({
  league,
  week,
  bracket,
  losersBracket,
  history,
  rosters,
}) {
  const {
    playoff_week_start: start,
    playoff_teams: cut,
    playoff_round_type: type,
    start_week: first = 1,
  } = league.settings;
  if (!(start > 0 && week + 1 >= start && cut > 1)) return null;
  assert.equal(type, 0, "Expected single-week playoff rounds");
  const entrants = new Set();
  const rest = rosters.length - cut;
  const games = [
    ...draw(bracket, "title", start, 0, cut, entrants),
    ...(rest > 1
      ? draw(
          league.settings.playoff_type === 0
            ? toiletGames(losersBracket, rest)
            : losersBracket,
          "toilet",
          start,
          cut,
          rest,
          entrants,
        )
      : []),
  ];
  const known = new Set(rosters.map((r) => r.roster_id));
  assert.ok(
    [...entrants].every((id) => known.has(id)),
    "Unknown playoff team",
  );
  // Use a unique numeric id for the Post’s replays and matchup lab.
  games.forEach((g, i) => {
    g.id = i + 1;
  });
  const rounds = Map.groupBy(games, (g) => g.week);
  const played = history.slice();
  for (const [n, round] of rounds) {
    const assigned = new Map();
    for (const g of round) {
      for (const id of g.ids)
        if (id != null) {
          assert.ok(!assigned.has(id), "Duplicate team in playoff round");
          assigned.set(id, g.id);
        }
      if (n > week) {
        assert.ok(
          g.w == null && g.l == null,
          "Unscored playoff week has a result",
        );
        continue;
      }
      assert.ok(
        g.w != null &&
          g.l != null &&
          g.w !== g.l &&
          g.ids.includes(g.w) &&
          g.ids.includes(g.l),
        "Unconfirmed playoff result",
      );
      g.scores = g.ids.map((id) => {
        const rows = history[n - first]?.filter((row) => row.roster_id === id);
        assert.equal(rows?.length, 1, "Missing or duplicate playoff score");
        return total(rows[0]);
      });
      // Sleeper decides ties. If corrections arrive before the draw updates,
      // preserve the previous publication instead of sending the wrong team on.
      assert.ok(
        g.scores[g.ids.indexOf(g.w)] >= g.scores[g.ids.indexOf(g.l)],
        "Playoff scores and bracket disagree",
      );
    }
    if (n <= week)
      played[n - first] = history[n - first].map((row) => ({
        ...row,
        matchup_id: assigned.get(row.roster_id) ?? null,
      }));
  }
  const next = (rounds.get(week + 1) || []).map(
    ({ id, ids, key, cup, label, primary }) => {
      assert.ok(
        ids.every((x) => x != null),
        "Unassigned playoff opponent",
      );
      return { id, ids, key, cup, label, primary };
    },
  );
  return { games, played, next };
}
