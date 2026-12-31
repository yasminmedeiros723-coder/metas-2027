/* Agenda e Faculdade (só nos apps com CONFIG.agenda). Tudo fica no aparelho. */
window.Agenda = (function () {
  "use strict";
  let A, sel = null, month = null, shown = null, ftab = "datas";
  const AREAS = [["faculdade", "Faculdade"], ["saude", "Saúde"], ["casa", "Casa"], ["renda", "Trabalho e renda"], ["pessoal", "Pessoal"]];
  const KINDS = { entrega: "Entrega", prova: "Prova" };
  const forms = {};
  const day = s => new Date(s + "T12:00:00");
  const pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
  const list = t => Object.entries(A.data()).filter(([, d]) => d.t === t).map(([id, d]) => ({ ...d, id }));
  const areas = () => A.C.agenda.areas || AREAS;
  const area = k => (areas().find(a => a[0] === k) || areas()[areas().length - 1])[1];
  const short = s => s.slice(8) + "/" + s.slice(5, 7);
  const weekday = s => day(s).toLocaleDateString("pt-BR", { weekday: "long" });
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const newId = p => p + "_" + Date.now() + Math.floor(Math.random() * 1000);

  /* compromissos, entregas, provas e prazos de metas caindo numa data */
  function onDay(date) {
    const out = [];
    list("evt").forEach(e => { if (e.date === date || (e.yearly && e.date <= date && e.date.slice(5) === date.slice(5)))
      out.push({ id: e.id, title: e.title, area: e.area, time: e.time || "", done: (e.done || []).includes(date), src: "evt", yearly: e.yearly }); });
    list("fac").forEach(e => { if (e.date === date) out.push({ id: e.id, title: KINDS[e.kind] + ": " + e.title, area: "faculdade", time: "", done: !!e.done, src: "fac" }); });
    A.C.goals.forEach(g => { const m = A.data()["m_" + g.id]; if (m && !m.gone && m.prazo === date) out.push({ id: g.id, title: "Prazo da meta: " + g.title, area: "pessoal", time: "", done: !!(A.data()["c_" + g.id] || {}).v, src: "goal" }); });
    return out.sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
  }
  function toggle(item, date) {
    const d = A.data()[item.id]; if (!d) return;
    if (item.src === "fac") return A.save(item.id, { ...d, done: !d.done });
    const done = new Set(d.done || []); done.has(date) ? done.delete(date) : done.add(date);
    A.save(item.id, { ...d, done: [...done] });
  }
  function remover(id, label) {
    let armed = false;
    const b = A.btn("link", () => { if (armed) A.save(id, null); else { armed = true; b.textContent = "Confirmar"; setTimeout(() => { armed = false; b.textContent = "Apagar"; }, 3000); } }, "Apagar");
    b.setAttribute("aria-label", "Apagar " + label);
    return b;
  }
  function row(item, date, erase) {
    const tick = item.src === "goal"
      ? A.h("tick" + (item.done ? " on" : ""), item.done ? A.icon("check") : null)
      : A.el("button", { type: "button", class: "tick" + (item.done ? " on" : ""), "aria-pressed": String(item.done), "aria-label": "Marcar como feito: " + item.title, onclick: () => toggle(item, date) }, item.done ? A.icon("check") : null);
    return A.el("li", { class: item.done ? "got" : "" }, tick,
      A.h("shop-txt", A.el("span", null, item.title), A.el("small", null, [item.time, area(item.area), item.yearly ? "todo ano" : ""].filter(Boolean).join(", "))),
      erase && item.src !== "goal" ? remover(item.id, item.title) : null);
  }

  /* formulários ficam guardados para não perder o que está sendo digitado */
  function form(key, fields, button, onSave) {
    if (forms[key]) return forms[key];
    const inputs = {}, msg = A.el("p", { class: "msg", role: "status" });
    const rows = fields.map(f => {
      let i;
      if (f.kind === "select") i = A.el("select", { id: key + "_" + f.k });
      else if (f.kind === "check") i = A.el("input", { type: "checkbox", id: key + "_" + f.k });
      else i = A.el("input", { type: f.kind, id: key + "_" + f.k, maxlength: 90, placeholder: f.ph });
      inputs[f.k] = i;
      return f.kind === "check" ? A.el("label", { class: "checkline", for: key + "_" + f.k }, i, f.label)
        : A.h("field", A.el("label", { for: key + "_" + f.k }, f.label), i);
    });
    const node = A.el("form", { novalidate: true }, rows, A.el("button", { type: "submit", class: "cta" }, button), msg);
    node.addEventListener("submit", ev => {
      ev.preventDefault(); if (!A.ready()) return;
      const v = {}; fields.forEach(f => v[f.k] = f.kind === "check" ? inputs[f.k].checked : inputs[f.k].value.trim());
      const miss = fields.find(f => f.req && !v[f.k]);
      if (miss) { msg.textContent = "Preencha: " + miss.label + "."; return; }
      msg.textContent = onSave(v) || "Salvo.";
      fields.forEach(f => { if (f.kind === "check") inputs[f.k].checked = false; else if (f.kind === "text" || f.kind === "time") inputs[f.k].value = ""; });
    });
    return forms[key] = { node, inputs, msg };
  }
  function options(select, opts) {
    const keep = select.value;
    select.replaceChildren(...opts.map(([v, t]) => A.el("option", { value: v }, t)));
    if (opts.some(o => o[0] === keep)) select.value = keep;
  }

  function upcoming(from, days, max) {
    const out = [];
    for (let i = 1; i <= days && out.length < max; i++) { const d = plus(from, i); onDay(d).forEach(x => { if (!x.done && out.length < max) out.push({ ...x, date: d }); }); }
    return out;
  }

  /* ---------- bloco no Início ---------- */
  function todayBlock(api) {
    A = api; const t = A.today(), now = onDay(t), next = upcoming(t, 60, 3);
    const open = () => { sel = t; month = t.slice(0, 7); A.go("agenda"); };
    return A.h("panel todayblock",
      A.h("foodcard-top", A.el("h3", null, "Agenda de hoje"), A.btn("link", open, "Abrir agenda")),
      now.length ? A.el("ul", { class: "shop" }, now.map(x => row(x, t, false))) : A.el("p", { class: "hint" }, "Nada marcado para hoje."),
      next.length ? [A.el("h3", { class: "sub" }, "Próximos dias"), A.el("ul", { class: "upnext" }, next.map(x => A.el("li", null, A.el("time", null, short(x.date)), A.el("span", null, x.title))))] : null);
  }

  /* ---------- pastas do Início ---------- */
  function folder(look, name, status, go) {
    const b = A.btn("folder " + look, () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
      b.classList.add("open"); setTimeout(go, 380);
    }, A.h("fold", A.el("i", { class: "back" }), A.el("i", { class: "paper" }), A.el("i", { class: "front" })), A.el("strong", null, name), A.el("small", null, status));
    return b;
  }
  function folders(api) {
    A = api; const t = A.today(), n = onDay(t).filter(x => !x.done).length, p = pending().length;
    const fac = A.C.agenda.fac !== false;
    return A.h("folders" + (fac ? "" : " two"),
      folder("listras", "Agenda", n ? n + " hoje" : "Nada hoje", () => { sel = t; month = t.slice(0, 7); A.go("agenda"); }),
      fac ? folder("flores", "Faculdade", p ? p + (p === 1 ? " pendência" : " pendências") : "Em dia", () => A.go("faculdade")) : null,
      A.C.food ? folder("xadrez", "Alimentação", window.Food.summary(A), () => A.go("comida")) : null);
  }

  /* ---------- tela da agenda (caderno) ---------- */
  function view(api) {
    A = api; const t = A.today();
    sel = sel || t; month = month || sel.slice(0, 7);
    const [y, m] = month.split("-").map(Number), first = new Date(y, m - 1, 1, 12), len = new Date(y, m, 0).getDate();
    const move = n => { const d = new Date(y, m - 1 + n, 1, 12); month = iso(d).slice(0, 7); sel = month === t.slice(0, 7) ? t : month + "-01"; A.render(); };
    const cells = [..."DSTQQSS"].map(x => A.el("span", { class: "dow" }, x));
    for (let i = 0; i < first.getDay(); i++) cells.push(A.el("span"));
    for (let d = 1; d <= len; d++) {
      const s = month + "-" + pad(d), items = onDay(s);
      cells.push(A.el("button", { type: "button", id: "ag" + d, class: "agday" + (s === sel ? " sel" : "") + (s === t ? " now" : ""), "aria-label": A.br(s) + (items.length ? ", " + items.length + " itens" : ""), onclick: () => { sel = s; A.render(); } },
        A.el("span", null, d), A.h("dots", items.slice(0, 3).map(x => A.el("i", { class: "on a-" + x.area })))));
    }
    const f = form("evt", [{ k: "title", label: "O que é", kind: "text", req: true, ph: "Ex.: consulta, aniversário" }, { k: "time", label: "Horário (opcional)", kind: "time" },
      { k: "area", label: "Área", kind: "select" }, { k: "yearly", label: "Repete todo ano", kind: "check" }], "Adicionar neste dia",
      v => { A.save(newId("e"), { t: "evt", date: sel, title: v.title, time: v.time, area: v.area || "pessoal", yearly: v.yearly, done: [] }); });
    if (!f.inputs.area.options.length) { options(f.inputs.area, areas()); f.inputs.area.value = "pessoal"; }
    if (f.day !== sel) { f.day = sel; f.msg.textContent = ""; }
    const items = onDay(sel), name = cap(first.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }));
    const turned = shown !== month; shown = month;
    const tabs = A.h("mtabs", Array.from({ length: 12 }, (_, i) => {
      const k = y + "-" + pad(i + 1), label = cap(new Date(y, i, 1, 12).toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""));
      return A.el("button", { type: "button", id: "mt" + (i + 1), class: "mtab" + (k === month ? " on" : ""), "aria-pressed": String(k === month), "aria-label": label + " de " + y,
        onclick: () => { month = k; sel = k === t.slice(0, 7) ? t : k + "-01"; A.render(); } }, label);
    }));
    requestAnimationFrame(() => { const on = tabs.querySelector(".on"); if (on) tabs.scrollLeft = on.offsetLeft - tabs.clientWidth / 2 + on.offsetWidth / 2; });
    const look = ["listras", "xadrez", "flores"][(m - 1) % 3];
    return [
      A.head("Agenda", "Toque em um dia para ver ou adicionar."),
      A.btn("cta addevt", () => { f.inputs.title.scrollIntoView({ block: "center" }); f.inputs.title.focus({ preventScroll: true }); }, "Marcar compromisso em " + short(sel)),
      A.h("notebook", tabs, A.h("cover-" + look + " nb-cover", A.h("nb-page" + (turned ? " turn" : ""),
        A.h("cal-head", A.btn("iconbtn", () => move(-1), A.icon("left"), A.el("span", { class: "sr" }, "Mês anterior")), A.el("h3", null, name), A.btn("iconbtn", () => move(1), A.icon("right"), A.el("span", { class: "sr" }, "Próximo mês"))),
        A.h("grid", cells), A.h("legend", areas().map(([k, n]) => A.el("span", null, A.el("i", { class: "a-" + k }), n))),
        A.h("nb-day", A.el("h3", null, (sel === t ? "Hoje, " : cap(weekday(sel)) + ", ") + short(sel)),
          items.length ? A.el("ul", { class: "shop" }, items.map(x => row(x, sel, true))) : A.el("p", { class: "hint" }, "Nada marcado neste dia."), f.node))))
    ];
  }

  /* ---------- faculdade ---------- */
  const pending = () => list("fac").filter(e => !e.done).sort((a, b) => a.date.localeCompare(b.date));
  function facView(api) {
    A = api; const t = A.today();
    const mats = list("mat").sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")), items = list("fac").sort((a, b) => a.date.localeCompare(b.date));
    const matName = id => (mats.find(x => x.id === id) || {}).nome || "Sem matéria";
    const line = (e, full) => A.el("li", { class: e.done ? "got" : "" },
      A.el("button", { type: "button", class: "tick" + (e.done ? " on" : ""), "aria-pressed": String(!!e.done), "aria-label": "Marcar como feito: " + e.title, onclick: () => toggle({ id: e.id, src: "fac" }, e.date) }, e.done ? A.icon("check") : null),
      A.h("shop-txt", A.el("span", null, KINDS[e.kind] + ": " + e.title), A.el("small", null, matName(e.mat) + ", " + A.br(e.date) + (!e.done && e.date < t ? ", atrasada" : "")),
        full ? A.el("label", { class: "grade" }, "Nota", A.el("input", { type: "text", inputmode: "decimal", id: "nota_" + e.id, maxlength: 5, value: e.nota == null ? "" : String(e.nota).replace(".", ","), onchange: ev => {
          const raw = ev.target.value.trim().replace(",", "."), n = Number(raw);
          if (raw && !(n >= 0 && n <= 10)) { ev.target.value = ""; ev.target.placeholder = "0 a 10"; return; }
          A.save(e.id, { ...A.data()[e.id], nota: raw ? n : null }); } })) : null),
      remover(e.id, e.title));
    const tabs = A.h("foodtabs", [["datas", "Entregas e provas"], ["notas", "Notas"], ["materias", "Matérias"]].map(([k, n]) => A.btn("pill" + (ftab === k ? " on" : ""), () => { ftab = k; A.render(); }, n)));
    let body;
    if (ftab === "materias") {
      const f = form("mat", [{ k: "nome", label: "Nome da matéria", kind: "text", req: true }], "Adicionar matéria", v => { A.save(newId("mt"), { t: "mat", nome: v.nome }); });
      body = [A.h("panel", mats.length ? A.el("ul", { class: "shop" }, mats.map(x => A.el("li", null, A.h("shop-txt", A.el("span", null, x.nome)), remover(x.id, x.nome)))) : A.el("p", { class: "hint" }, "Cadastre as matérias do semestre."), f.node)];
    } else if (ftab === "notas") {
      const groups = [...mats, { id: "", nome: "Sem matéria" }].map(mt => {
        const g = items.filter(e => mt.id ? e.mat === mt.id : !mats.some(x => x.id === e.mat));
        if (!g.length) return null;
        const n = g.filter(e => e.nota != null).map(e => e.nota);
        return A.h("panel", A.el("h3", null, mt.nome), A.el("p", { class: "hint" }, n.length ? "Média simples das notas lançadas: " + A.num(n.reduce((a, b) => a + b, 0) / n.length) : "Nenhuma nota lançada."), A.el("ul", { class: "shop" }, g.map(e => line(e, true))));
      }).filter(Boolean);
      body = groups.length ? groups : [A.h("panel", A.el("p", { class: "hint" }, "As notas aparecem depois que você cadastrar uma entrega ou prova."))];
    } else {
      const f = form("fac", [{ k: "kind", label: "Tipo", kind: "select" }, { k: "title", label: "Título", kind: "text", req: true }, { k: "mat", label: "Matéria", kind: "select" }, { k: "date", label: "Data", kind: "date", req: true }], "Adicionar",
        v => { A.save(newId("f"), { t: "fac", kind: v.kind || "entrega", title: v.title, mat: v.mat, date: v.date, done: false, nota: null }); });
      options(f.inputs.kind, Object.entries(KINDS)); options(f.inputs.mat, [["", "Sem matéria"], ...mats.map(x => [x.id, x.nome])]);
      const open = items.filter(e => !e.done), done = items.filter(e => e.done);
      body = [A.h("panel", A.el("h3", null, "A fazer"), open.length ? A.el("ul", { class: "shop" }, open.map(e => line(e))) : A.el("p", { class: "hint" }, "Nada pendente.")),
        done.length ? A.h("panel", A.el("h3", null, "Feitas"), A.el("ul", { class: "shop" }, done.map(e => line(e)))) : null,
        A.h("panel", A.el("h3", null, "Nova entrega ou prova"), f.node)];
    }
    return [A.head("Faculdade", "Entregas, provas e notas. O material de estudo continua no Notion."), tabs, body];
  }
  return { view, todayBlock, folders, facView };
})();
