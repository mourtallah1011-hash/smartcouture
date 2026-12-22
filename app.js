    const GRADES = [
      { name: "Lumière Jour", filter: "none", tint: "transparent", bg: "#3a312b" },
      { name: "Atelier Chaud", filter: "contrast(1.04) saturate(1.12)", tint: "linear-gradient(180deg, rgba(197,155,78,.28), rgba(110,44,35,.18))", bg: "#5a4636" },
      { name: "Soirée Dorée", filter: "brightness(1.02) saturate(1.22)", tint: "linear-gradient(180deg, rgba(255,190,100,.35), rgba(180,105,55,.25))", bg: "#6c4e32" },
      { name: "Noir & Blanc", filter: "grayscale(1) contrast(1.12)", tint: "transparent", bg: "#2b2b2b" },
      { name: "Studio Froid", filter: "saturate(.9) contrast(1.05)", tint: "linear-gradient(180deg, rgba(155,190,235,.28), rgba(90,115,155,.2))", bg: "#2f3844" }
    ];

    const GARMENT_BASE_METERS = { boubou: 2.8, chemise: 1.6, pantalon: 1.4, blazer: 2.1, robe: 2.4 };
    const GARMENT_LABELS = { boubou: "Boubou / Kurta", chemise: "Chemise", pantalon: "Pantalon", blazer: "Blazer", robe: "Robe" };

    const CLIENTS = [
      { name: "Aïssatou Sarr", initials: "AS", tailor: "Modou Fall", city: "Dakar, SN", tier: "VIP", fav: true },
      { name: "Mariama Sow", initials: "MS", tailor: "Aïssatou Sarr", city: "Touba, SN", tier: "Fidèle", fav: true },
      { name: "Fatou Diop", initials: "FD", tailor: "Modou Fall", city: "Dakar, SN", tier: "VIP", fav: false },
      { name: "Cheikh Mbacké", initials: "CM", tailor: "Modou Fall", city: "Thiès, SN", tier: "Régulier", fav: false }
    ];

    const INITIAL_MEASURES = [
      { id: "tete", label: "Tête", cat: "details", mm: 560, x: 50, y: 14 },
      { id: "cou", label: "Cou", cat: "haut", mm: 350, x: 50, y: 24 },
      { id: "epaules", label: "Épaules", cat: "haut", mm: 420, x: 66, y: 31 },
      { id: "poitrine", label: "Poitrine / Buste", cat: "haut", mm: 920, x: 50, y: 40 },
      { id: "taille", label: "Taille", cat: "bas", mm: 720, x: 50, y: 53 },
      { id: "hanches", label: "Hanches (HC)", cat: "bas", mm: 990, x: 50, y: 65 },
      { id: "manche", label: "Manche", cat: "details", mm: 600, x: 80, y: 48 },
      { id: "longueur", label: "Longueur", cat: "details", mm: 1380, x: 50, y: 80 },
      { id: "hauteur", label: "Hauteur totale", cat: "details", mm: 1680, x: 50, y: 4 },
      { id: "dos", label: "Longueur du dos", cat: "haut", mm: 400, x: 50, y: 36 },
      { id: "bras", label: "Tour de bras", cat: "haut", mm: 280, x: 72, y: 40 },
      { id: "poignet", label: "Tour de poignet", cat: "details", mm: 160, x: 82, y: 56 },
      { id: "entrejambe", label: "Entrejambe", cat: "bas", mm: 780, x: 50, y: 68 },
      { id: "cuisse", label: "Tour de cuisse", cat: "bas", mm: 560, x: 44, y: 74 },
      { id: "genou", label: "Tour de genou", cat: "bas", mm: 380, x: 44, y: 82 },
      { id: "mollet", label: "Tour de mollet", cat: "bas", mm: 360, x: 44, y: 90 },
      { id: "pantalon", label: "Longueur pantalon", cat: "bas", mm: 1050, x: 56, y: 82 }
    ];

    const INITIAL_ORDERS = [
      { id: "CMD-1042", client: "Mariama Sow", phone: "+221 77 410 22 10", item: "Boubou brodé", step: 4, total: 85000, paid: 60000, dueDate: "28/12" },
      { id: "CMD-1051", client: "Fatou Diop", phone: "+221 77 520 19 84", item: "Robe de soirée", step: 0, total: 78000, paid: 50000, dueDate: "02/01" },
      { id: "CMD-1033", client: "Cheikh Ba", phone: "+221 78 102 44 09", item: "Chemise sur-mesure", step: 1, total: 35000, paid: 25000, dueDate: "24/12" },
      { id: "CMD-1038", client: "Ibrahima Ndiaye", phone: "+221 76 800 12 31", item: "Costume 2 pièces", step: 4, total: 110000, paid: 110000, dueDate: "20/12" }
    ];

    const INITIAL_PAYROLL = [
      { id: "t1", name: "Modou Fall", role: "Coupeur", fixed: 60000, fixedPaid: true, commissions: [{ code: "FICHE-0912", amount: 2500, paid: false }] },
      { id: "t2", name: "Aïssatou Sarr", role: "Couturière", fixed: 45000, fixedPaid: true, commissions: [{ code: "FICHE-0913", amount: 3000, paid: false }, { code: "PRIME-DEC", amount: 10000, paid: false }] }
    ];

    const STEPS = ["À Valider", "En Coupe", "En Couture", "Prête", "Livrée"];

    const defaultFabric = () => ({ color: null, pattern: "uni", photo: "", photoName: "", scale: 50, rot: 0, rough: 70, gloss: 15, relief: 30 });

    const defaultFit = () => ({ len: 0, width: 0, flare: 0, cint: 50, sleeve: 0 });

    const state = {
      tab: "mesures",
      morph: "femme",
      garment: "boubou",
      photoUrl: "",
      photoName: "",
      unit: "cm",
      measureCat: "all",
      focusMeasure: "poitrine",
      clientIdx: 0,
      customNames: {},
      measures: JSON.parse(JSON.stringify(INITIAL_MEASURES)),
      clientMeasures: {},
      fabric: defaultFabric(),
      fits: {},
      orders: JSON.parse(JSON.stringify(INITIAL_ORDERS)),
      selectedOrderId: "CMD-1042",
      payroll: JSON.parse(JSON.stringify(INITIAL_PAYROLL)),
      usedQrCodes: ["FICHE-0912", "FICHE-0913"],
      library: [],
      pose: "full",
      gradeIdx: 0,
      ease: 50,
      history: [],
      redo: []
    };

    const $ = (s) => document.querySelector(s);
    const curFit = () => (state.fits[state.garment] ||= defaultFit());
    const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const fmtF = (n) => `${(Number(n) || 0).toLocaleString("fr-FR")} F`;
    const fmtMeasure = (mm) => state.unit === "cm" ? `${(mm / 10).toFixed(1)} cm` : `${(mm / 25.4).toFixed(1)} in`;

    function toast(msg) {
      schedulePersist();
      const el = $("#toast");
      el.textContent = msg;
      el.classList.add("show");
      clearTimeout(toast._t);
      toast._t = setTimeout(() => el.classList.remove("show"), 1900);
    }

    function snapshot() {
      return JSON.stringify({
        morph: state.morph, garment: state.garment, photoUrl: state.photoUrl, photoName: state.photoName,
        pose: state.pose, gradeIdx: state.gradeIdx, ease: state.ease, clientIdx: state.clientIdx, fabric: state.fabric, fits: state.fits,
        measures: state.measures
      });
    }

    function commitHistory() {
      schedulePersist();
      state.history.push(snapshot());
      state.redo = [];
      updateHistoryButtons();
    }

    function applySnapshot(raw) {
      const s = JSON.parse(raw);
      Object.assign(state, s); state.clientMeasures[state.clientIdx] = state.measures;
      syncSide(); renderStagePhoto(true); renderProfile(); renderMeasures(); renderControls();
    }

    function updateHistoryButtons() {
      $("#btnUndo").disabled = state.history.length === 0;
      $("#btnRedo").disabled = state.redo.length === 0;
    }

    function rescan() {
      const sc = $("#scan");
      sc.classList.remove("go");
      void sc.offsetWidth;
      sc.classList.add("go");
    }

    function renderStagePhoto(withWipe = false) {
      const figs = $("#figs");
      const next = document.createElement("div");
      next.className = withWipe ? "fig in" : "fig";
      if (state.photoUrl) {
        next.innerHTML = `<img src="${state.photoUrl}" alt="Modèle importé" />`;
      } else {
        next.innerHTML = "";
      }
      figs.appendChild(next);
      if (withWipe) {
        rescan();
        next.addEventListener("animationend", () => {
          [...figs.querySelectorAll(".fig")].slice(0, -1).forEach((n) => n.remove());
          next.classList.remove("in");
        }, { once: true });
      } else {
        [...figs.querySelectorAll(".fig")].slice(0, -1).forEach((n) => n.remove());
      }

      $("#stageMeta").textContent = state.photoName
        ? `Modèle : ${state.photoName}`
        : `Catégorie : ${GARMENT_LABELS[state.garment]}`;

      const hs = $("#hotspots");
      hs.innerHTML = "";
      if (state.photoUrl) {
        (state.measures ?? []).forEach((m) => {
          const b = document.createElement("button");
          b.className = "hotspot";
          b.style.left = `${m.x}%`;
          b.style.top = `${m.y}%`;
          b.innerHTML = `<span class="tip">${esc(m.label)} · ${fmtMeasure(m.mm)}</span>`;
          b.onclick = () => { state.focusMeasure = m.id; switchTab("mesures"); openMeasureModal(m); };
          hs.appendChild(b);
        });
      }

      const easeFactor = state.photoUrl ? 1 + (state.ease - 50) / 50 * 0.08 : 1;
      document.documentElement.style.setProperty("--build", easeFactor.toFixed(3));
      $("#modelWrap").className = state.pose;
      window.Studio3D?.setMorph(state.morph);
      window.Studio3D?.setGarment(state.garment, state.ease, curFit());
      renderFitUI();
      $("#btnPose").textContent = `Pose : ${state.pose === "full" ? "Full" : state.pose === "mid" ? "Mid" : "Portrait"}`;
    }

    function renderProfile() {
      const c = CLIENTS[state.clientIdx] || CLIENTS[0];
      const name = state.customNames[state.clientIdx] || c.name;
      const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
      $("#avatarBox").innerHTML = state.photoUrl ? `<img src="${state.photoUrl}" alt="${esc(name)}" />` : initials;
      $("#clientName").textContent = name;
      $("#tailorName").textContent = `Tailleur : ${c.tailor}`;
      $("#clientCity").textContent = c.city;
      $("#clientTier").textContent = c.tier;
    }

    function renderMeasures() {
      const grid = $("#measureGrid");
      const list = (Array.isArray(state.measures) ? state.measures : []).filter(
        (m) => state.measureCat === "all" || m.cat === state.measureCat
      );
      grid.innerHTML = "";
      list.forEach((m) => {
        const card = document.createElement("button");
        card.className = `m-card ${state.focusMeasure === m.id ? "focus" : ""}`;
        card.innerHTML = `<div class="m-label">${esc(m.label)}</div><div class="m-val num">${fmtMeasure(m.mm)}</div>`;
        card.onclick = () => { state.focusMeasure = m.id; openMeasureModal(m); };
        grid.appendChild(card);
      });
      const laize = Math.max(90, Number($("#laizeInput").value) || 150);
      const ft = curFit(), baseM = (GARMENT_BASE_METERS[state.garment] || 2.0) + ft.len / 100 + ft.width / 100 * 0.4;
      const adj = (baseM * (150 / laize)).toFixed(2);
      $("#yardageText").textContent = `Calculateur : ≈ ${adj} m de tissu (laize ${laize} cm)`;
      window.Studio3D?.setMeasures(state.measures);
    }

    function getDebts() {
      return (Array.isArray(state.orders) ? state.orders : [])
        .map((o) => ({ ...o, remaining: Math.max(0, (o.total || 0) - (o.paid || 0)) }))
        .filter((o) => o.remaining > 0);
    }

    function renderOrders() {
      const orders = Array.isArray(state.orders) ? state.orders : [];
      $("#ordersCountLabel").textContent = `${orders.length} dossiers`;
      $("#badgeOrders").textContent = String(orders.length);
      $("#badgeOrders").classList.toggle("show", orders.length > 0);

      const list = $("#ordersList");
      list.innerHTML = "";
      orders.forEach((o) => {
        const rem = Math.max(0, o.total - o.paid);
        const btn = document.createElement("button");
        btn.className = "order-card";
        btn.innerHTML = `
          <div>
            <div style="font-weight:700;font-size:14px;">${esc(o.id)} · ${esc(o.client)}</div>
            <div style="font-size:12px;color:var(--ink-2);">${esc(o.item)} · Liv. ${o.dueDate}</div>
          </div>
          <div style="text-align:right;">
            <div class="status-pill">${STEPS[o.step] || "En cours"}</div>
            <div class="num" style="font-size:13px;font-weight:700;margin-top:4px;">${fmtF(rem)} dû</div>
          </div>`;
        btn.onclick = () => { state.selectedOrderId = o.id; renderOrders(); };
        list.appendChild(btn);
      });

      const current = orders.find((o) => o.id === state.selectedOrderId) || orders[0];
      const box = $("#orderDetailBox");
      if (!current) { box.innerHTML = ""; return; }
      const rem = Math.max(0, current.total - current.paid);
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>${esc(current.id)} — ${esc(current.client)}</strong>
          <span class="num" style="font-size:13px;color:#f7deb0;">Reste : ${fmtF(rem)}</span>
        </div>
        <div class="stepper">
          ${STEPS.map((st, idx) => `<button class="step-btn ${idx < current.step ? "done" : idx === current.step ? "now" : ""}" data-step="${idx}">${st}</button>`).join("")}
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--ink-2);" class="num">
          <span>Total : ${fmtF(current.total)}</span>
          <span>Versé : ${fmtF(current.paid)}</span>
        </div>
        <button class="btn-primary btn-paid" id="btnOpenPay">+ Encaisser un acompte / solde</button>
      `;
      box.querySelectorAll(".step-btn").forEach((sb) => {
        sb.onclick = () => { current.step = Number(sb.dataset.step); renderOrders(); toast(`Étape : ${STEPS[current.step]}`); };
      });
      $("#btnOpenPay").onclick = () => openPayModal(current.id);
      if (current.studio) {
        const st = current.studio;
        box.insertAdjacentHTML("beforeend", `<div style="display:flex;gap:10px;align-items:center;">${st.preview ? `<img src="${st.preview}" alt="Aperçu" style="width:64px;height:104px;object-fit:cover;border-radius:10px;" />` : ""}<div style="font-size:12px;color:var(--ink-2);line-height:1.5;">Studio : ${esc(GARMENT_LABELS[st.garment])} · ${esc(st.morph)}<br>Tissu : ${esc(st.fabric)}${current.notes ? `<br>Obs. : ${esc(current.notes)}` : ""}</div></div><button class="btn-secondary" id="btnReopen">Rouvrir dans le studio</button>`);
        $("#btnReopen").onclick = () => { commitHistory(); applySnapshot(st.snap); switchTab("mesures"); toast("Studio restauré"); };
      }
    }

    function renderDebts() {
      const debts = getDebts();
      const totalDue = debts.reduce((acc, d) => acc + d.remaining, 0);
      $("#totalDebtBadge").textContent = fmtF(totalDue);
      const list = $("#debtsList");
      list.innerHTML = debts.length ? "" : `<div class="box" style="text-align:center;color:var(--ink-2);">Aucune créance en cours.</div>`;
      debts.forEach((d) => {
        const card = document.createElement("div");
        card.className = "order-card";
        card.innerHTML = `
          <div><div style="font-weight:700;font-size:14px;">${esc(d.client)}</div><div style="font-size:12px;color:var(--ink-2);">${esc(d.item)} · ${esc(d.id)}</div></div>
          <div style="display:flex;align-items:center;gap:10px;"><span class="num" style="font-weight:700;">${fmtF(d.remaining)}</span><button class="btn-secondary">Relancer</button></div>`;
        card.querySelector("button").onclick = () => openReminderModal(d);
        list.appendChild(card);
      });
    }

    function renderPayroll() {
      const list = $("#payrollList");
      list.innerHTML = "";
      (state.payroll ?? []).forEach((t) => {
        const due = (t.commissions ?? []).filter((c) => !c.paid).reduce((s, c) => s + c.amount, 0);
        const card = document.createElement("div");
        card.className = "box";
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div><strong>${esc(t.name)}</strong> <span style="font-size:12px;color:var(--ink-3);">· ${esc(t.role)}</span></div>
            <span class="num" style="font-weight:700;color:#f7deb0;">${fmtF(due)} dû</span>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--ink-2);">
            <span>Fixe mensuel : ${fmtF(t.fixed)}</span>
            <span class="status-pill">${t.fixedPaid ? "Payé" : "À payer"}</span>
          </div>
          ${(t.commissions ?? []).map((c, i) => `
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;">
              <span>${esc(c.code)} · <strong class="num">${fmtF(c.amount)}</strong></span>
              <button class="btn-secondary ${c.paid ? "btn-paid" : ""}" data-ci="${i}">${c.paid ? "Payée ✓" : "Payer"}</button>
            </div>`).join("")}`;
        card.querySelectorAll("[data-ci]").forEach((btn) => {
          btn.onclick = () => { t.commissions[Number(btn.dataset.ci)].paid = !t.commissions[Number(btn.dataset.ci)].paid; renderPayroll(); toast("Paie mise à jour"); };
        });
        list.appendChild(card);
      });
    }

    function typeStory() {
      const c = CLIENTS[state.clientIdx] || CLIENTS[0];
      const name = state.customNames[state.clientIdx] || c.name;
      const modelLabel = state.photoName || GARMENT_LABELS[state.garment];
      const text = `${name} (${c.city}) — modèle référencé : ${modelLabel}. Suivi par ${c.tailor} en ${state.unit}, avec contrôle photo avant coupe et validation du solde en FCFA.`;
      const el = $("#storyText");
      el.innerHTML = `<span class="caret"></span>`;
      let i = 0;
      clearInterval(typeStory._t);
      typeStory._t = setInterval(() => {
        i += 2;
        el.innerHTML = `${esc(text.slice(0, i))}<span class="caret"></span>`;
        if (i >= text.length) clearInterval(typeStory._t);
      }, 22);
    }

    function renderControls() {
      renderFabricUI(); renderFitUI();
      $("#easeSlider").value = state.ease;
      $("#easeVal").textContent = `${state.ease}%`;
      const g = GRADES[state.gradeIdx] || GRADES[0];
      $("#grade").style.filter = g.filter;
      $("#tint").style.background = g.tint;
      $("#gradeSelect").value = String(state.gradeIdx);
      document.querySelectorAll(".swatch").forEach((sw, i) => sw.classList.toggle("on", i === state.gradeIdx));
    }

    function switchTab(tab) {
      state.tab = tab;
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
      document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${tab}`));
      const activeBtn = document.querySelector(`.tab-btn[data-tab="${tab}"]`);
      if (activeBtn) {
        $("#tabInd").style.left = `${activeBtn.offsetLeft}px`;
        $("#tabInd").style.width = `${activeBtn.offsetWidth}px`;
      }
      const isMesures = tab === "mesures";
      $("#side").classList.toggle("hidden-tab", !isMesures);
      $("#rand").classList.toggle("hidden-tab", !isMesures);
      if (tab === "commandes") renderOrders();
      if (tab === "creances") renderDebts();
      if (tab === "paie") renderPayroll();
      if (tab === "notes") typeStory();
    }

    function openSheet(html) { $("#sheetContent").innerHTML = html; $("#sheetBackdrop").classList.add("open"); }
    function closeSheet() { $("#sheetBackdrop").classList.remove("open"); }

    function openPayModal(orderId) {
      const o = state.orders.find((x) => x.id === orderId);
      if (!o) return;
      const rem = Math.max(0, o.total - o.paid);
      openSheet(`
        <div style="display:flex;justify-content:space-between;align-items:center;"><strong>Encaisser — ${esc(o.id)}</strong><button id="closeSheet">✕</button></div>
        <div style="font-size:13px;color:var(--ink-2);" class="num">Total : ${fmtF(o.total)} · Déjà versé : ${fmtF(o.paid)} · Reste : ${fmtF(rem)}</div>
        <input type="number" id="payAmount" value="${rem}" min="0" max="${rem}" />
        <button class="btn-primary btn-paid" id="confirmPay">Enregistrer le Paiement</button>
      `);
      $("#closeSheet").onclick = closeSheet;
      $("#confirmPay").onclick = () => {
        const val = Math.max(0, Math.min(rem, Number($("#payAmount").value) || 0));
        o.paid += val;
        closeSheet(); renderOrders(); renderDebts();
        toast(`Encaissement enregistré : ${fmtF(val)}`);
      };
    }

    function openReminderModal(debt) {
      const buildMsg = (tone) => tone === "vip"
        ? `Bonjour ${esc(debt.client)}, petit rappel doux de l'atelier SmartCouture pour ${esc(debt.item)} (${esc(debt.id)}) : solde restant de ${fmtF(debt.remaining)}.`
        : `Bonjour ${esc(debt.client)}, rappel SmartCouture : il reste ${fmtF(debt.remaining)} sur ${esc(debt.item)} (${esc(debt.id)}).`;
      openSheet(`
        <div style="display:flex;justify-content:space-between;align-items:center;"><strong>Relance WhatsApp — ${esc(debt.client)}</strong><button id="closeSheet">✕</button></div>
        <select id="toneSelect"><option value="normal" selected>Régulier</option><option value="vip">VIP chaleureux</option></select>
        <textarea id="msgBox" rows="4">${buildMsg("normal")}</textarea>
        <button class="btn-primary" id="copyMsg">Copier le message</button>
      `);
      $("#closeSheet").onclick = closeSheet;
      $("#toneSelect").onchange = (e) => { $("#msgBox").value = buildMsg(e.target.value); };
      $("#copyMsg").onclick = () => { navigator.clipboard?.writeText($("#msgBox").value).catch(() => {}); closeSheet(); toast("Message copié"); };
    }

    function openMeasureModal(m) {
      const currentVal = state.unit === "cm" ? (m.mm / 10).toFixed(1) : (m.mm / 25.4).toFixed(1);
      openSheet(`
        <div style="display:flex;justify-content:space-between;align-items:center;"><strong>${esc(m.label)} (${state.unit})</strong><button id="closeSheet">✕</button></div>
        <input type="number" step="0.1" id="mInput" value="${currentVal}" />
        <button class="btn-primary" id="saveM">Valider la mesure</button>
      `);
      $("#closeSheet").onclick = closeSheet;
      $("#saveM").onclick = () => {
        commitHistory();
        const v = Number($("#mInput").value) || 0;
        m.mm = state.unit === "cm" ? Math.round(v * 10) : Math.round(v * 25.4);
        closeSheet(); renderMeasures(); renderStagePhoto(true); toast(`${esc(m.label)} mis à jour`);
      };
    }

    // Photo import
    $("#btnImportPhoto").onclick = () => $("#photoInput").click();
    $("#photoInput").onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      commitHistory();
      state.photoUrl = await readImage(file, 1200);
      state.photoName = file.name.replace(/\.[^.]+$/, "");
      renderStagePhoto(true);
      renderProfile();
      toast(`Modèle importé : ${state.photoName}`);
      e.target.value = "";
    };
    $("#btnClearPhoto").onclick = () => {
      if (!state.photoUrl) return;
      commitHistory();
      state.photoUrl = "";
      state.photoName = "";
      renderStagePhoto(true);
      renderProfile();
      toast("Photo retirée");
    };

    const gSel = $("#gradeSelect");
    const swWrap = $("#swatches");
    GRADES.forEach((g, i) => {
      const opt = document.createElement("option");
      opt.value = String(i); opt.textContent = g.name;
      gSel.appendChild(opt);
      const sw = document.createElement("button");
      sw.className = `swatch ${i === 0 ? "on" : ""}`;
      sw.style.background = g.bg;
      sw.textContent = g.name.split(" ")[0];
      sw.onclick = () => { commitHistory(); state.gradeIdx = i; renderControls(); rescan(); };
      swWrap.appendChild(sw);
    });
    gSel.onchange = (e) => { commitHistory(); state.gradeIdx = Number(e.target.value); renderControls(); rescan(); };

    document.querySelectorAll(".tab-btn").forEach((b) => b.onclick = () => switchTab(b.dataset.tab));
    $("#unitSeg").querySelectorAll("button").forEach((b) => b.onclick = () => {
      state.unit = b.dataset.unit;
      $("#unitSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      renderMeasures(); renderStagePhoto(false);
    });
    $("#measureFilterChips").querySelectorAll("button").forEach((b) => b.onclick = () => {
      state.measureCat = b.dataset.cat;
      $("#measureFilterChips").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      renderMeasures();
    });
    $("#laizeInput").oninput = renderMeasures;

    $("#btnVoiceSim").onclick = () => {
      commitHistory();
      state.measures.forEach((m) => { m.mm += (Math.random() > 0.5 ? 5 : -5); });
      renderMeasures(); renderStagePhoto(true); toast("Mesures mises à jour par mémo vocal IA");
    };
    $("#btnCopyLink").onclick = () => { navigator.clipboard?.writeText("https://smartcouture.app/valider/dk-8492").catch(() => {}); toast("Lien client copié"); };

    document.querySelectorAll("[data-morph]").forEach((b) => b.onclick = () => {
      commitHistory(); state.morph = b.dataset.morph;
      document.querySelectorAll("[data-morph]").forEach((x) => x.classList.toggle("active", x === b));
      renderStagePhoto(true);
    });
    document.querySelectorAll("[data-garment]").forEach((b) => b.onclick = () => {
      commitHistory(); state.garment = b.dataset.garment;
      document.querySelectorAll("[data-garment]").forEach((x) => x.classList.toggle("active", x === b));
      renderStagePhoto(true); renderMeasures();
    });

    $("#btnShuffle").onclick = function () {
      commitHistory();
      this.style.transform = `rotate(${Number(this.dataset.rot || 0) + 180}deg)`;
      this.dataset.rot = String(Number(this.dataset.rot || 0) + 180);
      state.clientMeasures[state.clientIdx] = state.measures;
      state.clientIdx = (state.clientIdx + 1) % CLIENTS.length;
      state.measures = state.clientMeasures[state.clientIdx] || JSON.parse(JSON.stringify(INITIAL_MEASURES));
      renderMeasures();
      renderProfile(); renderStagePhoto(true); toast("Client changé");
    };

    $("#btnEditName").onclick = () => {
      const el = $("#clientName");
      const editing = el.contentEditable === "true";
      if (!editing) { el.contentEditable = "true"; el.classList.add("editing"); el.focus(); }
      else {
        el.contentEditable = "false"; el.classList.remove("editing");
        state.customNames[state.clientIdx] = el.textContent.trim() || CLIENTS[state.clientIdx].name;
        renderProfile(); toast("Nom mis à jour");
      }
    };

    $("#btnQrScan").onclick = () => {
      const code = `FICHE-${Math.floor(1000 + Math.random() * 8999)}`;
      state.usedQrCodes.push(code);
      state.payroll[0].commissions.push({ code, amount: 3500, paid: false });
      renderPayroll(); toast(`QR validé : +3 500 F pour Modou Fall`);
    };

    $("#btnRewriteStory").onclick = typeStory;

    $("#btnUndo").onclick = () => {
      if (!state.history.length) return;
      state.redo.push(snapshot()); applySnapshot(state.history.pop()); updateHistoryButtons(); toast("Annulé");
    };
    $("#btnRedo").onclick = () => {
      if (!state.redo.length) return;
      state.history.push(snapshot()); applySnapshot(state.redo.pop()); updateHistoryButtons(); toast("Rétabli");
    };
    $("#btnPose").onclick = () => {
      commitHistory();
      const order = ["full", "mid", "portrait"];
      state.pose = order[(order.indexOf(state.pose) + 1) % order.length];
      renderStagePhoto(false);
    };
    $("#btnReset").onclick = () => {
      commitHistory();
      state.morph = "femme"; state.garment = "boubou"; state.pose = "full";
      state.gradeIdx = 0; state.ease = 50; state.clientIdx = 0;
      state.measures = JSON.parse(JSON.stringify(INITIAL_MEASURES)); state.fabric = defaultFabric(); state.fits = {};
      renderProfile(); renderStagePhoto(true); renderMeasures(); renderControls(); toast("Réinitialisé");
    };

    $("#easeSlider").oninput = (e) => { state.ease = Number(e.target.value); renderStagePhoto(false); $("#easeVal").textContent = `${state.ease}%`; };
    $("#easeSlider").onchange = () => { commitHistory(); rescan(); };

    $("#rand").onclick = () => {
      commitHistory();
      const icon = $("#randIcon");
      icon.style.transition = "transform .8s ease"; icon.style.transform = "rotate(360deg)";
      setTimeout(() => { icon.style.transition = "none"; icon.style.transform = "rotate(0deg)"; }, 820);
      const garments = Object.keys(GARMENT_LABELS);
      state.garment = garments[Math.floor(Math.random() * garments.length)];
      state.gradeIdx = Math.floor(Math.random() * 4);
      state.ease = 25 + Math.floor(Math.random() * 55);
      renderControls(); renderStagePhoto(true); renderMeasures(); toast("Démo aléatoire chargée");
    };

    $("#btnMore").onclick = (e) => { e.stopPropagation(); $("#moreMenu").classList.toggle("open"); };
    document.querySelectorAll("#moreMenu .menu-item[data-toast]").forEach((b) => {
      b.onclick = () => { $("#moreMenu").classList.remove("open"); toast(b.dataset.toast); };
    });
    $("#menuDup").onclick = () => { $("#moreMenu").classList.remove("open"); saveToLibrary("Copie fiche"); };

    function saveToLibrary(labelOverride) {
      const lib = $("#lib"); lib.classList.add("open");
      const btn = $("#saveBtn"); const rect = btn.getBoundingClientRect();
      const flyer = document.createElement("div");
      flyer.className = "flyer"; flyer.textContent = (state.photoName || state.garment).toUpperCase();
      flyer.style.left = `${rect.left + rect.width / 2 - 46}px`; flyer.style.top = `${rect.top - 120}px`;
      document.body.appendChild(flyer);
      requestAnimationFrame(() => {
        const libRect = lib.getBoundingClientRect();
        flyer.style.left = `${libRect.left + 40}px`; flyer.style.top = `${libRect.top + 38}px`;
        flyer.style.transform = "scale(.65)"; flyer.style.opacity = ".2";
      });
      setTimeout(() => {
        flyer.remove();
        const name = state.customNames[state.clientIdx] || CLIENTS[state.clientIdx].name;
        state.library.unshift({
          label: labelOverride || `${name.split(" ")[0]} · ${state.photoName || GARMENT_LABELS[state.garment]}`,
          photo: state.photoUrl, snap: snapshot(), preview: window.Studio3D?.capture() || ""
        });
        renderLibrary(); $("#badgeLib").classList.add("bump"); setTimeout(() => $("#badgeLib").classList.remove("bump"), 420);
        toast("Fiche enregistrée dans les archives");
      }, 820);
    }

    $("#saveBtn").onclick = () => { const sh = $("#saveShine"); sh.classList.remove("go"); void sh.offsetWidth; sh.classList.add("go"); saveToLibrary(); };
    $("#btnLib").onclick = (e) => { e.stopPropagation(); $("#lib").classList.toggle("open"); };
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#moreMenu") && !e.target.closest("#btnMore")) $("#moreMenu").classList.remove("open");
      if (!e.target.closest("#lib") && !e.target.closest("#btnLib") && !e.target.closest("#save")) $("#lib").classList.remove("open");
    });
    $("#sheetBackdrop").onclick = (e) => { if (e.target === $("#sheetBackdrop")) closeSheet(); };

    window.addEventListener("pointermove", (e) => {
      const x = e.clientX / innerWidth - 0.5;
      const y = e.clientY / innerHeight - 0.5;
      document.documentElement.style.setProperty("--bx", `${(-x * 22).toFixed(1)}px`);
      document.documentElement.style.setProperty("--by", `${(-y * 12).toFixed(1)}px`);
      document.documentElement.style.setProperty("--mx", `${(x * 10).toFixed(1)}px`);
    });

    function fitStage() {
      const s = Math.min(innerWidth / 1600, innerHeight / 900);
      document.documentElement.style.setProperty("--s", String(s));
      switchTab(state.tab);
    }
    window.addEventListener("resize", fitStage);
    window.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) $("#btnRedo").click(); else $("#btnUndo").click();
      }
    });

    // Tissu & motifs
    const FAB_COLORS = ["#6E2C23", "#C59B4E", "#e8e4da", "#1f1f1f", "#2c4a7a", "#556b2f", "#7a3b69", "#c0392b", "#0f766e", "#d9a441"];
    const FAB_PATTERNS = [["uni", "Uni"], ["rayures", "Rayures"], ["pois", "Pois"], ["carreaux", "Carreaux"], ["wax", "Wax"], ["photo", "Photo"]];
    const FAB_SLIDERS = [["scale", "Échelle du motif", 10, 200], ["rot", "Orientation (°)", 0, 360], ["rough", "Rugosité", 0, 100], ["gloss", "Brillance", 0, 100], ["relief", "Relief", 0, 100]];
    const fabInput = Object.assign(document.createElement("input"), { type: "file", accept: "image/*", style: "display:none" });
    document.body.appendChild(fabInput);

    function fabricEdit(fn) {
      if (!fabricEdit.open) { commitHistory(); fabricEdit.open = true; }
      clearTimeout(fabricEdit.t); fabricEdit.t = setTimeout(() => (fabricEdit.open = false), 700);
      fn(state.fabric); renderFabricUI(); schedulePersist();
    }
    function renderFabricUI() {
      const f = state.fabric; if (!f || !$("#fabPalette")) return;
      $("#fabColor").value = f.color || "#888888";
      document.querySelectorAll("#fabPalette .fsw").forEach((b) => b.classList.toggle("on", b.dataset.c === f.color && f.pattern !== "photo"));
      document.querySelectorAll("#fabPatterns .chip").forEach((b) => b.classList.toggle("on", b.dataset.p === f.pattern));
      FAB_SLIDERS.forEach(([k]) => { $(`#fs-${k}`).value = f[k]; $(`#fv-${k}`).textContent = f[k]; });
      $("#fabName").textContent = f.pattern === "photo" && f.photoName ? f.photoName : (FAB_PATTERNS.find((p) => p[0] === f.pattern) || [])[1] || "";
      window.Studio3D?.setFabric(f);
    }
    FAB_COLORS.forEach((c) => {
      const b = document.createElement("button"); b.className = "fsw"; b.dataset.c = c; b.style.background = c;
      b.onclick = () => fabricEdit((f) => { f.color = c; if (f.pattern === "photo") f.pattern = "uni"; });
      $("#fabPalette").appendChild(b);
    });
    FAB_PATTERNS.forEach(([p, label]) => {
      const b = document.createElement("button"); b.className = "chip"; b.dataset.p = p; b.textContent = label;
      b.onclick = () => { if (p === "photo" && !state.fabric.photo) fabInput.click(); else fabricEdit((f) => { f.pattern = p; }); };
      $("#fabPatterns").appendChild(b);
    });
    FAB_SLIDERS.forEach(([k, label, min, max]) => {
      const row = document.createElement("div");
      row.innerHTML = `<div class="frow"><span>${label}</span><span class="num" id="fv-${k}"></span></div><input type="range" id="fs-${k}" min="${min}" max="${max}" />`;
      row.querySelector("input").oninput = (e) => fabricEdit((f) => { f[k] = Number(e.target.value); });
      $("#fabSliders").appendChild(row);
    });
    $("#fabColor").oninput = (e) => fabricEdit((f) => { f.color = e.target.value; if (f.pattern === "photo") f.pattern = "uni"; });
    $("#fabPhoto").onclick = () => fabInput.click();
    fabInput.onchange = async (e) => {
      const file = e.target.files?.[0]; if (!file) return;
      const url = await readImage(file, 1024);
      fabricEdit((f) => { f.photo = url; f.photoName = file.name.replace(/\.[^.]+$/, ""); f.pattern = "photo"; });
      toast("Tissu importé"); e.target.value = "";
    };

    // Ajustement du vêtement (par modèle)
    const FIT_SLIDERS = [["len", "Longueur (cm)", -20, 25], ["width", "Largeur / aisance (cm)", -3, 8], ["flare", "Évasement / tombé", -50, 50], ["cint", "Cintrage de la taille", 0, 100], ["sleeve", "Manches (cm)", -20, 10]];
    function fitEdit(fn) {
      if (!fitEdit.open) { commitHistory(); fitEdit.open = true; }
      clearTimeout(fitEdit.t); fitEdit.t = setTimeout(() => (fitEdit.open = false), 700);
      fn(curFit()); renderStagePhoto(false); renderMeasures(); schedulePersist();
    }
    function renderFitUI() {
      if (!$("#fitSliders")) return;
      const f = curFit(), g = state.garment;
      FIT_SLIDERS.forEach(([k]) => {
        $(`#ft-${k}`).value = f[k]; $(`#fw-${k}`).textContent = f[k];
        $(`#ft-${k}`).disabled = (k === "sleeve" && (g === "pantalon" || g === "robe")) || (k === "cint" && g === "pantalon");
      });
      $("#fitName").textContent = GARMENT_LABELS[g];
    }
    FIT_SLIDERS.forEach(([k, label, min, max]) => {
      const row = document.createElement("div");
      row.innerHTML = `<div class="frow"><span>${label}</span><span class="num" id="fw-${k}"></span></div><input type="range" id="ft-${k}" min="${min}" max="${max}" />`;
      row.querySelector("input").oninput = (e) => fitEdit((f) => { f[k] = Number(e.target.value); });
      $("#fitSliders").appendChild(row);
    });
    $("#fitReset").onclick = () => { commitHistory(); state.fits[state.garment] = defaultFit(); renderStagePhoto(false); renderMeasures(); toast("Ajustement réinitialisé"); };
    $("#fitExport").onclick = () => { window.Studio3D?.exportGLB(); toast("Export GLB du mannequin"); };

    const favCount = CLIENTS.filter((c) => c.fav).length;
    $("#badgeFav").textContent = String(favCount);
    $("#badgeFav").classList.toggle("show", favCount > 0);
    renderProfile(); renderStagePhoto(false); renderMeasures(); renderOrders(); renderDebts(); renderPayroll(); renderControls(); fitStage();

    /* ===== Étape 7 : sauvegarde durable, commandes studio, archives ===== */
    const readImage = (file, max) => new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.85));
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
    const DB = {
      open: () => new Promise((res, rej) => { const r = indexedDB.open("smartcouture", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }),
      async get(k) { const db = await this.open(); return new Promise((res, rej) => { const q = db.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
      async set(k, v) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
    };
    const PERSIST_KEYS = ["customNames", "clientMeasures", "orders", "payroll", "usedQrCodes", "library", "fits", "fabric", "photoUrl", "photoName", "clientIdx", "morph", "garment", "ease", "gradeIdx", "unit", "measures", "selectedOrderId"];
    function schedulePersist() {
      clearTimeout(window._pt);
      window._pt = setTimeout(async () => {
        try {
          state.clientMeasures[state.clientIdx] = state.measures;
          const o = {}; PERSIST_KEYS.forEach((k) => (o[k] = state[k]));
          await DB.set("state", o);
        } catch (e) { console.error(e); if (!schedulePersist.warned) { schedulePersist.warned = true; toast("Sauvegarde locale indisponible"); } }
      }, 800);
    }
    function syncSide() {
      document.querySelectorAll("[data-morph]").forEach((x) => x.classList.toggle("active", x.dataset.morph === state.morph));
      document.querySelectorAll("[data-garment]").forEach((x) => x.classList.toggle("active", x.dataset.garment === state.garment));
      document.querySelectorAll("#unitSeg button").forEach((x) => x.classList.toggle("on", x.dataset.unit === state.unit));
    }
    function renderLibrary() {
      const n = state.library.length;
      $("#badgeLib").textContent = String(n); $("#badgeLib").classList.toggle("show", n > 0);
      $("#libCount").textContent = `${n} fiches`;
      $("#libRow").innerHTML = state.library.map((it, i) => `<button class="lib-card" data-i="${i}">${it.preview || it.photo ? `<img src="${it.preview || it.photo}" alt="${esc(it.label)}" />` : `<div style="height:66px;display:flex;align-items:center;justify-content:center;background:rgba(110,44,35,.35);">✦</div>`}<span>${esc(it.label)}</span></button>`).join("");
      $("#libRow").querySelectorAll(".lib-card").forEach((b) => b.onclick = () => {
        const it = state.library[Number(b.dataset.i)];
        if (!it?.snap) return toast("Archive sans données studio");
        commitHistory(); applySnapshot(it.snap); toast("Fiche rouverte dans le studio");
      });
    }
    function describeFabric() {
      const f = state.fabric;
      return f.pattern === "photo" ? `photo ${f.photoName || ""}`.trim() : `${f.pattern}${f.color ? " " + f.color : ""}`;
    }
    function openNewOrderModal() {
      const name = state.customNames[state.clientIdx] || CLIENTS[state.clientIdx].name;
      const due = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
      openSheet(`
        <div style="display:flex;justify-content:space-between;align-items:center;"><strong>Nouvelle commande — ${esc(name)}</strong><button id="closeSheet">✕</button></div>
        <div style="font-size:12px;color:var(--ink-2);">${esc(GARMENT_LABELS[state.garment])} · ${esc(state.morph)} · le studio 3D sera joint à la commande</div>
        <input id="noItem" value="${esc(GARMENT_LABELS[state.garment])}" placeholder="Intitulé" />
        <input id="noPhone" placeholder="Téléphone client" />
        <div style="display:flex;gap:8px;"><input type="number" id="noTotal" placeholder="Prix (F)" min="0" /><input type="number" id="noPaid" placeholder="Acompte (F)" min="0" /></div>
        <input type="date" id="noDue" value="${due}" />
        <textarea id="noNotes" rows="3" placeholder="Observations du tailleur"></textarea>
        <button class="btn-primary" id="noSave">Créer la commande</button>`);
      $("#closeSheet").onclick = closeSheet;
      $("#noSave").onclick = () => {
        const total = Math.max(0, Number($("#noTotal").value) || 0);
        if (!total) return toast("Indique le prix de la commande");
        const paid = Math.min(total, Math.max(0, Number($("#noPaid").value) || 0));
        const n = Math.max(1000, ...state.orders.map((o) => Number(String(o.id).replace(/\D/g, "")) || 0)) + 1;
        const [y, m, d] = ($("#noDue").value || due).split("-");
        const order = { id: `CMD-${n}`, client: name, clientIdx: state.clientIdx, phone: $("#noPhone").value.trim(), item: $("#noItem").value.trim() || GARMENT_LABELS[state.garment], step: 0, total, paid, dueDate: `${d}/${m}`, notes: $("#noNotes").value.trim(),
          studio: { snap: snapshot(), preview: window.Studio3D?.capture() || "", garment: state.garment, morph: state.morph, fabric: describeFabric() } };
        state.orders.unshift(order); state.selectedOrderId = order.id;
        closeSheet(); renderOrders(); renderDebts(); switchTab("commandes"); toast(`Commande ${order.id} créée`);
      };
    }
    $("#btnNewOrder").onclick = openNewOrderModal;

    (async () => {
      try {
        const saved = await DB.get("state"); if (!saved) return;
        Object.assign(state, saved); state.history = []; state.redo = [];
        state.clientMeasures[state.clientIdx] = state.measures;
        syncSide(); renderProfile(); renderStagePhoto(false); renderMeasures(); renderOrders(); renderDebts(); renderPayroll(); renderControls(); renderLibrary(); updateHistoryButtons();
      } catch (e) { console.error(e); }
    })();
