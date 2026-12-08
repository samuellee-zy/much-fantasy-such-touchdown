# Much Fantasy. So Touchdown.

The league clubhouse opens on the playoff race, upcoming games and recent moves. The Touchdown Post covers the latest completed week. Season tracks team performance, Champions preserves each title-game lineup, and League Guide explains scoring and rules. [Open the clubhouse](https://samuellee-zy.github.io/much-fantasy-such-touchdown/).

## Daily league facts

GitHub Actions refreshes public Sleeper data daily at 11:27 UTC from September through January. The workflow can also run on demand. It validates the data, commits the public pages together, and requests a Pages build. A failed fetch keeps the published facts and their check time. Run `node src/weekly.js --facts-only` for the same refresh locally.

The current data check and the weekly edition have separate timestamps. Championship entries in `clubhouse.json` use the first-place bracket result, the participants’ scores from the corresponding week and the winner’s lineup from that matchup. Historical entries carry forward at season rollover.

## Publish this week

On the publishing Mac, run `npm run weekly` from this checkout. You can also ask Codex here to “publish this week’s newsletter.” Use Node.js 22 or newer, Git access to the repository, and a signed-in Codex CLI for the AI column. The project uses Node’s built-in modules and works without an npm install.

The command fetches Sleeper’s latest completed scoring week and the following pairings. It validates the scores, writes the edition, commits the generated files, pushes to `main`, and verifies the published pages. Run it after Sleeper advances the scored week. Run it again after a scoring correction. An unchanged issue keeps its publication date and prose. GitHub Pages serves the `docs/` directory on `main`.

Use `npm run build` to generate the issue locally. Run `python3 -m http.server 8000 --directory docs` and open the local server in your browser to preview the interactive edition. Run `npm test` for the scoring, writing, and rendering checks.

## Change the edition

Set the Sleeper league ID, writing model, public URL, and optional standings, awards, and preview columns in `league.json`. Update the league ID at season rollover. The current league uses regular-season head-to-head records with points as the tiebreak and single-week playoff matchups.

| Directory | Responsibility |
| --- | --- |
| `src/data/` | Fetch Sleeper history, rosters, upcoming fixtures, and the cached NFL player directory. |
| `src/analysis/` | Calculate standings, matchup results, position-group margins, league slot rankings, recent scoring trends, and single-slot bench comparisons. |
| `src/editorial/` | Run the local Codex writer and search the live web for dated, attributable reporting from the NFL and its teams. |
| `src/site/components/` | Render highlights from verified results, manager identities and profiles, matchup analysis, standings, and sourced previews. |
| `docs/assets/js/` | Control the highlight reel, manager profile dialog, standings comparison, position replay, bench simulator, roast draw, and browser-local picks. |
| `docs/` | Serve the current static edition and its locally hosted assets through GitHub Pages. |
| `test/` | Exercise scoring, player coverage, editorial fallback, source verification, and the rendered edition. |

The entry point is `src/weekly.js`. The current issue’s prose and dated sources are saved in `edition.json`. Optional `fixtureNotes` attach a dated source and a list of Sleeper player IDs to matching lineups for that edition. The hero’s **My Wrapped** picker opens a personal story for each manager at `#wrapped-<roster_id>`. Cards use that week’s result, top starter, strongest eligible bench move or all-play record, published roast, and upcoming opponent. Arrow keys, swipe, play/pause, and direct links work on the same viewer. Each manager also has a shareable profile at `#manager-<roster_id>` with their weekly result, lineup, and next matchup. The reel links featured decisions directly to the simulator. Readers who prefer reduced motion can step through the reel manually. The full issue and native player disclosures also work with JavaScript disabled. Starter rankings compare players in the same assigned league slot. Historical player averages use recorded scores from the preceding three league weeks. Bench scenarios change a single eligible slot, keeping the opponent and all other selections fixed.

Each upcoming fixture combines the two listed lineups, recent player form, and a search for target-week NFL matchup reporting. The website can display the fantasy scouting without a verified article. Reader picks stay in the browser. The replay groups points by lineup position and includes team adjustments. The bench simulator recalculates a single eligible move with the final scores.

The NFL notebook checks short passages against official article text, publication dates, named players, and the issue week. The site links to each original article. Validated reports carry forward on repeat runs of the same issue. If new reporting is unavailable, the weekly league analysis can still publish.

The masthead photograph shows Carlisle playing Dartmouth at the Polo Grounds. [Library of Congress collection record](https://www.loc.gov/pictures/item/2014694757/). DM Sans and DM Serif Text use the SIL Open Font License included with each font in `docs/assets/`.

The [season analysis](https://samuellee-zy.github.io/much-fantasy-such-touchdown/season.html) refreshes with the daily league facts. Its charts compare teams’ weekly points and ranks, and the week selector shows results and standings at that point in the regular season. Schedule impact compares actual head-to-head wins with the share of opponents each team would have beaten every week. Player totals credit each start to the team that fielded the player.
