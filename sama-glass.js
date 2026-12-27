/* Rendu seulement : aucune donnée ni action métier n'est modifiée. */
(() => {
  const p = (d, c = "") => `<path pathLength="1" class="${c}" d="${d}"/>`;
  const o = (x, y, r) => `<circle pathLength="1" cx="${x}" cy="${y}" r="${r}"/>`;
  const g = (c, s) => `<g class="${c}">${s}</g>`;
  const home = p("M3 11 12 3l9 8M5 10v11h14V10", "draw") + p("M10 21v-6h4v6", "draw");
  const icons = {
    home, house: home,
    scissors: g("a", o(6, 18, 2.6) + p("M7.8 16.2 19 3")) + g("b", o(18, 18, 2.6) + p("M16.2 16.2 5 3")),
    users: o(12, 6, 3) + p("M5 21v-3a7 7 0 0 1 14 0v3") + p("M8 15c3 2 5 2 8 0", "draw"),
    "book-open": g("swing", p("M12 9V8c3-1 3-5 0-5a2.4 2.4 0 0 0-2.4 2.2M12 9l9 7.5c1 1 .5 2.5-1 2.5H4c-1.500 0-2-1.5-1-2.5z")),
    "clipboard-list": p("M6 3h12M6 21h12M8 3v18M16 3v18", "draw") + p("M8 8l8 2M8 12l8 2M8 16l8 2", "draw"),
    mic: p("M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z") + p("M5 11c0 9 14 9 14 0M12 18v4", "draw"),
    bell: g("swing", p("M6 17V10a6 6 0 0 1 12 0v7l2 1H4zM10 21h4")),
    settings: g("turn", o(12, 12, 9.5) + o(9, 9, 1.3) + o(15, 9, 1.3) + o(9, 15, 1.3) + o(15, 15, 1.3) + p("M9 9l6 6M15 9l-6 6"))
  };
  icons.sliders = icons["sliders-horizontal"] = icons.settings;
  const painted = new WeakSet();
  const paint = () => document.querySelectorAll("svg.lucide").forEach((s) => {
    const art = icons[[...s.classList].find((c) => c.startsWith("lucide-"))?.slice(7)];
    if (art && !painted.has(s)) { painted.add(s); s.dataset.sg = "1"; s.innerHTML = art; }
  });
  paint();
  new MutationObserver(paint).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const replay = (el, c) => { el.classList.remove(c); el.getBoundingClientRect(); el.classList.add(c); };
    b.querySelectorAll("svg[data-sg]").forEach((s) => replay(s, "sg-go"));
    if (b.classList.contains("btn-primary")) replay(b, "sg-sew");
  }, true);

  const nav = document.querySelector(".bottom-nav");
  if (!nav) return;
  const lens = nav.appendChild(Object.assign(document.createElement("i"), { className: "sg-lens" }));
  const move = (b) => {
    lens.style.opacity = b && b.offsetWidth ? 1 : 0;
    if (b && b.offsetWidth) { lens.style.width = `${b.offsetWidth}px`; lens.style.transform = `translateX(${b.offsetLeft}px)`; }
  };
  const sync = () => move(nav.querySelector(".b-btn.active"));
  new MutationObserver(sync).observe(nav, { subtree: true, attributes: true, attributeFilter: ["class"], childList: false });
  new ResizeObserver(sync).observe(nav);
  let start = null;
  const under = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest(".bottom-nav .b-btn");
  const end = () => { start = null; nav.classList.remove("sg-press"); };
  nav.addEventListener("pointerdown", (e) => { start = under(e); if (start) { nav.classList.add("sg-press"); move(start); } });
  nav.addEventListener("pointermove", (e) => { const b = start && under(e); if (b) move(b); });
  nav.addEventListener("pointerup", (e) => { const b = under(e), from = start; end(); if (from && b && b !== from) b.click(); sync(); });
  nav.addEventListener("pointercancel", () => { end(); sync(); });
  let y = 0;
  addEventListener("scroll", () => { nav.classList.toggle("sg-mini", scrollY > y && scrollY > 40); y = scrollY; }, { passive: true });
})();
