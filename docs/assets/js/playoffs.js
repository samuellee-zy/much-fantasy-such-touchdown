const modal = document.querySelector("#arcade");
if (modal && typeof modal.showModal === "function") mount();

function mount() {
  const reports = document.querySelector("#reports");
  const stage = document.querySelector("#stage");
  const draws = document.querySelectorAll(".draw");
  const tabs = document.querySelectorAll(".draw-nav a[id]");
  const back = modal.querySelector("[data-back]");
  const replay = modal.querySelector("[data-replay]");
  const share = modal.querySelector("[data-share]");
  const fallback = modal.querySelector("input");
  const status = modal.querySelector('[role="status"]');
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let opener;
  let active;
  let previous;
  reports.hidden = true;

  function start() {
    replay.hidden = reduced.matches || !stage.querySelector(".showdown");
    stage.classList.remove("enter");
    if (replay.hidden) return;
    modal.scrollTop = 0;
    // Restart all the CSS tracks on the same frame, including on replay.
    void stage.offsetWidth;
    stage.classList.add("enter");
  }
  reduced.addEventListener("change", start);

  function route() {
    const key = location.hash.slice(1);
    const target = document.getElementById(key);
    const article = target?.matches(".scout, .showdown") ? target : null;
    const cup =
      target?.closest("[data-cup]")?.dataset.cup ||
      (key === "toilet" ? "toilet" : "title");
    for (const d of draws) d.hidden = d.dataset.cup !== cup;
    for (const t of tabs) {
      if (t.id === cup) t.setAttribute("aria-current", "true");
      else t.removeAttribute("aria-current");
    }
    if (stage.firstElementChild) reports.append(stage.firstElementChild);
    active = cup;
    if (!article) {
      if (modal.open) {
        modal.close();
        if (opener?.isConnected && !opener.closest("[hidden]")) opener.focus();
        else document.getElementById(cup).focus({ preventScroll: true });
      }
      if (target?.matches(".tie")) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "center" });
      }
      opener = null;
      previous = null;
      return;
    }
    stage.append(article);
    const title = article.querySelector("h2");
    modal.setAttribute("aria-label", title.textContent);
    back.textContent = previous ? "← Face-off" : "← Bracket";
    fallback.hidden = true;
    share.textContent = "Copy link";
    status.textContent = "";
    if (!modal.open) modal.showModal();
    back.focus({ preventScroll: true });
    modal.scrollTop = 0;
    start();
  }
  function go(hash, replace = false) {
    history[replace ? "replaceState" : "pushState"](null, "", "#" + hash);
    route();
  }
  function leave() {
    if (previous) {
      const match = previous;
      previous = null;
      go(match, true);
      stage.classList.remove("enter");
    } else go(active, true);
  }
  back.addEventListener("click", leave);
  modal.addEventListener("cancel", (e) => {
    e.preventDefault();
    leave();
  });
  replay.addEventListener("click", start);
  share.addEventListener("click", async () => {
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      if (url === location.href)
        status.textContent = share.textContent = "Copied!";
    } catch {
      fallback.hidden = false;
      fallback.value = url;
      fallback.select();
      status.textContent = "Select and copy the link.";
    }
  });
  document.addEventListener("click", (e) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.shiftKey
    )
      return;
    const link = e.target.closest('a[href^="#"]');
    if (!link || link.hash === "#main") return;
    const id = link.hash.slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    const inside = modal.open;
    if (!inside) opener = link;
    previous =
      link.closest(".showdown") && target.matches(".scout")
        ? stage.firstElementChild.id
        : null;
    go(id, inside);
    if (link.matches(".origin")) target.scrollIntoView({ block: "center" });
  });
  window.addEventListener("hashchange", () => {
    previous = null;
    route();
  });

  for (const card of document.querySelectorAll(".tie")) {
    function trace(on) {
      let next = document.getElementById(card.dataset.next);
      while (next) {
        next.classList.toggle("on-path", on);
        next = document.getElementById(next.dataset.next);
      }
    }
    card.addEventListener("mouseenter", () => trace(true));
    card.addEventListener("mouseleave", () => trace(false));
    card.addEventListener("focusin", () => trace(true));
    card.addEventListener("focusout", () => trace(false));
  }
  route();
}
