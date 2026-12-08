import { clubHeader, dateLabel } from "./club-nav.js";
import { esc } from "../html.js";

export function masthead(f, issue, active, sections, skip) {
  const weekly = active === "week";
  return `${clubHeader(f, active, skip)}<div class="wrap"><div class="mast"><p class="mast-title">${weekly ? "The Touchdown Post" : "Season"}</p><div class="issue-date"><span>${esc(f.season)} SEASON</span>${weekly ? "Edition published " + dateLabel(issue.publishedAt) : f.checkedAt ? "Data checked " + dateLabel(f.checkedAt, true) : ""}</div></div>${weekly ? `<nav class="issue-links" aria-label="Issue sections">${sections}</nav>` : ""}</div>`;
}
