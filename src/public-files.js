import { renderPlayoffs } from "./site/playoffs.js";
import { buildSeason } from "./analysis/season.js";
import { clubhouseData } from "./data/clubhouse.js";
import {
  renderClubhouse,
  renderChampions,
  renderGuide,
} from "./site/clubhouse.js";
import { renderSeason } from "./site/season.js";

export async function publicFiles(
  snapshot,
  facts,
  issue,
  previous,
  columns,
  read,
) {
  const data = await clubhouseData(snapshot, facts, previous, read);
  const season = buildSeason(snapshot, facts);
  return {
    "docs/index.html": renderClubhouse(facts, issue, snapshot, data),
    "docs/playoffs.html": renderPlayoffs(facts, snapshot, data, season),
    "docs/season.html": renderSeason(
      { ...facts, checkedAt: data.checkedAt },
      issue,
      season,
      columns,
    ),
    "docs/champions.html": renderChampions(facts, data),
    "docs/guide.html": renderGuide(facts, snapshot.league),
    "clubhouse.json": JSON.stringify(data, null, 2) + "\n",
  };
}
