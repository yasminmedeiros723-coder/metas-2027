(function () {
  "use strict";
  const C = window.CONFIG, LS = "metas2027:" + C.id, SEEN = LS + ":vistos";
  const $ = id => document.getElementById(id);
  let data = {}, mode = "carregando", col = null, dl = null, idb = null;
  let tab = "inicio", sheet = null, selDay = null, calMonth = null, cmp = {}, installEvt = null;
  const standalone = !window.claude;
  const START = "2027-01-01", waiting = () => today() < START;

  /* ---------- utilidades ---------- */
  function el(t, p, ...k) {
    const svg = /^(svg|path|circle|rect|polyline|line|g|text|defs|linearGradient|stop)$/.test(t);
    const n = svg ? document.createElementNS("http://www.w3.org/2000/svg", t) : document.createElement(t);
    for (const [a, v] of Object.entries(p || {})) {
      if (a.startsWith("on")) n.addEventListener(a.slice(2), v);
      else if (v !== false && v != null) n.setAttribute(a, v === true ? "" : v);
    }
    k.flat(3).forEach(c => c != null && c !== false && n.append(c.nodeType ? c : String(c)));
    return n;
  }
  const h = (cls, ...k) => el("div", { class: cls }, ...k);
  const W = k => (C.words && C.words[k]) || k;
  const pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const today = () => iso(new Date());
  const day = s => new Date(s + "T12:00:00");
  const add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
  const br = s => s.split("-").reverse().join("/");
  const short = s => s.slice(8) + "/" + s.slice(5, 7);
  const num = n => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  const pct = v => Math.round(Math.max(0, Math.min(1, v)) * 100);
  const MESES = "Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez".split(" ");

  const PATHS = {
    home: "M4 11 12 4l8 7M6 10v10h12V10", habit: "M5 5h14v15H5zM5 9h14M9 3v4M15 3v4M9 14l2 2 4-4",
    chart: "M4 20V4M4 20h16M7 15l4-4 3 3 5-7", target: "M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M12 11.5v1",
    medal: "M12 9a6 6 0 1 0 .01 0M9 3l3 6 3-6M12 13v4", plus: "M12 5v14M5 12h14", x: "M6 6l12 12M18 6 6 18",
    lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3", check: "M5 12l5 5 9-10", star: "M12 4l2.4 5 5.4.7-4 3.800 1 5.500-4.800-2.700-4.800 2.700 1-5.500-4-3.800 5.400-.7z",
    gear: "M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4", camera: "M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 .01 0",
    flame: "M12 3c1 4 6 5 6 11a6 6 0 0 1-12 0c0-3 2-4 2-6 2 1 3 2 3 4 1-2 2-5 1-9z", left: "M14 6l-6 6 6 6", right: "M10 6l6 6-6 6", cal: "M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17h.01M12 17h.01"
  };
  const icon = n => el("svg", { viewBox: "0 0 24 24", class: "ico", "aria-hidden": "true" }, el("path", { d: PATHS[n] }));
  const btn = (cls, fn, ...k) => el("button", { type: "button", class: cls, onclick: fn }, ...k);

  /* ---------- armazenamento (mesmas chaves da versão anterior) ---------- */
  const note = t => { const n = $("note"); n.textContent = t || ""; n.hidden = !t; };
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const store = m => idb.transaction("docs", m).objectStore("docs");

  async function openLocal() {
    if (standalone && window.indexedDB) {
      try {
        const o = indexedDB.open(LS, 1);
        o.onupgradeneeded = () => o.result.createObjectStore("docs");
        idb = await req(o);
        const s = store("readonly"), [keys, vals] = await Promise.all([req(s.getAllKeys()), req(s.getAll())]);
        data = {}; keys.forEach((k, i) => data[k] = vals[i]);
        if (!keys.length) { const old = lsGet(LS) || {}; for (const k in old) await persist(k, data[k] = old[k]); }
        mode = "idb";
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
        return;
      } catch (e) { idb = null; }
    }
    mode = "local"; data = lsGet(LS) || {};
  }
  async function persist(id, doc) {
    if (mode === "db") return doc ? col.doc(id).set(doc) : col.doc(id).delete();
    if (idb) return req(doc ? store("readwrite").put(doc, id) : store("readwrite").delete(id));
    localStorage.setItem(LS, JSON.stringify(data));
  }
  async function write(id, doc) {
    const before = data[id];
    if (doc) data[id] = doc; else delete data[id];
    render();
    try { await persist(id, doc); }
    catch (e) {
      if (before) data[id] = before; else delete data[id];
      render(); note("Não consegui salvar. Verifique a internet ou o espaço do aparelho e tente de novo.");
      throw e;
    }
  }
  const save = (id, doc) => write(id, doc).catch(() => {});

  async function boot() {
    render();
    const done = () => { if (mode === "local" || mode === "idb") note(standalone ? "" : "Salvando só neste aparelho. Faça backup com frequência."); render(); celebrate(true); };
    try {
      if (!standalone) {
        const [db, user, d] = await Promise.all(["db", "user", "downloads"].map(n => window.claude.use(n)));
        dl = d;
        const id = user ? await user.id() : null;
        if (db && id && !(user.can && await user.can("data.write") === false)) {
          col = db.collection("data/users/" + id);
          const slow = setTimeout(() => note("Ainda não consegui carregar seus registros. Verifique a internet."), 10000);
          let first = true;
          col.onSnapshot(s => {
            if (first && s.metadata.fromCache && s.empty) return;
            clearTimeout(slow);
            const n = {}; s.docs.forEach(x => n[x.id] = x.data());
            data = n; mode = "db"; note(""); render(); celebrate(first); first = false;
          }, () => { clearTimeout(slow); if (mode !== "db") openLocal().then(done); else note("Perdi a conexão com os dados. Feche e abra o app."); });
          return;
        }
      }
    } catch (e) { /* cai para o armazenamento do aparelho */ }
    await openLocal(); done();
  }
  const ready = () => mode !== "carregando";

  /* ---------- consultas ---------- */
  const allEntries = t => Object.entries(data).filter(([, d]) => d.t === t).map(([id, d]) => ({ ...d, id }))
    .sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
  const entries = t => allEntries(t).filter(e => e.date >= START);
  /* etapas (s_) podem ser planejadas antes; o restante só vale se marcado a partir do início */
  const checked = k => { const d = data["c_" + k]; return !!(d && d.v && (k.startsWith("s_") || d.date >= START)); };
  const habitDays = k => {
    const out = new Set();
    for (const [id, d] of Object.entries(data))
      if (d.t === "hab") for (const [dd, a] of Object.entries(d.days || {})) { const date = id.slice(2) + "-" + dd; if (date >= START && a.includes(k)) out.add(date); }
    return out;
  };
  function toggleHabit(k, date) {
    if (!ready() || date > today() || date < START) return;
    const id = "h_" + date.slice(0, 7), dd = date.slice(8), days = (data[id] && data[id].days) || {};
    const s = new Set(days[dd] || []);
    s.has(k) ? s.delete(k) : s.add(k);
    save(id, { t: "hab", days: { ...days, [dd]: [...s] } });
  }
  function streak(set) {
    let cur = 0, d = set.has(today()) ? today() : add(today(), -1);
    while (set.has(d)) { cur++; d = add(d, -1); }
    let best = 0, run = 0, prev = null;
    [...set].sort().forEach(x => { run = prev && add(prev, 1) === x ? run + 1 : 1; best = Math.max(best, run); prev = x; });
    return { cur, best };
  }
  function consistency(set) {
    if (!set.size) return null;
    const first = [...set].sort()[0], span = Math.min(30, Math.round((day(today()) - day(first)) / 864e5) + 1);
    let n = 0; for (let i = 0; i < span; i++) if (set.has(add(today(), -i))) n++;
    return n / span;
  }
  const weighs = () => entries("peso").reverse();
  /* peso inicial informado à mão; sem ele, vale a primeira pesagem */
  const initial = () => data.peso_inicial && data.peso_inicial.kg > 0 ? data.peso_inicial.kg : null;
  const startW = () => initial() || (weighs()[0] || {}).peso || null;
  function lost() {
    const l = weighs(); if (!l.length) return 0;
    return Math.max(0, Math.round((startW() - Math.min(...l.map(e => e.peso))) * 10) / 10);
  }
  const startForms = {};
  function startField(where) {
    if (!startForms[where]) {
      const inp = el("input", { type: "text", inputmode: "decimal", id: "ini_" + where, placeholder: "Ex.: 80,5", maxlength: 6 });
      const msg = el("p", { class: "hint", role: "status" });
      const f = el("form", { class: "field" }, el("label", { for: "ini_" + where }, "Peso inicial (kg)"),
        h("addstep", inp, el("button", { type: "submit", class: "pill" }, "Salvar")), msg);
      f.addEventListener("submit", ev => {
        ev.preventDefault(); if (!ready()) return;
        const raw = inp.value.trim().replace(",", "."), kg = Number(raw);
        if (raw && !(kg >= 30 && kg <= 300)) { msg.textContent = "Digite um peso entre 30 e 300 kg."; return; }
        msg.textContent = raw ? "Peso inicial salvo." : "Sem peso inicial: vale a primeira pesagem.";
        inp.blur(); save("peso_inicial", raw ? { t: "ini", kg, date: today() } : null);
      });
      startForms[where] = { f, inp };
    }
    const { f, inp } = startForms[where];
    if (document.activeElement !== inp) inp.value = initial() ? String(initial()).replace(".", ",") : "";
    return f;
  }
  const api = { entries, checked, lost, startW };

  /* ---------- metas ---------- */
  const meta = id => data["m_" + id] || { t: "meta", passos: [] };
  const setMeta = (id, patch) => save("m_" + id, { ...meta(id), ...patch, t: "meta" });
  function goalInfo(g) {
    const m = meta(g.id), steps = [...(g.steps || []).map((s, i) => ({ label: s, key: "s_" + g.id + "_" + i, on: checked("s_" + g.id + "_" + i) })),
      ...(m.passos || []).map((p, i) => ({ label: p.n, own: i, on: p.ok }))];
    const months = g.months ? MESES.filter((x, i) => checked(g.months.key + (i + 1))).length : 0;
    let p = 0, text;
    if (g.auto) { const [v, max, unit, msg] = g.auto(api); p = max > 0 ? v / max : 0; text = msg || num(v) + " de " + num(max) + " " + unit; }
    else if (g.months) { p = months / 12; text = months + " de 12 meses"; }
    else if (steps.length) { const n = steps.filter(s => s.on).length; p = n / steps.length; text = n + " de " + steps.length + " etapas"; }
    else text = "Sem etapas ainda";
    if (checked(g.id)) p = 1;
    p = Math.min(1, p);
    const late = p < 1 && m.prazo && m.prazo < today();
    return { p, text, steps, months, late, prazo: m.prazo, prio: m.prio != null ? m.prio : !!g.prio,
      status: p >= 1 ? "Concluída" : late ? "Prazo vencido" : p > 0 ? "Em andamento" : "A começar" };
  }
  const goals = () => C.goals.filter(g => !meta(g.id).gone);
  const yearProgress = () => goals().reduce((a, g) => a + goalInfo(g).p, 0) / Math.max(1, goals().length);

  /* ---------- componentes ---------- */
  function ring(v, size, label) {
    const r = 52, c = 2 * Math.PI * r;
    return h("ring", el("svg", { viewBox: "0 0 120 120", width: size, height: size, role: "img", "aria-label": label + ": " + pct(v) + "%" },
      el("circle", { cx: 60, cy: 60, r, class: "ring-bg" }),
      el("circle", { cx: 60, cy: 60, r, class: "ring-fg", "stroke-dasharray": c, "stroke-dashoffset": c * (1 - v), transform: "rotate(-90 60 60)" })),
      h("ring-n", el("b", null, pct(v) + "%"), el("small", null, label)));
  }
  const bar = v => h("track", el("i", { style: "width:" + pct(v) + "%" }));
  const coverDoc = slot => { const d = data["cover_" + slot]; return d && safeImg(d.foto); };
  const safeImg = s => typeof s === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(s) ? s : null;
  function art(slot, kind) {
    const own = coverDoc(slot);
    return own ? el("img", { class: "art", src: own, alt: "" }) : h("art art-" + kind, C.art(kind, el));
  }
  let pickSlot = null;
  const picker = el("input", { type: "file", accept: "image/*", hidden: true, id: "picker" });
  picker.addEventListener("change", () => { setCover(pickSlot, picker); });
  document.body.append(picker);
  /* câmera: capture abre a câmera direto; sem ele abre a galeria */
  const shooter = el("input", { type: "file", accept: "image/*", capture: "environment", hidden: true, id: "shooter" });
  shooter.addEventListener("change", () => { setCover(pickSlot, shooter); });
  const chooser = el("dialog", { class: "chooser", "aria-label": "Trocar a foto" },
    el("button", { type: "button", class: "cta", id: "ch_cam", onclick: () => { chooser.close(); shooter.click(); } }, "Tirar foto"),
    el("button", { type: "button", class: "pill wide", id: "ch_gal", onclick: () => { chooser.close(); picker.click(); } }, "Escolher da galeria"),
    el("button", { type: "button", class: "link", onclick: () => chooser.close() }, "Cancelar"));
  document.body.append(shooter, chooser);
  function pick(slot) { if (!ready()) return; pickSlot = slot; chooser.showModal(); }
  function photoInput(id) {
    const gal = el("input", { type: "file", accept: "image/*", id, hidden: true });
    const cam = el("input", { type: "file", accept: "image/*", capture: "environment", id: id + "_cam", hidden: true });
    const prev = el("img", { class: "preview", alt: "Foto escolhida", hidden: true });
    let file = null;
    const set = f => { file = f || null; if (prev.src) URL.revokeObjectURL(prev.src); if (file) prev.src = URL.createObjectURL(file); else prev.removeAttribute("src"); prev.hidden = !file; };
    [gal, cam].forEach(i => i.addEventListener("change", () => { if (i.files[0]) set(i.files[0]); i.value = ""; }));
    return { id, get file() { return file; }, set value(v) { if (!v) set(null); },
      node: el("div", null, h("actions", btn("pill", () => cam.click(), icon("camera"), "Tirar foto"), btn("pill", () => gal.click(), "Escolher da galeria")), gal, cam, prev) };
  }
  function editable(cls, slot, name, node) {
    return h("slot " + cls, node,
      el("button", { type: "button", class: "edit", id: "ed_" + cls + "_" + slot, "data-slot": slot, "aria-label": "Trocar a foto: " + name, onclick: () => pick(slot) }, icon("camera")),
      coverDoc(slot) ? el("button", { type: "button", class: "edit undo", "aria-label": "Voltar para a ilustração: " + name, onclick: () => save("cover_" + slot, null) }, icon("x")) : null);
  }
  const head = (title, sub) => h("head", el("h2", null, title), sub ? el("p", null, sub) : null);
  const empty = (text, label, fn) => h("empty", el("p", null, text), label ? btn("pill", fn, label) : null);

  function goalCard(g, big) {
    const i = goalInfo(g);
    return editable("card", g.id, g.title, btn("goal" + (big ? " big" : "") + (i.p >= 1 ? " done" : ""), () => openSheet({ kind: "goal", id: g.id }),
      art(g.id, g.art),
      h("goal-body", el("span", { class: "status" + (i.late ? " late" : "") }, i.status), el("strong", null, g.title),
        bar(i.p), el("small", null, i.text + (i.prazo ? ", até " + br(i.prazo) : "")))));
  }

  function habitRow(hb) {
    const set = habitDays(hb.k), on = set.has(today()), s = streak(set);
    return el("button", { type: "button", class: "habit" + (on ? " on" : ""), "aria-pressed": String(on), id: "hb_" + hb.k, disabled: waiting(), onclick: () => toggleHabit(hb.k, today()) },
      h("habit-mark", on ? icon("check") : null),
      h("habit-txt", el("strong", null, hb.label), el("small", null, s.cur ? s.cur + (s.cur === 1 ? " dia seguido" : " dias seguidos") : waiting() ? "Começa em 01/01" : "Toque para registrar")),
      h("habit-flame", icon("flame"), el("b", null, s.cur)));
  }

  function rewards() { return C.rewards(api); }
  function nextRewards() {
    return rewards().map(r => ({ r, n: r.list.find(x => !x.on) })).filter(x => x.n);
  }

  /* ---------- telas ---------- */
  const countdown = () => { const n = Math.round((day(START) - day(today())) / 864e5); return n === 1 ? "Começa amanhã" : "Faltam " + n + " dias para começar"; };
  function viewHome() {
    const hr = new Date().getHours(), hi = hr < 12 ? "Bom dia" : hr < 18 ? "Boa tarde" : "Boa noite";
    const date = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
    const quote = C.quotes[Math.floor(day(today()) / 864e5) % C.quotes.length];
    const prio = goals().filter(g => goalInfo(g).prio);
    const nxt = nextRewards().slice(0, 3);
    return [
      el("header", { class: "hero" }, editable("cover", "capa", "capa inicial", art("capa", "hero")),
        btn("iconbtn gear", () => openSheet({ kind: "settings" }), icon("gear"), el("span", { class: "sr" }, "Backup e instalação")),
        h("hero-txt", el("p", null, date.charAt(0).toUpperCase() + date.slice(1)), el("h1", null, hi + ", " + C.name), el("em", null, quote))),
      waiting() ? h("panel countdown", el("h3", null, countdown()), el("p", { class: "hint" }, "Tudo passa a contar em 01/01/2027. Até lá, vocês podem escolher capas, etapas e prazos.")) : null,
      C.agenda ? window.Agenda.todayBlock(foodApi) : null,
      h("year", ring(yearProgress(), 132, "de 2027"), C.homeStat(api, el, { habitDays, streak, goalInfo })),
      rankPanel(),
      C.agenda ? window.Agenda.folders(foodApi) : C.food ? window.Food.card(foodApi) : null,
      costPanel(),
      head(W("Metas em foco"), "Toque na estrela de uma meta para trazê-la aqui."),
      prio.length ? h("focus", prio.map(g => goalCard(g, true))) : empty("Nenhuma meta em foco.", "Escolher metas", () => go("metas")),
      head(W("Hábitos de hoje")), h("habits", C.habits.map(habitRow)),
      nxt.length ? [head(W("Próximas conquistas")), h("strip", nxt.map(({ r, n }) => btn("next", () => go("conquistas"),
        h("medal off", icon("lock")), el("strong", null, n.label), el("small", null, num(Math.max(0, n.need - r.value)) + " " + r.left))))] : null,
      head(W("Sua evolução")), miniWeek(), btn("pill wide", () => go("evolucao"), "Ver evolução completa")
    ];
  }

  function weekCounts(weeks) {
    const sets = C.habits.map(x => habitDays(x.k)), out = [];
    for (let w = weeks - 1; w >= 0; w--) {
      let n = 0; for (let i = 0; i < 7; i++) { const d = add(today(), -w * 7 - i); sets.forEach(s => s.has(d) && n++); }
      out.push({ label: short(add(today(), -w * 7)), v: n });
    }
    return out;
  }
  function bars(list, max, title) {
    const top = max || Math.max(1, ...list.map(x => x.v));
    return el("figure", { class: "panel" }, el("figcaption", null, title),
      h("bars", list.map(x => h("col", el("b", null, x.v), h("stick", el("i", { style: "height:" + pct(x.v / top) + "%" })), el("small", null, x.label)))));
  }
  const miniWeek = () => bars(weekCounts(6), C.habits.length * 7, "Hábitos cumpridos por semana");

  function viewHabits() {
    selDay = selDay || (waiting() ? START : today()); calMonth = calMonth || selDay.slice(0, 7);
    const week = []; for (let i = 6; i >= 0; i--) week.push(waiting() ? add(START, 6 - i) : add(today(), -i));
    const sets = C.habits.map(x => habitDays(x.k));
    const [y, m] = calMonth.split("-").map(Number), first = new Date(y, m - 1, 1, 12), len = new Date(y, m, 0).getDate();
    const move = n => { const d = new Date(y, m - 1 + n, 1, 12); calMonth = iso(d).slice(0, 7); render(); };
    const cells = [..."DSTQQSS"].map(x => el("span", { class: "dow" }, x));
    for (let i = 0; i < first.getDay(); i++) cells.push(el("span"));
    for (let d = 1; d <= len; d++) {
      const s = calMonth + "-" + pad(d), v = sets.filter(x => x.has(s)).length / sets.length;
      cells.push(el("button", { type: "button", id: "cal" + d, class: "cell" + (s === selDay ? " sel" : "") + (v > .6 ? " full" : ""), style: "--v:" + pct(v) + "%", disabled: s > today() || s < START, "aria-label": br(s), onclick: () => { selDay = s; render(); } }, d));
    }
    const mn = first.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }), monthName = mn[0].toUpperCase() + mn.slice(1);
    return [
      head("Seus hábitos", "Escolha um dia para registrar ou corrigir."),
      h("week", week.map(d => btn("wd" + (d === selDay ? " sel" : ""), () => { selDay = d; calMonth = d.slice(0, 7); render(); },
        el("small", null, day(d).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")), el("b", null, +d.slice(8)),
        h("dots", sets.map(s => el("i", { class: s.has(d) ? "on" : "" })))))),
      h("panel", el("h3", null, selDay === today() ? "Hoje" : br(selDay)), h("chips", C.habits.map((x, i) =>
        el("button", { type: "button", disabled: selDay > today() || selDay < START, class: "chip" + (sets[i].has(selDay) ? " on" : ""), "aria-pressed": String(sets[i].has(selDay)), onclick: () => toggleHabit(x.k, selDay) }, sets[i].has(selDay) ? icon("check") : icon("plus"), x.label)))),
      h("panel cal", h("cal-head", btn("iconbtn", () => move(-1), icon("left"), el("span", { class: "sr" }, "Mês anterior")), el("h3", null, monthName), btn("iconbtn", () => move(1), icon("right"), el("span", { class: "sr" }, "Próximo mês"))), h("grid", cells)),
      head("Consistência", "Últimos 30 dias, contando desde o primeiro registro."),
      h("streaks", C.habits.map((x, i) => { const s = streak(sets[i]), c = consistency(sets[i]); return h("panel streak", ring(c || 0, 92, "feito"), h("", el("strong", null, x.label), el("p", null, "Sequência atual: " + s.cur), el("p", null, "Recorde: " + s.best), el("p", null, "Total de dias: " + sets[i].size))); })),
      head("Histórico"), history()
    ];
  }
  function history() {
    const map = {};
    C.habits.forEach(x => habitDays(x.k).forEach(d => (map[d] = map[d] || []).push(x.label)));
    const days = Object.keys(map).sort().reverse().slice(0, 14);
    return days.length ? el("ul", { class: "timeline" }, days.map(d => el("li", null, el("time", null, br(d)), el("p", null, map[d].join(", ")))))
      : empty("Os dias registrados aparecem aqui.");
  }

  function photos(type) { return entries(type).filter(e => safeImg(e.foto)).reverse(); }
  function compare(type, title) {
    const l = photos(type);
    if (l.length < 2) return empty(title + ": adicione duas fotos para comparar antes e depois.", "Adicionar foto", () => openSheet({ kind: "log", type }));
    const pick = cmp[type] || (cmp[type] = [l[0].id, l[l.length - 1].id]);
    const side = i => { const e = l.find(x => x.id === pick[i]) || (i ? l[l.length - 1] : l[0]);
      const sel = el("select", { id: "cmp" + type + i, "aria-label": i ? "Foto depois" : "Foto antes", onchange: ev => { pick[i] = ev.target.value; render(); } }, l.map(x => el("option", { value: x.id }, br(x.date) + (x.peso ? ", " + num(x.peso) + " kg" : ""))));
      sel.value = e.id; return el("figure", null, el("img", { src: e.foto, alt: title + " em " + br(e.date) }), sel); };
    return h("panel", el("h3", null, title), h("compare", side(0), side(1)));
  }
  function periods(rows) {
    const cur = today().slice(0, 7), d = day(cur + "-01"); d.setMonth(d.getMonth() - 1); const prev = iso(d).slice(0, 7);
    return h("panel", el("h3", null, "Este mês e o anterior"), el("table", null,
      el("tr", null, el("th"), el("th", null, MESES[+cur.slice(5) - 1]), el("th", null, MESES[+prev.slice(5) - 1])),
      rows.map(([label, dates]) => el("tr", null, el("td", null, label), el("td", null, dates.filter(x => x.startsWith(cur)).length), el("td", null, dates.filter(x => x.startsWith(prev)).length)))));
  }
  function unlocked() {
    const out = [];
    rewards().forEach(r => r.list.forEach(x => x.on && out.push({ date: x.date, text: "Liberado: " + x.label })));
    goals().forEach(g => { const c = data["c_" + g.id]; if (c && c.v) out.push({ date: c.date, text: "Meta concluída: " + g.title }); });
    return out.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }
  function timeline() {
    const l = unlocked();
    return l.length ? el("ul", { class: "timeline gold" }, l.map(x => el("li", null, el("time", null, x.date ? br(x.date) : "Sem data"), el("p", null, x.text))))
      : empty("Cada meta concluída ou prêmio liberado entra nesta linha do tempo.");
  }
  function weightChart() {
    const w = weighs(), l = initial() && w.length ? [{ peso: initial() }, ...w] : w;
    if (l.length < 2) return h("panel", startField("evo"), empty(initial() ? "Registre uma pesagem para ver o gráfico." : "Informe o peso inicial ou faça duas pesagens para ver o gráfico.", "Registrar peso", () => openSheet({ kind: "log", type: "peso" })));
    const vs = l.map(e => e.peso), goal = C.weightTarget || vs[0] - 32, min = Math.min(...vs) - 1, max = Math.max(...vs) + 1;
    const X = i => 10 + i / (vs.length - 1) * 300, Y = v => 10 + (max - v) / (max - min) * 130;
    const line = vs.map((v, i) => X(i) + "," + Y(v)).join(" ");
    return el("figure", { class: "panel weight" }, el("figcaption", null, "Peso"),
      h("big", el("b", null, num(vs[vs.length - 1])), el("span", null, "kg agora. Meta: " + num(goal) + " kg")),
      el("svg", { viewBox: "0 0 320 150", role: "img", "aria-label": "Gráfico do peso" },
        el("defs", null, el("linearGradient", { id: "g", x1: 0, y1: 0, x2: 0, y2: 1 }, el("stop", { offset: 0, class: "s0" }), el("stop", { offset: 1, class: "s1" }))),
        el("path", { d: "M" + line.replace(/ /g, "L") + "L310,150L10,150Z", fill: "url(#g)" }),
        el("polyline", { points: line, class: "line" }), vs.map((v, i) => el("circle", { cx: X(i), cy: Y(v), r: 3.500, class: "pt" }))),
      h("row", el("span", null, (l[0].date ? br(l[0].date) : "Início") + ": " + num(vs[0]) + " kg"), el("span", null, br(l[l.length - 1].date))), startField("evo"));
  }
  function weekly(type, title) {
    const l = entries(type), out = [];
    for (let w = 7; w >= 0; w--) { const end = add(today(), -w * 7), start = add(end, -6); out.push({ label: short(end), v: l.filter(e => e.date >= start && e.date <= end).length }); }
    return bars(out, 0, title);
  }
  /* ---------- boneco por medidas ---------- */
  const male = C.id === "gabriel";
  const PARTS = [["altura", "Altura (cm)", 130, 220, true], ["peso", "Peso (kg)", 30, 300, true], ["ombros", "Ombros, de ponta a ponta (cm)", 25, 70], ["sob", male ? "Abaixo do peito (cm)" : "Abaixo dos seios (cm)", 45, 200], ["cintura", "Cintura (cm)", 45, 200], ["umbigo", "Na altura do umbigo (cm)", 45, 220], ["quadril", "Quadril (cm)", 60, 200],
    ["busto", male ? "Peito (cm)" : "Busto (cm)", 60, 200], ["braco", "Braço (cm)", 18, 70], ["coxa", "Coxa (cm)", 30, 110], ["panturrilha", "Panturrilha (cm)", 20, 75]];
  const measures = () => allEntries("medidas").reverse();
  let bodyView = null, bodyFirst = false, bodyKey = "", bodyFit = null;
  function bodyPanel() {
    const l = measures();
    if (!l.length) return h("panel body", el("h3", null, "Seu boneco"), empty("Informe altura, peso e medidas para montar um boneco com o seu corpo de hoje.", "Informar medidas", () => openSheet({ kind: "body" })), btn("pill wide", () => openSheet({ kind: "look" }), "Personalizar boneco"));
    if (!bodyView) {
      const canvas = el("canvas", { class: "mannequin", "aria-label": "Boneco 3D. Arraste para girar." });
      bodyView = { canvas, v: window.Body && window.Body.viewer(canvas) };
    }
    const first = l[0], now = l[l.length - 1], cur = bodyFirst ? first : now, photo = photos("peso");
    const shot = bodyFirst ? photo[0] : photo[photo.length - 1];
    if (bodyView.v) bodyView.v.look(lookNow());
    const key = JSON.stringify([cur, bodyLook()]) + Math.max(...l.map(e => e.altura));
    if (bodyView.v) {
      if (key !== bodyKey) { bodyKey = key; bodyFit = window.Body.fit(cur, male, bodyLook()); bodyView.v.show(bodyFit.verts, male, cur.altura, Math.max(...l.map(e => e.altura))); }
      requestAnimationFrame(() => bodyView.v.draw());
    }
    const off = bodyFit && PARTS.slice(2).some(([k]) => cur[k] && Math.abs(bodyFit.got[k] - cur[k]) > 2);
    return h("panel body", el("h3", null, "Seu boneco"),
      l.length > 1 ? h("actions", btn("pill" + (bodyFirst ? " on" : ""), () => { bodyFirst = true; render(); }, br(first.date)), btn("pill" + (bodyFirst ? "" : " on"), () => { bodyFirst = false; render(); }, "Atual")) : null,
      h("stage" + (shot ? " withphoto" : ""), bodyView.v ? bodyView.canvas : el("p", { class: "hint" }, "Este aparelho não conseguiu abrir o 3D."),
        shot ? el("figure", null, el("img", { src: shot.foto, alt: "Sua foto de " + br(shot.date) }), el("figcaption", { class: "hint" }, "Foto de " + br(shot.date))) : null),
      el("p", { class: "hint" }, "Arraste o boneco para girar. Medidas de " + br(cur.date) + "."),
      el("ul", { class: "measures" }, PARTS.filter(([k]) => cur[k]).map(([k, label]) => {
        const diff = Math.round((cur[k] - first[k]) * 10) / 10;
        return el("li", null, el("span", null, label), el("b", null, num(cur[k])), !bodyFirst && first[k] && diff ? el("small", null, (diff > 0 ? "+" : "") + num(diff)) : null);
      })),
      off ? el("p", { class: "hint" }, "Alguma medida ficou só aproximada no boneco.") : null,
      el("p", { class: "hint" }, "É uma representação aproximada, feita pelas medidas."),
      btn("pill wide", () => openSheet({ kind: "look" }), "Personalizar boneco"),
      h("actions", btn("cta", () => openSheet({ kind: "body" }), "Atualizar medidas"), btn("link", () => { if (confirm("Apagar as medidas de " + br(now.date) + "?")) save(now.id, null); }, "Apagar a última")));
  }
  /* ---------- personalização do boneco ---------- */
  const lookNow = () => ({ ...C.look, ...data.boneco });
  const setLook = change => { if (ready()) save("boneco", { ...lookNow(), t: "boneco", ...change }); };
  const HAIR = [["careca", "Careca"], ["raspado", "Raspado"], ["curto", "Curto"], ["cacheado", "Cacheado curto"], ["cacheado-longo", "Cacheado longo"], ["ondulado-curto", "Ondulado curto"], ["ondulado-medio", "Ondulado médio"], ["ondulado-longo", "Ondulado longo"], ["liso-medio", "Liso médio"], ["liso-longo", "Liso longo"], ["coque", "Coque"]];
  const HAIR_M = [["careca", "Careca"], ["raspado", "Raspado"], ["h-social", "Social com risca"], ["h-topete", "Topete"], ["h-tras", "Para trás"], ["h-franja", "Franja curta"], ["curto", "Curto"], ["cacheado", "Cacheado"], ["ondulado-curto", "Ondulado"], ["ondulado-medio", "Ondulado médio"], ["liso-medio", "Liso médio"], ["coque", "Coque"]];
  const BEARD = [[0, "Sem barba"], [1, "Por fazer"], [2, "Bigode"], [3, "Cavanhaque"], [4, "Barba cheia"]];
  const BROWS = [[0, "Natural"], [1, "Reta"], [2, "Arqueada"], [3, "Angulosa"], [4, "Arredondada"], [5, "Ascendente"]];
  const COLORS = {
    pele: ["Cor da pele", ["#f1d0bb", "#e2b398", "#cca185", "#a9775a", "#80533c", "#52342a"]],
    corCabelo: ["Cor do cabelo", ["#141110", "#2b1d16", "#5a3a26", "#8a4a2a", "#c39a5f", "#8f8c89"]],
    top: ["Cor do top", ["#57595e", "#1d1d1f", "#f3f0ea", "#d8a7b1", "#7d9276", "#7c4a33"]],
    short: ["Cor do short", ["#57595e", "#1d1d1f", "#f3f0ea", "#d8a7b1", "#7d9276", "#2f4a6b"]],
    olhos: ["Cor dos olhos", ["#1f130c", "#4a2c1a", "#8a5a26", "#6b6a3a", "#4f7a55", "#4a6f95"]],
    boca: ["Cor da boca (batom)", ["#b9766c", "#c4585a", "#a3303a", "#7c3b3a", "#d98a8f"]]
  };
  const SHAPES = [["", "Padrão"], ["oval", "Oval"], ["round", "Redondo"], ["square", "Quadrado"], ["invertedtriangular", "Coração"], ["triangular", "Triangular"], ["diamond", "Diamante"]];
  const FACE = {
    Rosto: [["cabecaL", "Largura da cabeça", "Estreita", "Larga"], ["cabecaA", "Comprimento da cabeça", "Curta", "Longa"], ["gordura", "Volume do rosto", "Fino", "Cheio"], ["macas", "Maçãs do rosto", "Suaves", "Marcadas"], ["queixoL", "Largura do queixo", "Fino", "Largo"], ["queixoA", "Altura do queixo", "Curto", "Longo"]],
    Olhos: [["olhoT", "Tamanho", "Pequenos", "Grandes"], ["olhoA", "Abertura", "Estreitos", "Abertos"], ["olhoI", "Canto externo", "Caído", "Puxado"], ["olhoD", "Distância", "Juntos", "Afastados"]],
    Sobrancelhas: [["sobrE", "Espessura", "Finas", "Grossas"], ["sobrA", "Posição", "Baixas", "Altas"]],
    Nariz: [["narizL", "Largura", "Fino", "Largo"], ["narizC", "Comprimento", "Curto", "Longo"], ["narizP", "Ponta", "Para baixo", "Arrebitada"], ["narizD", "Dorso", "Reto", "Com curva"]],
    Boca: [["bocaL", "Largura", "Pequena", "Larga"], ["labioS", "Lábio de cima", "Fino", "Cheio"], ["labioI", "Lábio de baixo", "Fino", "Cheio"]]
  };
  let looker = null, crop = null, facePart = "Rosto";
  const bodyLook = () => { const l = lookNow(); return { barriga: l.barriga || 0, flancos: l.flancos || 0, caido: l.caido || 0 }; };
  function lookSheet() {
    if (!looker) {
      const canvas = el("canvas", { class: "mannequin", "aria-label": "Prévia do boneco. Arraste para girar." });
      looker = { canvas, v: window.Body && window.Body.viewer(canvas), head: true, key: "" };
    }
    const l = measures(), cur = l[l.length - 1] || { altura: male ? 175 : 165, peso: male ? 80 : 65 };
    const look = { ...window.Body.DEF, ...lookNow() };
    if (looker.v) {
      looker.v.look(look);
      const key = JSON.stringify([cur, bodyLook()]) + looker.head;
      if (key !== looker.key) { looker.key = key; looker.v.show(window.Body.fit(cur, male, bodyLook()).verts, male, cur.altura, cur.altura, looker.head); }
      requestAnimationFrame(() => looker.v.draw());
    }
    const swatches = k => h("field", el("label", null, COLORS[k][0]), h("swatches",
      COLORS[k][1].map(c => el("button", { type: "button", class: "swatch" + (look[k] === c ? " on" : ""), style: "background:" + c, "aria-label": COLORS[k][0] + " " + c, onclick: () => setLook({ [k]: c }) })),
      el("input", { type: "color", value: look[k] || "#b9766c", "aria-label": "Outra cor", onchange: e => setLook({ [k]: e.target.value }) })));
    const file = (cam) => { const i = el("input", { type: "file", accept: "image/*", capture: cam ? "environment" : null, hidden: true, id: cam ? "face_cam" : "face_gal" }); i.addEventListener("change", () => { if (i.files[0]) startCrop(i.files[0]); i.value = ""; }); return i; };
    const gal = file(false), cam = file(true);
    return [el("h2", null, "Personalizar boneco"),
      h("stage", looker.v ? looker.canvas : el("p", { class: "hint" }, "Este aparelho não conseguiu abrir o 3D.")),
      h("actions", btn("pill" + (looker.head ? " on" : ""), () => { looker.head = true; renderSheet(); }, "Rosto"), btn("pill" + (looker.head ? "" : " on"), () => { looker.head = false; renderSheet(); }, "Corpo inteiro")),
      crop ? crop.node : h("field", el("label", null, "Foto de referência"),
        look.rosto ? el("img", { class: "ref", src: look.rosto, alt: "Sua foto de referência" }) : null,
        h("actions", btn("pill", () => gal.click(), "Galeria"), btn("pill", () => cam.click(), "Tirar foto"), look.rosto ? btn("link", () => setLook({ rosto: "" }), "Remover foto") : null), gal, cam,
        el("p", { class: "hint" }, "A foto não é colada no boneco. Ela serve de comparação enquanto você ajusta os traços e define o tom de pele inicial.")),
      h("field", el("label", null, "Formas do corpo"), [["barriga", "Barriga (pochete)"], ["flancos", "Flancos"], male ? null : ["caido", "Caimento dos seios"]].filter(Boolean).map(([k, label]) => {
        const i = el("input", { type: "range", min: 0, max: 1, step: .1, value: look[k] || 0, "aria-label": label });
        i.addEventListener("change", () => { looker.head = false; setLook({ [k]: Number(i.value) }); });
        return h("field", el("label", null, label), i, h("row", el("small", null, "Nada"), el("small", null, "Bastante")));
      })),
      h("field", el("label", null, "Traços"), h("actions", Object.keys(FACE).map(k => btn("pill small" + (facePart === k ? " on" : ""), () => { facePart = k; looker.head = true; renderSheet(); }, k)))),
      facePart === "Rosto" ? h("field", el("label", null, "Formato"), h("actions", SHAPES.map(([k, label]) => btn("pill small" + (look.formato === k ? " on" : ""), () => setLook({ formato: k }), label)))) : null,
      facePart === "Sobrancelhas" ? h("field", el("label", null, "Formato"), h("actions", BROWS.map(([k, label]) => btn("pill small" + ((look.sobrF || 0) === k ? " on" : ""), () => { looker.head = true; setLook({ sobrF: k }); }, label)))) : null,
      facePart === "Sobrancelhas" && male ? h("field", el("label", null, "Piercing"), h("actions", btn("pill small" + (look.piercing ? " on" : ""), () => { looker.head = true; setLook({ piercing: look.piercing ? 0 : 1 }); }, "Piercing na esquerda"))) : null,
      FACE[facePart].map(([k, label, less, more]) => {
        const i = el("input", { type: "range", min: -1, max: 1, step: .1, value: look[k] || 0, "aria-label": label });
        i.addEventListener("input", () => { if (looker.v) looker.v.look({ ...window.Body.DEF, ...lookNow(), [k]: Number(i.value) }); });
        i.addEventListener("change", () => setLook({ [k]: Number(i.value) }));
        return h("field", el("label", null, label), i, h("row", el("small", null, less), el("small", null, more)));
      }),
      facePart === "Olhos" ? swatches("olhos") : null,
      facePart === "Boca" ? swatches("boca") : null,
      facePart === "Rosto" ? h("actions", btn("pill small" + (look.sardas ? " on" : ""), () => setLook({ sardas: look.sardas ? 0 : 1 }), "Sardas")) : null,
      h("field", el("label", null, "Cabelo"), h("actions", (male ? HAIR_M : HAIR).map(([k, label]) => btn("pill small" + (look.cabelo === k ? " on" : ""), () => setLook({ cabelo: k }), label)))),
      male ? h("field", el("label", null, "Barba"), h("actions", BEARD.map(([k, label]) => btn("pill small" + ((look.barba || 0) === k ? " on" : ""), () => { looker.head = true; setLook({ barba: k }); }, label)))) : null,
      swatches("corCabelo"), swatches("pele"), male ? null : swatches("top"), swatches("short"),
      male ? h("field", el("label", null, "Estampa da sunga"), h("actions", [[0, "Lisa"], [1, "Ondas"]].map(([v, t]) => btn("pill small" + ((Number(look.ondas) || 0) === v ? " on" : ""), () => setLook({ ondas: v }), t)))) : null];
  }
  /* tom de pele médio das bochechas, testa e nariz, para o corpo combinar com a foto */
  function skinOf(g) {
    const px = [];
    for (const [x, y] of [[150, 290], [330, 290], [240, 130], [240, 270]]) { const d = g.getImageData(x - 14, y - 14, 28, 28).data; for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]); }
    px.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
    const mid = px.slice(px.length * .25 | 0, px.length * .75 | 0);
    return "#" + [0, 1, 2].map(c => Math.round(mid.reduce((s, p) => s + p[c], 0) / mid.length).toString(16).padStart(2, "0")).join("");
  }
  function startCrop(file) {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const cv = el("canvas", { class: "crop", width: 480, height: 480, "aria-label": "Enquadre o rosto no oval. Arraste para mover." }), g = cv.getContext("2d");
      let zoom = 1.4, x = 0, y = 0, last = null;
      const paint = guide => {
        const s = 480 / Math.min(img.width, img.height) * zoom, w = img.width * s, ht = img.height * s;
        g.clearRect(0, 0, 480, 480); g.drawImage(img, (480 - w) / 2 + x, (480 - ht) / 2 + y, w, ht);
        if (guide) { g.strokeStyle = "#fff"; g.lineWidth = 4; g.setLineDash([12, 8]); g.beginPath(); g.ellipse(240, 240, 200, 236, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); }
      };
      cv.addEventListener("pointerdown", e => { last = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener("pointermove", e => { if (!last) return; const k = 480 / cv.clientWidth; x += (e.clientX - last[0]) * k; y += (e.clientY - last[1]) * k; last = [e.clientX, e.clientY]; paint(true); });
      cv.addEventListener("pointerup", () => { last = null; }); cv.addEventListener("pointercancel", () => { last = null; });
      const range = el("input", { type: "range", min: 1, max: 4, step: .05, value: zoom, "aria-label": "Zoom" });
      range.addEventListener("input", () => { zoom = Number(range.value); paint(true); });
      const done = () => { crop = null; URL.revokeObjectURL(url); };
      crop = { node: h("field", el("label", null, "Encaixe o rosto no oval"), cv, range,
        h("actions", btn("cta", () => { paint(false); const out = cv.toDataURL("image/jpeg", .9), pele = skinOf(g); done(); looker.head = true; setLook({ rosto: out, pele }); }, "Usar esta foto"), btn("link", () => { done(); renderSheet(); }, "Cancelar"))) };
      paint(true); renderSheet();
    };
    img.onerror = () => { URL.revokeObjectURL(url); note("Não consegui abrir essa foto. Tente outra."); };
    img.src = url;
  }

  let bodyForm = null;
  function bodySheet() {
    if (!bodyForm) {
      const inputs = {}, msg = el("p", { class: "msg", role: "status" });
      const rows = PARTS.map(([k, label]) => { inputs[k] = el("input", { type: "text", inputmode: "decimal", id: "md_" + k, maxlength: 6 }); return h("field", el("label", { for: "md_" + k }, label), inputs[k]); });
      const node = el("form", { novalidate: true }, rows, el("button", { type: "submit", class: "cta" }, "Salvar medidas"), msg);
      node.addEventListener("submit", async ev => {
        ev.preventDefault(); if (!ready()) return;
        const doc = { t: "medidas", date: today() };
        for (const [k, label, lo, hi, req] of PARTS) {
          const raw = inputs[k].value.trim().replace(",", ".");
          if (!raw) { if (req) { msg.textContent = "Preencha: " + label + "."; return; } continue; }
          const v = Number(raw); if (!(v >= lo && v <= hi)) { msg.textContent = label + ": digite um valor entre " + lo + " e " + hi + "."; return; }
          doc[k] = v;
        }
        const same = measures().find(e => e.date === doc.date);
        try { await write(same ? same.id : "medidas_" + Date.now(), doc); bodyFirst = false; closeSheet(); tab = "evolucao"; render(); } catch (e) { msg.textContent = "Não salvou."; }
      });
      bodyForm = { node, inputs, msg };
    }
    return bodyForm;
  }
  function fillBody() {
    const l = measures(), last = l[l.length - 1] || {}, w = weighs(), f = bodySheet();
    const peso = w.length ? w[w.length - 1].peso : initial();
    PARTS.forEach(([k]) => { const v = k === "peso" ? peso || last.peso : last[k]; f.inputs[k].value = v ? String(v).replace(".", ",") : ""; });
    f.msg.textContent = "";
  }

  const viewEvo = () => [head("Sua evolução"), bodyPanel(), C.evolution({ el, h, head, entries, compare, periods, weightChart, weekly, miniWeek, habitDays, empty, openLog: t => openSheet({ kind: "log", type: t }), br }),
    head("Linha do tempo de conquistas"), timeline()];

  function viewGoals() {
    return [head(W("Metas de 2027"), "Toque em um cartão para ver etapas, prazo e foto de capa."),
      C.categories.map(cat => [el("h3", { class: "cat" }, cat), h("goals", goals().filter(g => g.cat === cat).map(g => goalCard(g)))]),
      C.goals.some(g => meta(g.id).gone) ? h("panel", el("h3", null, "Metas excluídas"), el("ul", { class: "shop" }, C.goals.filter(g => meta(g.id).gone).map(g => el("li", null, h("shop-txt", el("span", null, g.title)), btn("pill", () => setMeta(g.id, { gone: false }), "Trazer de volta"))))) : null];
  }

  function viewWins() {
    const groups = rewards();
    const received = [];
    groups.forEach(r => r.list.forEach(x => checked(x.key) && received.push({ date: data["c_" + x.key].date, label: x.label })));
    return [head("Conquistas", C.winsSub),
      groups.map(r => h("panel trophy", h("trophy-head", el("h3", null, r.title), el("span", null, num(r.value) + " de " + num(r.max) + " " + r.unit)), bar(r.value / r.max),
        h("medals", r.list.map(x => {
          const got = checked(x.key);
          return h("badge" + (x.on ? " on" : ""), h("medal" + (x.on ? "" : " off"), x.on ? icon(got ? "check" : "medal") : icon("lock")), el("strong", null, x.label),
            x.on ? (x.claim ? btn("pill small", () => save("c_" + x.key, { t: "check", v: !got, date: today() }), got ? "Recebido" : "Marcar como recebido") : el("small", null, "Conquistado"))
              : el("small", null, num(Math.max(0, x.need - r.value)) + " " + r.left));
        })))),
      head("Recompensas recebidas"),
      received.length ? el("ul", { class: "timeline gold" }, received.sort((a, b) => (b.date || "").localeCompare(a.date || "")).map(x => el("li", null, el("time", null, x.date ? br(x.date) : "Sem data"), el("p", null, x.label))))
        : empty(C.noReward)];
  }

  /* ---------- gastos com saúde (valores ficam só no aparelho, nunca no código) ---------- */
  const brl = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const costs = () => Object.entries(data).filter(([, d]) => d.t === "gasto" && d.v > 0 && Array.isArray(d.meses))
    .map(([id, d]) => ({ ...d, id })).sort((a, b) => a.id.localeCompare(b.id));
  const monthCost = m => Math.round(costs().reduce((a, c) => a + (c.meses.includes(m) ? c.v : 0), 0) * 100) / 100;
  const yearCost = () => Math.round(MESES.reduce((a, x, i) => a + monthCost(i + 1), 0) * 100) / 100;
  function costPanel() {
    const l = costs(), m = waiting() ? 1 : new Date().getMonth() + 1;
    return h("panel", el("h3", null, "Gastos com saúde em 2027"),
      l.length ? [el("p", null, "Estimativa do ano: ", el("b", null, brl(yearCost()))), el("p", { class: "hint" }, MESES[m - 1] + ": " + brl(monthCost(m)))]
        : el("p", { class: "hint" }, "Nenhum gasto informado ainda."),
      btn("pill wide", () => openSheet({ kind: "costs" }), l.length ? "Ver mês a mês" : "Informar gastos"));
  }
  let costForm = null, costMonth = 0;
  function costFields() {
    if (!costForm) {
      let editing = null; const on = new Set(), msg = el("p", { class: "msg", role: "status" });
      const nome = el("input", { type: "text", id: "gs_nome", maxlength: 40 }), val = el("input", { type: "text", inputmode: "decimal", id: "gs_v", maxlength: 9 });
      const chips = MESES.map((x, i) => el("button", { type: "button", class: "month", "aria-pressed": "false", onclick: () => mark(i + 1, !on.has(i + 1)) }, x));
      const mark = (n, v) => { v ? on.add(n) : on.delete(n); chips[n - 1].className = "month" + (v ? " on" : ""); chips[n - 1].setAttribute("aria-pressed", String(v)); };
      const fill = c => { editing = c ? c.id : null; nome.value = c ? c.nome : ""; val.value = c ? String(c.v).replace(".", ",") : ""; MESES.forEach((x, i) => mark(i + 1, !!c && c.meses.includes(i + 1))); msg.textContent = ""; };
      const node = el("form", { novalidate: true }, h("field", el("label", { for: "gs_nome" }, "Nome do gasto"), nome), h("field", el("label", { for: "gs_v" }, "Valor em cada mês marcado (R$)"), val),
        el("p", { class: "hint" }, "Meses em que você paga"), h("months", chips), el("button", { type: "submit", class: "cta" }, "Salvar gasto"),
        el("button", { type: "button", class: "link", onclick: () => fill(null) }, "Limpar"), msg);
      node.addEventListener("submit", ev => {
        ev.preventDefault(); if (!ready()) return;
        const raw = val.value.trim(), v = Number(raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw);
        if (!nome.value.trim()) { msg.textContent = "Preencha o nome."; return; }
        if (!(v > 0 && v < 1e6)) { msg.textContent = "Digite um valor válido."; return; }
        if (!on.size) { msg.textContent = "Marque pelo menos um mês."; return; }
        const id = editing || "gasto_" + Date.now(), doc = { t: "gasto", nome: nome.value.trim(), v, meses: [...on].sort((a, b) => a - b) };
        fill(null); msg.textContent = "Gasto salvo."; save(id, doc);
      });
      costForm = { node, fill };
    }
    return costForm;
  }
  function costSheet() {
    const l = costs(), f = costFields(), total = yearCost();
    return [el("h2", null, "Gastos com saúde"), el("p", { class: "hint" }, "Estimativa para 2027. Toque em um mês para ver o detalhamento. Os valores ficam só neste aparelho e entram no backup."),
      l.length ? [h("panel", el("table", null, el("tr", null, el("th"), el("th", null, "Estimativa")),
          MESES.map((x, i) => {
            const n = i + 1, open = costMonth === n, itens = l.filter(c => c.meses.includes(n));
            return [el("tr", null, el("td", { colspan: 2, class: "mcell" }, el("button", { type: "button", class: "mrow" + (open ? " on" : ""), id: "gm" + n, "aria-expanded": String(open), onclick: () => { costMonth = open ? 0 : n; renderSheet(); } },
              el("span", null, x), el("span", null, brl(monthCost(n))), icon("right")))),
              open ? el("tr", { class: "mdetail" }, el("td", { colspan: 2 }, el("ul", null, itens.length ? itens.map(c => el("li", null, el("b", null, brl(c.v)), el("span", null, c.nome))) : el("li", null, "Sem gastos neste mês.")))) : null];
          }),
          el("tr", null, el("td", null, el("b", null, "Total do ano")), el("td", null, el("b", null, brl(total))))),
          el("p", { class: "hint" }, "Média por mês: " + brl(total / 12))),
        el("h3", null, "Itens"), el("ul", { class: "log" }, l.map(c => el("li", null, el("div", null, el("strong", null, c.nome),
          el("p", null, brl(c.v) + " em " + (c.meses.length === 12 ? "todos os meses" : c.meses.map(n => MESES[n - 1]).join(", "))),
          btn("link", () => { f.fill(c); f.node.scrollIntoView(); }, "Editar"), btn("link", () => { if (confirm("Apagar " + c.nome + "?")) { f.fill(null); save(c.id, null); } }, "Apagar")))))]
        : empty("Adicione um gasto abaixo ou restaure um arquivo de estimativa nos ajustes."),
      el("h3", null, "Adicionar ou editar"), f.node];
  }

  /* ---------- painel deslizante: registros, metas, ajustes ---------- */
  function shrink(file, side = 720) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        let q = .74, out;
        do {
          const s = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement("canvas");
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL("image/jpeg", q); side -= 80; q -= .04;
        } while (out.length > 120000 && side > 240);
        URL.revokeObjectURL(url); res(out);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Não consegui ler essa foto. Use JPG ou PNG.")); };
      img.src = url;
    });
  }
  const forms = {};
  function form(type) {
    if (forms[type]) return forms[type];
    const F = C.logs[type], inputs = {}, msg = el("p", { class: "msg", role: "status" });
    const fields = [{ k: "date", label: "Data", kind: "date", req: true }, ...F.fields];
    const rows = fields.map(f => {
      let i;
      if (f.kind === "area") i = el("textarea", { rows: 4 });
      else if (f.kind === "select") i = el("select", null, f.options.map(o => el("option", null, o)));
      else if (f.kind === "photo") i = photoInput(type + "_" + f.k);
      else i = el("input", { type: f.kind === "number" ? "text" : f.kind, inputmode: f.kind === "number" ? "decimal" : null });
      if (f.kind !== "photo") i.id = type + "_" + f.k; if (f.kind === "date") i.value = today();
      inputs[f.k] = i;
      return h("field" + (f.kind === "photo" ? " photo" : ""), el("label", { for: i.id }, f.kind === "photo" ? icon("camera") : null, f.label), i.node || i);
    });
    const submit = el("button", { type: "submit", class: "cta" }, F.button);
    const node = el("form", { novalidate: true }, rows, submit, msg);
    node.addEventListener("submit", async ev => {
      ev.preventDefault();
      if (!ready()) { msg.textContent = "Aguarde carregar."; return; }
      const doc = { t: type };
      submit.disabled = true; msg.textContent = "Salvando...";
      try {
        for (const f of fields) {
          const i = inputs[f.k];
          if (f.kind === "photo") { if (i.file) doc[f.k] = await shrink(i.file); else if (f.req) throw new Error("Escolha uma foto."); continue; }
          let v = i.value.trim();
          if (f.req && !v) throw new Error("Preencha: " + f.label + ".");
          if (f.kind === "number") { v = Number(v.replace(",", ".")); if (!(v > 20 && v < 400)) throw new Error("Digite o peso em kg, por exemplo 98,5."); }
          doc[f.k] = v;
        }
        await write(type + "_" + Date.now(), doc);
        fields.forEach(f => { if (f.kind !== "date" && f.kind !== "select") inputs[f.k].value = ""; });
        msg.textContent = "Salvo."; celebrate(false);
      } catch (e) { msg.textContent = e.name === "QuotaExceededError" ? "Sem espaço neste aparelho." : e.message || "Não salvou."; }
      submit.disabled = false;
    });
    return forms[type] = node;
  }
  function logList(type) {
    const list = allEntries(type), all = sheet.all;
    if (!list.length) return empty("Nenhum registro ainda.");
    return [el("ul", { class: "log" }, list.slice(0, all ? list.length : 10).map(e => {
      let armed = false;
      const b = btn("link", () => { if (armed) save(e.id, null); else { armed = true; b.textContent = "Confirmar"; setTimeout(() => { armed = false; b.textContent = "Apagar"; }, 3000); } }, "Apagar");
      const text = C.logs[type].fields.filter(f => f.kind !== "photo" && e[f.k] !== "" && e[f.k] != null).map(f => f.kind === "number" ? num(e[f.k]) + " kg" : e[f.k]);
      return el("li", null, safeImg(e.foto) ? el("img", { src: e.foto, alt: "Foto de " + br(e.date) }) : null, h("", el("b", null, br(e.date)), e.date < START ? el("p", { class: "hint" }, "Antes de 01/01: não conta") : null, text.map(t => el("p", null, String(t)))), b);
    })), !all && list.length > 10 ? btn("pill wide", () => { sheet.all = true; renderSheet(); }, "Ver todos (" + list.length + ")") : null];
  }

  function removeGoal(g) {
    let armed = false;
    const b = btn("link danger", () => {
      if (!ready()) return;
      if (!armed) { armed = true; b.textContent = "Toque de novo para excluir"; setTimeout(() => { armed = false; b.textContent = "Excluir meta"; }, 3500); return; }
      closeSheet(); setMeta(g.id, { gone: true });
    }, "Excluir meta");
    return b;
  }
  const stepForms = {};
  /* nível pelo progresso de todas as metas juntas */
  function rankPanel() {
    if (!C.ranks) return null;
    const p = yearProgress(), i = C.ranks.reduce((a, r, j) => p >= r[1] - 1e-9 ? j : a, 0), next = C.ranks[i + 1];
    const part = next ? (p - C.ranks[i][1]) / (next[1] - C.ranks[i][1]) : 1;
    return h("panel rank", el("span", { class: "hanko", "aria-hidden": "true" }, "忍"), el("small", null, "Nível ninja"), el("b", null, C.ranks[i][0]),
      bar(part), el("p", { class: "hint" }, next ? "Faltam " + Math.ceil((next[1] - p) * 100) + "% das missões para " + next[0] + "." : "Você chegou ao topo."),
      h("ladder", C.ranks.map((r, j) => el("span", { class: j <= i ? "on" : "" }, r[0]))));
  }
  function goalSheet(g) {
    const i = goalInfo(g);
    if (!stepForms[g.id]) {
      const inp = el("input", { type: "text", id: "step_" + g.id, maxlength: 120, placeholder: "Nova etapa" });
      const f = el("form", { class: "addstep" }, inp, el("button", { type: "submit", class: "pill" }, "Adicionar"));
      f.addEventListener("submit", ev => { ev.preventDefault(); const v = inp.value.trim(); if (!v || !ready()) return; inp.value = ""; setMeta(g.id, { passos: [...(meta(g.id).passos || []), { n: v, ok: false }] }); });
      stepForms[g.id] = { f };
    }
    const date = el("input", { type: "date", id: "prazo_" + g.id, value: i.prazo || "", onchange: ev => setMeta(g.id, { prazo: ev.target.value }) });
    const done = checked(g.id);
    return [editable("sheet-art", g.id, g.title, art(g.id, g.art)), el("span", { class: "status" + (i.late ? " late" : "") }, i.status), el("h2", null, g.title), g.note ? el("p", { class: "hint" }, g.note) : null,
      bar(i.p), el("p", { class: "hint" }, i.text),
      h("actions", btn("pill" + (i.prio ? " on" : ""), () => setMeta(g.id, { prio: !i.prio }), icon("star"), i.prio ? "Em foco" : "Pôr em foco"),
        el("button", { type: "button", disabled: waiting(), class: "pill" + (done ? " on" : ""), onclick: () => { save("c_" + g.id, { t: "check", v: !done, date: today() }).then(() => celebrate(false)); } }, icon("check"), done ? "Concluída" : "Concluir meta")),
      g.log === "peso" ? startField("meta") : null,
      g.log ? btn("cta", () => openSheet({ kind: "log", type: g.log }), "Registrar") : null,
      g.months ? [el("h3", null, g.months.title), h("months", MESES.map((m, n) => { const k = g.months.key + (n + 1), on = checked(k);
        return el("button", { type: "button", class: "month" + (on ? " on" : ""), disabled: waiting(), "aria-pressed": String(on), onclick: () => save("c_" + k, { t: "check", v: !on, date: today() }) }, m); }))] : null,
      el("h3", null, "Etapas"),
      i.steps.length ? el("ol", { class: "steps" }, i.steps.map(s => el("li", { class: s.on ? "on" : "" },
        btn("step", () => { if (s.key) save("c_" + s.key, { t: "check", v: !s.on, date: today() }); else { const p = meta(g.id).passos.slice(); p[s.own] = { ...p[s.own], ok: !s.on }; setMeta(g.id, { passos: p }); } }, h("habit-mark", s.on ? icon("check") : null), el("span", null, s.label)),
        s.own != null ? btn("link", () => setMeta(g.id, { passos: meta(g.id).passos.filter((x, n) => n !== s.own) }), "Remover") : null))) : el("p", { class: "hint" }, "Divida a meta em passos pequenos."),
      stepForms[g.id].f,
      h("field", el("label", { for: "prazo_" + g.id }, "Prazo"), date),
      removeGoal(g)];
  }
  async function setCover(slot, input) {
    if (!input.files[0] || !ready()) return;
    try { await write("cover_" + slot, { t: "cover", foto: await shrink(input.files[0], 900) }); }
    catch (e) { note(e.message); }
    input.value = "";
  }

  let backupMsg = "";
  async function exportData() {
    const text = JSON.stringify({ app: C.id, version: 1, date: today(), docs: data }), name = "backup-" + C.id + "-" + today() + ".json";
    try {
      if (!standalone) { if (!dl) throw new Error(); await dl.save({ filename: name, data: text }); }
      else { const a = el("a", { href: URL.createObjectURL(new Blob([text], { type: "application/json" })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      backupMsg = "Backup gerado. Guarde o arquivo no Google Drive.";
    } catch (e) { backupMsg = "O backup não foi salvo."; }
    renderSheet();
  }
  async function importData(file) {
    try {
      const j = JSON.parse(await file.text());
      if (!j || j.app !== C.id || typeof j.docs !== "object") throw new Error("Esse arquivo não é um backup deste app.");
      let n = 0;
      for (const [id, d] of Object.entries(j.docs)) {
        if (!/^[\w-]{1,80}$/.test(id) || !d || typeof d.t !== "string") continue;
        data[id] = d; await persist(id, d); n++;
      }
      backupMsg = n + " itens restaurados.";
    } catch (e) { backupMsg = e instanceof SyntaxError ? "Arquivo inválido." : e.message || "Não consegui restaurar."; }
    render();
  }
  let setInputs;
  function settingsSheet() {
    if (!setInputs) {
      const imp = el("input", { type: "file", accept: ".json,application/json", id: "imp" }); imp.addEventListener("change", () => { if (imp.files[0] && ready()) importData(imp.files[0]); imp.value = ""; });
      setInputs = { imp };
    }
    return [el("h2", null, "Seu app"),
      el("h3", null, "Fotos"), el("p", { class: "hint" }, "Toque no ícone de câmera sobre qualquer imagem para usar uma foto da galeria. O X volta para a ilustração."),
      el("h3", null, "Backup"), el("p", { class: "hint" }, "Salva metas, hábitos, registros e fotos em um arquivo."),
      standalone || dl ? btn("cta", exportData, "Salvar backup") : el("p", { class: "hint" }, "Nesta visualização não é possível baixar o arquivo."),
      h("field", el("label", { for: "imp" }, "Restaurar um backup"), setInputs.imp), el("p", { class: "msg", role: "status" }, backupMsg),
      el("h3", null, "Instalar no Android"),
      installEvt ? btn("cta", async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; renderSheet(); }, "Instalar app")
        : el("p", { class: "hint" }, standalone ? "No Chrome, abra o menu de três pontos e toque em Instalar app ou Adicionar à tela inicial. Se já instalou, está tudo certo." : "Nesta versão dentro do Claude, use o menu do Chrome e Adicionar à tela inicial. A instalação completa é da versão PWA.")];
  }

  function openSheet(s) { if (s.kind === "body") fillBody(); sheet = s; renderSheet(); $("sheet").hidden = false; $("sheet-box").scrollTop = 0; document.body.classList.add("locked"); $("close").focus(); }
  function closeSheet() { sheet = null; $("sheet").hidden = true; document.body.classList.remove("locked"); }
  function renderSheet() {
    if (!sheet) return;
    const keep = document.activeElement && document.activeElement.id, box = $("sheet-box"), y = box.scrollTop;
    let k;
    if (sheet.kind === "menu") k = [el("h2", null, "O que vamos registrar?"), h("menu", Object.entries(C.logs).map(([t, L]) => editable("tile", "log-" + t, L.title, btn("menu-item", () => openSheet({ kind: "log", type: t }), art("log-" + t, L.art), el("strong", null, L.title)))))];
    else if (sheet.kind === "log") k = [editable("sheet-art", "log-" + sheet.type, C.logs[sheet.type].title, art("log-" + sheet.type, C.logs[sheet.type].art)), el("h2", null, C.logs[sheet.type].title), form(sheet.type), el("h3", null, "Histórico"), logList(sheet.type)];
    else if (sheet.kind === "body") k = [el("h2", null, "Suas medidas"), el("p", { class: "hint" }, "Use uma fita métrica sem apertar: ombros pelas costas, de uma ponta à outra, abaixo " + (male ? "do peito" : "dos seios") + " logo sob eles, cintura na parte mais fina, umbigo com a fita passando sobre ele, quadril e " + (male ? "peito" : "busto") + " na parte mais larga, braço no meio, coxa no alto e panturrilha na parte mais grossa. Altura e peso são obrigatórios."), bodySheet().node];
    else if (sheet.kind === "costs") k = costSheet();
    else if (sheet.kind === "look") k = lookSheet();
    else if (sheet.kind === "goal") k = goalSheet(C.goals.find(g => g.id === sheet.id));
    else k = settingsSheet();
    $("sheet-body").replaceChildren(...k.flat(3).filter(Boolean));
    if (keep && $(keep)) $(keep).focus({ preventScroll: true });
    box.scrollTop = y;
  }

  /* ---------- comemoração ---------- */
  function celebrate(silent) {
    if (!ready()) return;
    const now = [];
    rewards().forEach(r => r.list.forEach(x => x.on && now.push([x.key, x.label])));
    goals().forEach(g => goalInfo(g).p >= 1 && now.push(["g_" + g.id, g.title]));
    let seen; seen = lsGet(SEEN);
    const fresh = seen ? now.filter(x => !seen.includes(x[0])) : silent ? [] : now;
    try { localStorage.setItem(SEEN, JSON.stringify([...new Set([...(seen || []), ...now.map(x => x[0])])])); } catch (e) { /* só a animação depende disso */ }
    if (!fresh.length) return;
    const box = h("party", h("party-card", h("medal", icon("medal")), el("h2", null, "Conquista desbloqueada"), fresh.map(x => el("p", null, x[1])), btn("cta", () => box.remove(), "Continuar")),
      Array.from({ length: 36 }, (_, i) => el("i", { style: "left:" + (i * 2.8) + "%;animation-delay:" + (i % 9) * .12 + "s" })));
    box.setAttribute("role", "dialog");
    document.body.append(box); box.querySelector("button").focus();
  }

  /* ---------- alimentação (só nos apps que têm CONFIG.food) ---------- */
  const foodApi = { C, br, editable: (c, s, n, node) => editable(c, s, n, node), cover: s => coverDoc(s), el, h, btn, icon, head, num, brl: v => brl(v), pct, today, save, ready, initial: () => initial(), all: t => allEntries(t), data: () => data, render: () => render(), go: t => go(t) };

  /* ---------- navegação ---------- */
  const VIEWS = { inicio: [viewHome, "home", "Início"], habitos: [viewHabits, "habit", "Hábitos"], evolucao: [viewEvo, "chart", "Evolução"], metas: [viewGoals, "target", W("Metas")], conquistas: [viewWins, "medal", "Prêmios"] };
  if (C.food) VIEWS.comida = [() => window.Food.view(foodApi), null, "Alimentação"];
  if (C.agenda) {
    const { inicio, ...rest } = VIEWS; Object.keys(VIEWS).forEach(k => delete VIEWS[k]);
    Object.assign(VIEWS, { inicio, agenda: [() => window.Agenda.view(foodApi), "cal", "Agenda"] }, rest, C.agenda.fac === false ? {} : { faculdade: [() => window.Agenda.facView(foodApi), null, "Faculdade"] });
  }
  function go(t) { tab = t; closeSheet(); render(); window.scrollTo(0, 0); $("main").classList.remove("enter"); void $("main").offsetWidth; $("main").classList.add("enter"); }
  function render() {
    const keep = document.activeElement && document.activeElement.id, y = window.scrollY, inMain = keep && $("main").contains($(keep));
    $("main").replaceChildren(...VIEWS[tab][0]().flat(3).filter(Boolean));
    $("main").dataset.tab = tab; $("main").setAttribute("aria-busy", String(!ready()));
    document.querySelectorAll("#nav button").forEach(b => b.setAttribute("aria-current", b.dataset.k === tab ? "page" : "false"));
    renderSheet();
    if (inMain && $(keep)) $(keep).focus({ preventScroll: true });
    window.scrollTo(0, y);
  }

  Object.entries(VIEWS).filter(([, v]) => v[1]).forEach(([k, v]) => $("nav").append(el("button", { type: "button", "data-k": k, onclick: () => go(k) }, icon(v[1]), el("span", null, v[2]))));
  $("fab").append(icon("plus"), el("span", null, "Registrar"));
  $("fab").addEventListener("click", () => openSheet({ kind: "menu" }));
  $("close").append(icon("x")); $("close").addEventListener("click", closeSheet);
  $("sheet").addEventListener("click", e => { if (e.target === $("sheet")) closeSheet(); });
  addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; renderSheet(); });
  if (standalone && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  boot();
})();
