import { esc } from "../html.js";
const tabs = [
  ["home", "./", "Clubhouse"],
  ["week", "./post.html", "The Touchdown Post"],
  ["playoffs", "./playoffs.html", "Playoffs"],
  ["season", "./season.html", "Season"],
  ["champions", "./champions.html", "Champions"],
  ["guide", "./guide.html", "League Guide"],
];

export function clubHeader(f, active, skip = "main") {
  return `<a class="skip" href="#${skip}">Skip to content</a><header class="club-header"><div class="club-bar"><div class="wrap"><a class="club-wordmark" href="./"><span class="ball" aria-hidden="true"><i></i></span> ${f.name === "Much Fantasy. So Touchdown." ? "<span>Much Fantasy. <em>So Touchdown.</em></span>" : esc(f.name)}</a><a class="league-link" href="https://sleeper.com/leagues/${encodeURIComponent(f.leagueId)}">View on Sleeper ↗</a></div></div><nav class="club-nav wrap" aria-label="League navigation">${tabs.map(([key, url, name]) => `<a href="${url}"${active === key ? ' aria-current="page"' : ""}>${name}</a>`).join("")}</nav></header>`;
}

export function dateLabel(value, withTime = false) {
  const date = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime
      ? { hour: "2-digit", minute: "2-digit", timeZoneName: "short" }
      : {}),
    timeZone: "UTC",
  }).format(new Date(value));
  return `<time datetime="${esc(value)}">${date}</time>`;
}
