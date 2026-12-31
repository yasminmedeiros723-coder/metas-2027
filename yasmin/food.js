/* Área Alimentação. Valores por 100 g: TACO 4ª ed. (NEPA/Unicamp).
   Itens com est:1 não estão na TACO (ou variam por marca) e são estimativas. */
window.Food = (function () {
  "use strict";
  const F = (n, kcal, p, group, ug, u1, u2, extra) => Object.assign({ n, kcal, p, group, ug, u1, u2 }, extra);
  const DB = {
    ovo: F("Ovo", 143, 13, "prot", 50, "unidade", "unidades", { buy: "un" }),
    goma: F("Goma de tapioca", 240, 0, "base", 20, "colher de sopa cheia", "colheres de sopa cheias", { est: 1 }),
    mozarela: F("Queijo mussarela", 330, 22.6, "queijo", 20, "fatia", "fatias"),
    melancia: F("Melancia", 33, .9, "fruta", 200, "fatia", "fatias"),
    melao: F("Melão", 29, .7, "fruta", 115, "fatia grande", "fatias grandes"),
    manga: F("Manga", 51, .9, "fruta", 150, "xícara picada", "xícaras picadas"),
    uva: F("Uva", 53, .7, "fruta", 150, "xícara", "xícaras"),
    mamao: F("Mamão", 45, .8, "fruta", 170, "fatia", "fatias"),
    banana: F("Banana", 92, 1.4, "fruta", 65, "unidade", "unidades"),
    arroz: F("Arroz cozido", 128, 2.5, "carbo", 25, "colher de sopa", "colheres de sopa"),
    batata: F("Batata-doce cozida", 77, .6, "carbo", 40, "rodela grossa", "rodelas grossas"),
    cuscuz: F("Cuscuz de milho", 113, 2.2, "carbo", 30, "colher de sopa", "colheres de sopa"),
    feijao: F("Feijão carioca", 76, 4.8, "feijao", 80, "concha pequena", "conchas pequenas"),
    moida: F("Carne moída (acém) pronta", 212, 26.7, "prot", 25, "colher de sopa", "colheres de sopa", { raw: .7 }),
    patinho: F("Bife de patinho grelhado", 219, 35.9, "prot", 100, "bife médio", "bifes médios"),
    frango: F("Frango desfiado", 163, 31.5, "prot", 20, "colher de sopa", "colheres de sopa"),
    atum: F("Atum em lata (óleo)", 166, 26.2, "prot", 20, "colher de sopa", "colheres de sopa"),
    cabotia: F("Abóbora cabotiá cozida", 48, 1.4, "legume", 35, "colher de sopa", "colheres de sopa"),
    cenouracoz: F("Cenoura cozida", 30, .8, "legume", 25, "colher de sopa", "colheres de sopa"),
    cenoura: F("Cenoura crua ralada", 34, 1.3, "legume", 17, "colher de sopa", "colheres de sopa"),
    abobrinha: F("Abobrinha refogada", 24, 1.1, "legume", 30, "colher de sopa", "colheres de sopa"),
    alface: F("Alface", 11, 1.3, "folha", 10, "folha", "folhas"),
    pao: F("Pão de forma integral", 253, 9.4, "carbo", 25, "fatia", "fatias", { buy: "fatias" }),
    rap10: F("Rap10", 300, 8.8, "carbo", 40, "unidade", "unidades", { est: 1, buy: "un" }),
    requeijao: F("Requeijão", 257, 9.6, "cremoso", 20, "colher de sopa rasa", "colheres de sopa rasas"),
    ricota: F("Ricota", 140, 12.6, "cremoso", 20, "colher de sopa", "colheres de sopa"),
    maionese: F("Maionese", 302, .6, "cremoso", 12, "colher de sopa", "colheres de sopa"),
    molhos: F("Ketchup e mostarda", 100, 1, "molho", 15, "colher de sopa", "colheres de sopa", { est: 1 }),
    grego: F("Iogurte grego", 120, 6, "lacteo", 100, "pote", "potes", { est: 1, buy: "pote" }),
    pudim: F("Pudim diet com leite desnatado", 56, 2.8, "doce", 125, "porção", "porções", { est: 1, buy: "pudim" })
  };
  const WD = [["1.2", "Sedentária (quase sempre sentada)"], ["1.375", "Leve (1 a 3 treinos por semana)"], ["1.55", "Moderada (3 a 5 treinos por semana)"]];
  const MIN_KCAL = 1200;
  let A, C, part = "hoje", open = null, msg = "";

  const rawG = (k, g) => Math.round(g / DB[k].raw / 5) * 5;
  const half = x => Math.max(.5, Math.round(x * 2) / 2);
  const measure = (k, g) => { const f = DB[k], n = half(g / f.ug); return A.num(n) + " " + (n > 1 ? f.u2 : f.u1) + " (" + A.num(g) + " g" + (f.raw ? " pronta, cerca de " + rawG(k, g) + " g crua" : "") + ")"; };
  const sum = items => items.reduce((a, [k, g]) => ({ kcal: a.kcal + DB[k].kcal * g / 100, p: a.p + DB[k].p * g / 100 }), { kcal: 0, p: 0 });
  const kc = v => Math.round(v / 10) * 10;
  const info = items => { const s = sum(items); return kc(s.kcal) + " kcal, " + Math.round(s.p) + " g de proteína"; };

  const month = () => A.today().slice(0, 7);
  const dayId = () => "fd_" + A.today();
  const dayDoc = () => A.data()[dayId()] || { t: "dia", date: A.today(), done: [], opt: {}, swap: {} };
  const setDay = change => { if (A.ready()) A.save(dayId(), { ...dayDoc(), ...change }); };
  const perfil = () => A.data().food_perfil;
  const target = () => (perfil() && perfil().kcal) || C.food.kcal;

  /* opção escolhida no dia: índice da lista da refeição ou "r:<receita>" */
  function chosen(meal, d) {
    const v = d.opt[meal.id];
    if (typeof v === "string") { const r = C.food.recipes.find(x => "r:" + x.id === v); if (r) return { key: v, name: r.name, items: r.items }; }
    const i = meal.options[v] ? v : 0;
    return { key: i, ...meal.options[i] };
  }
  function mealItems(meal, d) {
    const o = chosen(meal, d);
    return o.items.map(([k, g], i) => {
      const id = meal.id + "|" + o.key + "|" + i, to = d.swap[id];
      return { id, k: DB[to] ? to : k, g: DB[to] ? equivalent(k, g, to) : g, base: [k, g] };
    });
  }
  /* quantidade com calorias parecidas; legumes trocam grama por grama */
  function equivalent(from, g, to) {
    if (from === to || DB[from].group === "legume") return g;
    const q = g * DB[from].kcal / DB[to].kcal;
    return to === "ovo" ? Math.max(1, Math.round(q / 50)) * 50 : Math.max(5, Math.round(q / 5) * 5);
  }
  function totals() {
    const d = dayDoc(), all = [], done = [];
    C.food.meals.forEach(m => { const l = mealItems(m, d).map(x => [x.k, x.g]); all.push(...l); if (d.done.includes(m.id)) done.push(...l); });
    return { all: sum(all), done: sum(done), meals: d.done.length };
  }

  function card(api) {
    A = api; C = api.C;
    const t = totals(), old = !A.data()["fm_" + month()];
    return A.btn("panel foodcard", () => A.go("comida"),
      A.h("foodcard-top", A.el("h3", null, "Alimentação"), A.icon("right")),
      A.el("p", null, A.el("b", null, kc(t.done.kcal)), " de " + target() + " kcal hoje"),
      A.h("track", A.el("i", { style: "width:" + A.pct(t.done.kcal / target()) + "%" })),
      A.el("p", { class: "hint" }, t.meals + " de " + C.food.meals.length + " refeições registradas" + (old ? ". Falta o cálculo deste mês." : "")));
  }

  function summary(api) {
    A = api; C = api.C;
    return kc(totals().done.kcal) + " de " + target() + " kcal";
  }

  /* ---------- hoje ---------- */
  function mealPanel(meal) {
    const d = dayDoc(), o = chosen(meal, d), list = mealItems(meal, d), done = d.done.includes(meal.id);
    const opts = meal.options.map((x, i) => ({ key: i, name: x.name }));
    if (typeof o.key === "string") opts.push({ key: o.key, name: o.name });
    return A.h("panel meal" + (done ? " done" : ""),
      A.h("meal-head", A.el("h3", null, (meal.time ? meal.time + "  " : "") + meal.name), A.el("small", null, info(list.map(x => [x.k, x.g])))),
      opts.length > 1 ? A.h("actions", opts.map(x => A.btn("pill small" + (x.key === o.key ? " on" : ""), () => { open = null; setDay({ opt: { ...d.opt, [meal.id]: x.key } }); }, x.name))) : null,
      A.el("ul", { class: "foods" }, list.map(x => {
        const f = DB[x.k], same = Object.keys(DB).filter(k => k !== x.k && DB[k].group === DB[x.base[0]].group);
        return A.el("li", null,
          A.h("food-row", A.h("", A.el("strong", null, f.n), A.el("small", null, measure(x.k, x.g))),
            same.length ? A.btn("link", () => { open = open === x.id ? null : x.id; A.render(); }, "Trocar") : null),
          open === x.id ? A.h("swaps", same.map(k => A.btn("swap", () => {
            const s = { ...d.swap }; if (k === x.base[0]) delete s[x.id]; else s[x.id] = k;
            open = null; setDay({ swap: s });
          }, A.el("span", null, DB[k].n), A.el("small", null, measure(k, equivalent(x.base[0], x.base[1], k)))))) : null);
      })),
      A.btn("pill wide" + (done ? " on" : ""), () => setDay({ done: done ? d.done.filter(i => i !== meal.id) : [...d.done, meal.id] }), A.icon(done ? "check" : "plus"), done ? "Refeição registrada" : "Registrar refeição"));
  }
  function todayPart() {
    const t = totals();
    return [A.h("panel", A.el("h3", null, "Hoje"),
      A.h("big", A.el("b", null, kc(t.done.kcal)), A.el("span", null, "de " + target() + " kcal registradas")),
      A.h("track", A.el("i", { style: "width:" + A.pct(t.done.kcal / target()) + "%" })),
      A.el("p", { class: "hint" }, "Proteína registrada: " + Math.round(t.done.p) + " g. O cardápio de hoje soma " + kc(t.all.kcal) + " kcal e " + Math.round(t.all.p) + " g de proteína. São estimativas."),
      t.all.kcal < MIN_KCAL ? A.el("p", { class: "msg" }, "O cardápio de hoje ficou abaixo de " + MIN_KCAL + " kcal. Volte alguma troca ou acrescente uma refeição.") : null),
      C.food.meals.map(mealPanel),
      A.el("p", { class: "hint" }, "Trocas e opções valem só para hoje. Pese carne, arroz e feijão já prontos.")];
  }

  /* ---------- receitas ---------- */
  let openRec = null;
  const GROUPS = [["cafe", "Café da manhã"], ["lanche", "Lanches"], ["prato", "Almoço e jantar"]];
  function stars(r) {
    const doc = A.data().food_notas || { t: "notas", n: {} }, v = doc.n[r.id] || 0;
    return A.h("stars", [1, 2, 3, 4, 5].map(i => A.btn(i <= v ? "on" : "", () => A.ready() && A.save("food_notas", { ...doc, n: { ...doc.n, [r.id]: i === v ? 0 : i } }), A.icon("star"), A.el("span", { class: "sr" }, "Nota " + i + " de 5"))));
  }
  function recipeCard(r) {
    const s = sum(r.items), slot = "rec_" + r.id, photo = A.cover(slot);
    return A.h("rcard",
      A.editable("rcover", slot, r.name, photo ? A.el("img", { class: "rimg", src: photo, alt: r.name }) : A.h("rimg")),
      A.btn("rtitle", () => { openRec = openRec === r.id ? null : r.id; A.render(); }, A.el("strong", null, r.name), A.el("small", null, Math.round(s.p) + " g de proteína, " + kc(s.kcal) + " kcal"), A.el("small", { class: "see" }, openRec === r.id ? "Fechar" : "Ver receita")),
      stars(r));
  }
  function recipeDetail(r) {
    const d = dayDoc(), meals = C.food.meals.filter(m => r.replaces.includes(m.id));
    return A.h("panel rdetail", A.el("h3", null, r.name),
      A.el("ul", { class: "foods" }, r.items.map(([k, g]) => A.el("li", null, A.h("food-row", A.h("", A.el("strong", null, DB[k].n), A.el("small", null, measure(k, g))))))),
      A.el("ol", { class: "how" }, r.how.map(x => A.el("li", null, x))),
      A.h("actions", meals.map(m => { const on = d.opt[m.id] === "r:" + r.id; return A.btn("pill small" + (on ? " on" : ""), () => setDay({ opt: { ...d.opt, [m.id]: on ? 0 : "r:" + r.id } }), on ? "Usando no " + m.name.toLowerCase() : "Usar hoje no " + m.name.toLowerCase()); })));
  }
  function recipesPart() {
    return GROUPS.map(([g, title]) => {
      const list = C.food.recipes.filter(r => r.group === g), cur = list.find(r => r.id === openRec);
      return list.length ? [A.el("h3", { class: "cat" }, title), A.h("rgrid", list.map(recipeCard)), cur ? recipeDetail(cur) : null] : null;
    });
  }

  /* ---------- mercado ---------- */
  let span = 7, paying = false, limit = false, shopMsg = "";
  function shopList(days) {
    const g = {};
    C.food.meals.forEach(m => m.options[0].items.forEach(([k, q]) => g[k] = (g[k] || 0) + q * days));
    return Object.entries(g);
  }
  function amount(k, g) {
    const f = DB[k];
    if (f.raw) { const r = g / f.raw; return (r >= 1000 ? A.num(Math.ceil(r / 100) / 10) + " kg" : Math.ceil(r / 10) * 10 + " g") + " crua"; }
    if (f.buy === "pote") return Math.ceil(g / f.ug) + " potes";
    if (f.buy === "un") return Math.ceil(g / f.ug) + " un";
    if (f.buy === "fatias") return Math.ceil(g / f.ug) + " fatias";
    if (f.buy === "pudim") { const n = Math.ceil(g / f.ug); return Math.ceil(n / 4) + " cx e " + A.num(Math.ceil(n / 10)) + " L de leite"; }
    return g >= 1000 ? A.num(Math.ceil(g / 100) / 10) + " kg" : Math.ceil(g / 10) * 10 + " g";
  }
  const money = s => { const n = Number(s.trim().replace(/\./g, "").replace(",", ".")); return s.trim() && n >= 0 && n < 100000 ? n : null; };
  function shopPart() {
    const id = "fc_" + month(), doc = { t: "compras", got: {}, extra: [], buys: [], ...A.data()[id] };
    const v = A.data().food_verba || { t: "verba", v: C.food.budget, casa: Object.fromEntries(C.food.pantry.map(k => [k, 1])) };
    const put = change => A.ready() && A.save(id, { ...doc, ...change });
    const spent = Math.round(doc.buys.reduce((a, x) => a + x.v, 0) * 100) / 100, left = v.v - spent;
    const now = A.today(), dim = new Date(+now.slice(0, 4), +now.slice(5, 7), 0).getDate(), weeks = Math.max(1, Math.ceil((dim - +now.slice(8) + 1) / 7));
    const n = Object.values(doc.got).filter(Boolean).length;
    const item = (key, label, qty, extra) => {
      const got = !!doc.got[key];
      return A.el("li", { class: got ? "got" : null },
        A.btn("tick" + (got ? " on" : ""), () => put({ got: { ...doc.got, [key]: !got } }), got ? A.icon("check") : null, A.el("span", { class: "sr" }, "Marcar " + label)),
        A.h("shop-txt", A.el("span", null, label), extra || null),
        A.el("small", null, qty));
    };
    const food = home => ([k, g]) => item(k, DB[k].n, amount(k, g), A.btn("link", () => A.ready() && A.save("food_verba", { ...v, casa: { ...v.casa, [k]: home ? 0 : 1 } }), home ? "Contar na verba" : "Já tem no mercado de casa"));
    const list = shopList(span), mine = list.filter(([k]) => !v.casa[k]), home = list.filter(([k]) => v.casa[k]);

    const lim = A.el("input", { type: "text", inputmode: "decimal", id: "fd_verba", maxlength: 7, value: String(v.v).replace(".", ",") });
    const saveLim = () => { const x = money(lim.value); if (x && A.ready()) { limit = false; A.save("food_verba", { ...v, v: x }); } };
    const add = A.el("input", { type: "text", id: "fd_add", maxlength: 40, placeholder: "Adicionar item" });
    const addItem = e => { e.preventDefault(); const name = add.value.trim(); if (name) { add.value = ""; put({ extra: [...doc.extra, { id: "x" + Date.now(), name }] }); } };
    const paid = A.el("input", { type: "text", inputmode: "decimal", id: "fd_pago", maxlength: 9, placeholder: "R$" });
    const finish = e => {
      e.preventDefault(); const x = money(paid.value);
      if (x === null) { shopMsg = "Digite o valor total da compra."; A.render(); return; }
      paying = false; shopMsg = "";
      put({ got: {}, extra: doc.extra.filter(i => !doc.got[i.id]), buys: [...doc.buys, { date: A.today(), v: x, n }] });
    };
    return [A.h("panel", A.el("h3", null, "Dinheiro do mercado"),
        A.h("money", A.h("", A.el("b", null, A.brl(spent)), A.el("small", null, "gastos")), A.h("", A.el("b", null, A.brl(Math.abs(left))), A.el("small", null, (left < 0 ? "acima de " : "sobram de ") + A.brl(v.v)))),
        A.h("track", A.el("i", { style: "width:" + A.pct(spent / v.v) + "%" })),
        A.el("p", { class: "hint" }, left > 0 ? "Cerca de " + A.brl(left / weeks) + " por semana até o fim do mês." : "A verba deste mês acabou."),
        limit ? A.h("field", A.el("label", { for: "fd_verba" }, "Limite do mês (R$)"), lim, A.btn("cta", saveLim, "Salvar limite")) : A.btn("link", () => { limit = true; A.render(); }, "Mudar limite")),
      A.h("panel", A.el("h3", null, "Lista de compras"),
        A.h("actions", [[7, "Semana"], [30, "Mês"]].map(([d, t]) => A.btn("pill small" + (span === d ? " on" : ""), () => { span = d; A.render(); }, t))),
        A.el("ul", { class: "shop" }, mine.map(food(false)), doc.extra.map(i => item(i.id, i.name, "", A.btn("link", () => put({ extra: doc.extra.filter(x => x.id !== i.id), got: { ...doc.got, [i.id]: false } }), "Remover")))),
        A.el("form", { class: "addstep", onsubmit: addItem }, add, A.el("button", { type: "submit", class: "pill" }, "Incluir")),
        paying ? A.el("form", { class: "field", novalidate: true, onsubmit: finish }, A.el("label", { for: "fd_pago" }, "Quanto deu a compra?"), paid, A.el("button", { type: "submit", class: "cta" }, "Somar aos gastos"), shopMsg ? A.el("p", { class: "msg", role: "status" }, shopMsg) : null)
          : n ? A.btn("cta", () => { paying = true; A.render(); }, "Finalizar compra (" + n + ")") : A.el("p", { class: "hint" }, "Marque o que pegou para finalizar a compra.")),
      home.length ? A.h("panel", A.el("h3", null, "Já tem em casa"), A.el("p", { class: "hint" }, "Vem no mercado da casa, fora desta verba."), A.el("ul", { class: "shop" }, home.map(food(true)))) : null,
      doc.buys.length ? A.h("panel", A.el("h3", null, "Compras do mês"), A.el("table", null, doc.buys.map((x, i) => A.el("tr", null, A.el("td", null, A.br(x.date)), A.el("td", null, A.brl(x.v)), A.el("td", null, A.btn("link", () => confirm("Apagar esta compra?") && put({ buys: doc.buys.filter((y, j) => j !== i) }), "Apagar")))))) : null];
  }

  /* ---------- cálculo ---------- */
  function calc(p) {
    const tmb = Math.round(10 * p.peso + 6.25 * p.altura - 5 * p.idade + (C.food.male ? 5 : -161));
    return { tmb, gasto: Math.round(tmb * Number(p.atividade)) };
  }
  function lastWeight() {
    const w = [...A.all("peso"), ...A.all("medidas")].filter(e => e.peso).sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id))[0];
    return (w && w.peso) || A.initial() || null;
  }
  let form = null;
  function profileForm() {
    if (!form) {
      const inp = {};
      const field = (k, label) => { inp[k] = A.el("input", { type: "text", inputmode: "decimal", id: "fp_" + k, maxlength: 6 }); return A.h("field", A.el("label", { for: "fp_" + k }, label), inp[k]); };
      const rows = [field("peso", "Peso de hoje (kg)"), field("altura", "Altura (cm)"), field("idade", "Idade")];
      inp.atividade = A.el("select", { id: "fp_at" }, WD.map(([v, t]) => A.el("option", { value: v }, t)));
      const kcal = field("kcal", "Meta de calorias por dia");
      const out = A.el("p", { class: "msg", role: "status" });
      const node = A.el("form", { novalidate: true }, rows, A.h("field", A.el("label", { for: "fp_at" }, "Sua rotina"), inp.atividade), kcal, A.el("button", { type: "submit", class: "cta" }, "Salvar o cálculo deste mês"), out);
      node.addEventListener("submit", ev => {
        ev.preventDefault(); if (!A.ready()) return;
        const p = { t: "perfil", atividade: inp.atividade.value };
        for (const [k, label, lo, hi] of [["peso", "Peso", 30, 300], ["altura", "Altura", 130, 220], ["idade", "Idade", 18, 90], ["kcal", "Meta", MIN_KCAL, 4000]]) {
          const v = Number(inp[k].value.trim().replace(",", "."));
          if (!(v >= lo && v <= hi)) { msg = label + ": digite um valor entre " + lo + " e " + hi + "."; out.textContent = msg; return; }
          p[k] = v;
        }
        msg = "Cálculo salvo.";
        A.save("fm_" + month(), { t: "metab", date: A.today(), peso: p.peso, ...calc(p), kcal: p.kcal });
        A.save("food_perfil", p);
      });
      form = { node, inp, out, filled: null };
    }
    const p = perfil(), stamp = JSON.stringify([p, lastWeight()]);
    if (form.filled !== stamp) {
      const m = A.all("medidas")[0];
      const v = { peso: lastWeight() || (p && p.peso), altura: (p && p.altura) || (m && m.altura), idade: p && p.idade, kcal: target() };
      for (const k in v) form.inp[k].value = v[k] ? String(v[k]).replace(".", ",") : "";
      if (p) form.inp.atividade.value = p.atividade;
      form.filled = stamp;
    }
    form.out.textContent = msg;
    return form.node;
  }
  function calcPart() {
    const p = perfil(), hist = A.all("metab"), r = p && calc(p), plan = sum(C.food.meals.flatMap(m => m.options[0].items)).kcal;
    return [r ? A.h("panel", A.el("h3", null, "Seu cálculo"),
      A.el("table", null, [["Metabolismo basal", r.tmb], ["Gasto estimado do dia", r.gasto], ["Sua meta", p.kcal], ["Déficit estimado", r.gasto - p.kcal]].map(([a, b]) => A.el("tr", null, A.el("td", null, a), A.el("td", null, b + " kcal")))),
      p.kcal < r.tmb - 100 ? A.el("p", { class: "msg" }, "A meta está bem abaixo do seu metabolismo basal. Converse com uma nutricionista antes de seguir assim.") : null,
      Math.abs(plan - p.kcal) > 150 ? A.el("p", { class: "msg" }, "O cardápio soma cerca de " + kc(plan) + " kcal e não muda sozinho com a meta. Ajuste as quantidades com uma nutricionista.") : null) : null,
      A.h("panel", A.el("h3", null, "Atualize todo mês"), profileForm(), A.el("p", { class: "hint" }, "Equação de Mifflin-St Jeor. É uma estimativa e não substitui uma nutricionista. Estes dados ficam só neste aparelho e entram no backup.")),
      hist.length ? A.h("panel", A.el("h3", null, "Mês a mês"), A.el("table", null, A.el("tr", null, ["Mês", "Peso", "Basal", "Meta"].map(x => A.el("th", null, x))),
        hist.map(e => A.el("tr", null, A.el("td", null, e.date.slice(5, 7) + "/" + e.date.slice(0, 4)), A.el("td", null, A.num(e.peso)), A.el("td", null, e.tmb), A.el("td", null, e.kcal))))) : null];
  }

  function view(api) {
    A = api; C = api.C;
    const parts = [["hoje", "Hoje", todayPart], ["receitas", "Receitas", recipesPart], ["compras", "Mercado", shopPart], ["calculo", "Meu cálculo", calcPart]];
    return [A.head("Alimentação", "Seu cardápio, com o que você gosta de comer."),
      A.h("foodtabs", parts.map(([k, label]) => A.btn("pill small" + (part === k ? " on" : ""), () => { part = k; open = null; msg = ""; paying = false; limit = false; A.render(); }, label))),
      parts.find(x => x[0] === part)[2]()];
  }
  return { summary, view, card };
})();
