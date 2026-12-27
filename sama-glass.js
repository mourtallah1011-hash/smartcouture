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

/* Recherche principale : lit les données déjà chargées et ouvre les écrans existants. */
(() => {
  const input = document.getElementById("globalSearchInput");
  if (!input) return;
  const box = document.body.appendChild(Object.assign(document.createElement("div"), { className: "sg-results no-print", hidden: true }));
  const click = (sel) => document.querySelector(sel)?.click();
  const item = (label, kind, run, words = "") => ({ label, kind, run, text: fold(`${label} ${kind} ${words}`) });
  const all = () => [
    ...[["accueil", "Accueil"], ["studio", "Studio", "nouvelle commande fiche mesures"], ["commandes", "Commandes", "suivi statuts"], ["clients", "Clients"], ["catalogue", "Catalogue", "modeles galerie"], ["parametres", "Paramètres", "compte"]]
      .map(([id, label, words]) => item(label, "Page", () => navigate(id), words)),
    ...[["profil", "Mon profil & photo"], ["securite", "Sécurité et mot de passe"], ["abonnement", "Mon abonnement", "offres prix"], ["aide", "Aide & FAQ"]]
      .map(([id, label, words]) => item(label, "Réglage", () => openSettingsTab(id), words)),
    item("Pré-enregistrer un client", "Action", () => { navigate("clients"); click("#btnNewClient"); }),
    item("Assistant vocal", "Action", () => click(".js-voice-assistant"), "micro"),
    ...(state.clients || []).map((c) => item(`${c.prenom || ""} ${c.nom || ""}`.trim(), "Client", () => {
      navigate("clients");
      const field = document.getElementById("clientSearch");
      field.value = c.nom || c.prenom || "";
      field.dispatchEvent(new Event("input"));
    }, Object.values(c).filter((v) => typeof v === "string").join(" "))),
    ...(state.orders || []).map((o) => {
      const c = (state.clients || []).find((x) => x.id === o.clientId) || {};
      return item(`${o.modelName || o.type || o.id} · ${c.prenom || ""} ${c.nom || ""}`, "Commande", () => openOrderModal(o.id), `${o.id} ${o.statut || ""}`);
    }),
    ...catalogModels().map((m) => item(m.name || m.title || m.ref || "Modèle", "Modèle", () => openCatalogLightbox(m.id, catalogModels()), `${m.ref || ""} ${m.category || ""}`))
  ];
  let found = [];
  const close = () => { box.hidden = true; };
  const open = (hit) => { close(); input.value = ""; input.blur(); hit.run(); };
  const search = () => {
    const words = fold(input.value.trim()).split(/\s+/).filter(Boolean);
    if (!words.length) return close();
    found = all().filter((x) => words.every((w) => x.text.includes(w))).slice(0, 12);
    box.replaceChildren(...found.map((hit) => {
      const b = document.createElement("button");
      b.type = "button";
      b.append(Object.assign(document.createElement("span"), { textContent: hit.label }), Object.assign(document.createElement("small"), { textContent: hit.kind }));
      b.onclick = () => open(hit);
      return b;
    }));
    if (!found.length) box.append(Object.assign(document.createElement("p"), { textContent: "Aucun résultat. Essayez un nom, un numéro ou un écran." }));
    const r = input.getBoundingClientRect();
    Object.assign(box.style, { top: `${r.bottom + 6}px`, left: "12px", right: "12px", maxWidth: "560px", margin: "0 auto" });
    box.hidden = false;
  };
  input.setAttribute("autocomplete", "off");
  input.addEventListener("input", search);
  input.addEventListener("focus", search);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && found[0]) open(found[0]);
    if (e.key === "Escape") close();
  });
  document.addEventListener("pointerdown", (e) => { if (e.target !== input && !box.contains(e.target)) close(); });
})();

/* Contacts : sélecteur du téléphone s'il existe, sinon fiche .vcf. Rien n'est enregistré sans validation. */
(() => {
  const read = (vcf) => {
    const lines = vcf.replace(/\r?\n[ \t]/g, "").split(/END:VCARD/i)[0].split(/\r?\n/);
    const get = (key) => lines.find((l) => new RegExp(`^(item\\d+\\.)?${key}[;:]`, "i").test(l))?.replace(/^[^:]*:/, "") || "";
    const clean = (s) => s.replace(/\\([,;])/g, "$1").trim();
    const [nom = "", prenom = ""] = get("N").split(";");
    return { nom: clean(nom), prenom: clean(prenom), full: clean(get("FN")), tel: clean(get("TEL")), adresse: get("ADR").split(";").map(clean).filter(Boolean).join(", ") };
  };
  const fill = (prefix, c) => {
    const words = (c.full || "").trim().split(/\s+/);
    const nom = c.nom || (words.length > 1 ? words.pop() : "");
    const values = { Prenom: c.prenom || words.join(" "), Nom: nom, Tel: c.tel, Adresse: c.adresse };
    Object.entries(values).forEach(([key, value]) => {
      const field = document.getElementById(prefix + key);
      if (field && value) { field.value = value; field.dispatchEvent(new Event("input", { bubbles: true })); }
    });
  };
  const pick = async (prefix) => {
    if (navigator.contacts?.select) {
      try {
        const wanted = ["name", "tel", "address"];
        const supported = await navigator.contacts.getProperties();
        const [c] = await navigator.contacts.select(wanted.filter((k) => supported.includes(k)), { multiple: false });
        if (c) fill(prefix, { full: c.name?.[0], tel: c.tel?.[0], adresse: c.address?.[0]?.addressLine?.join(", ") });
      } catch (_) { toast("Aucun contact importé."); }
      return;
    }
    const file = Object.assign(document.createElement("input"), { type: "file", accept: ".vcf,text/vcard" });
    file.onchange = async () => {
      if (!file.files[0]) return;
      const contact = read(await file.files[0].text());
      if (!contact.full && !contact.tel) return toast("Ce fichier n’est pas une fiche contact.");
      fill(prefix, contact);
    };
    file.click();
  };
  const decorate = () => ["pre", "st"].forEach((prefix) => {
    const first = document.getElementById(`${prefix}Prenom`);
    const field = first?.closest(".field");
    if (!field || first.dataset.sgImport) return;
    first.dataset.sgImport = "1";
    Object.entries({ Prenom: "given-name", Nom: "family-name", Tel: "tel", Adresse: "street-address" })
      .forEach(([key, value]) => document.getElementById(prefix + key)?.setAttribute("autocomplete", value));
    const button = Object.assign(document.createElement("button"), { type: "button", className: "sg-import", textContent: "Importer depuis mes contacts" });
    button.onclick = () => pick(prefix);
    field.parentElement.before(button);
  });
  decorate();
  new MutationObserver(decorate).observe(document.body, { childList: true, subtree: true });
})();

/* Confirmation puis retour. « Enregistré » ne s’affiche qu’après la réponse de la base. */
window.sgDone = async (title, { back = false, saved = false, time = 1800, note = "", extra } = {}) => {
  const target = back ? state.previousPage || "accueil" : null;
  if (!saved) {
    clearTimeout(workspaceSaveTimer);
    try { await persistWorkspace(); }
    catch (error) { console.error("[SAMA] Sauvegarde impossible", error); toast(error.message); return; }
  }
  const el = (tag, props) => Object.assign(document.createElement(tag), props);
  const dialog = el("dialog", { className: "sg-done" });
  dialog.append(el("i", { textContent: "✓" }), el("h3", { textContent: title }));
  if (note) dialog.append(el("p", { textContent: note }));
  const ok = el("button", { type: "button", className: "btn-primary", textContent: "OK" });
  let after = () => { if (target && target !== state.page) navigate(target); };
  let timer;
  ok.onclick = () => dialog.close();
  dialog.append(ok);
  dialog.tabIndex = -1; dialog.autofocus = true;
  if (extra) {
    const more = el("button", { type: "button", className: "sg-extra", textContent: extra[0] });
    more.onclick = () => { after = extra[1]; dialog.close(); };
    dialog.append(more);
  }
  dialog.addEventListener("close", () => { clearTimeout(timer); dialog.remove(); after(); }, { once: true });
  document.body.append(dialog);
  dialog.showModal();
  dialog.focus();
  timer = setTimeout(() => dialog.close(), time);
};
