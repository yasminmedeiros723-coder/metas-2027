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
    pudim: F("Pudim diet com leite desnatado", 56, 2.8, "doce", 125, "porção", "porções", { est: 1, buy: "pudim" }),
    paofr: F("Pão francês", 300, 8, "carbo", 50, "unidade", "unidades", { buy: "un", only: 1 }),
    macarrao: F("Macarrão (pesado cru)", 371, 10, "carbo", 80, "prato", "pratos", { only: 1 }),
    mandioca: F("Mandioca cozida", 125, .6, "carbo", 100, "pedaço médio", "pedaços médios", { only: 1 }),
    peito: F("Frango grelhado", 159, 32, "prot", 100, "filé médio", "filés médios", { only: 1 }),
    porco: F("Lombo de porco assado", 210, 35.7, "prot", 100, "fatia grossa", "fatias grossas", { only: 1 }),
    linguica: F("Linguiça de frango grelhada", 244, 18.2, "prot", 60, "gomo", "gomos", { only: 1 })
  };
  const WD = [["1.2", "Sedentária (quase sempre sentada)"], ["1.375", "Leve (1 a 3 treinos por semana)"], ["1.55", "Moderada (3 a 5 treinos por semana)"]];
  const minKcal = () => C.food.male ? 1500 : 1200;

  /* ---------- cardápio montado a partir do questionário ---------- */
  const GOSTOS = [["Proteínas", ["ovo", "peito", "frango", "moida", "patinho", "porco", "linguica", "atum"]], ["Carboidratos", ["arroz", "macarrao", "batata", "mandioca", "cuscuz", "goma", "pao", "paofr", "rap10"]],
    ["Feijão", ["feijao"]], ["Queijos e molhos", ["mozarela", "requeijao", "ricota", "maionese", "molhos"]], ["Frutas", ["banana", "melancia", "melao", "manga", "mamao", "uva"]],
    ["Legumes e folhas", ["cabotia", "cenoura", "abobrinha", "alface"]], ["Outros", ["grego", "pudim"]]];
  const MEALS = [["cafe", "Café da manhã", .22], ["lanche1", "Lanche da manhã", .1], ["almoco", "Almoço", .33], ["lanche2", "Lanche da tarde", .12], ["jantar", "Jantar", .28], ["ceia", "Ceia", .08]];
  const BASE = { ovo: 100, peito: 120, frango: 80, moida: 120, patinho: 120, porco: 100, linguica: 90, atum: 60, arroz: 150, macarrao: 80, batata: 200, mandioca: 150, cuscuz: 120, goma: 40, pao: 50, paofr: 50, rap10: 40, feijao: 100,
    mozarela: 30, requeijao: 20, ricota: 40, maionese: 12, molhos: 20, banana: 100, melancia: 250, melao: 200, manga: 120, mamao: 170, uva: 100, cabotia: 100, cenouracoz: 80, cenoura: 40, abobrinha: 100, alface: 20, grego: 100, pudim: 125 };
  const FRUTAS = ["banana", "melancia", "melao", "manga", "mamao", "uva"];
  const gosto = () => A.data().food_gosto;
  const fixed = k => (DB[k].x && DB[k].group === "lanche") || ["mozarela", "requeijao", "ricota", "maionese", "molhos", "alface", "feijao", "pudim", "grego"].includes(k);
  function portion(k, g) {
    if (k === "ovo") return Math.max(50, Math.round(g / 50) * 50);
    if (k === "rap10" || k === "paofr") return Math.max(1, Math.round(g / DB[k].ug)) * DB[k].ug;
    if (k === "pao") return Math.max(2, Math.round(g / 25)) * 25;
    return Math.max(5, Math.round(g / 5) * 5);
  }
  const base = k => BASE[k] || DB[k].ug;
  function scale(keys, kcal) {
    const all = sum(keys.map(k => [k, base(k)])).kcal, fix = sum(keys.filter(fixed).map(k => [k, base(k)])).kcal;
    const f = all > fix ? Math.min(2.2, Math.max(.6, (kcal - fix) / (all - fix))) : 1;
    return keys.map(k => [k, fixed(k) ? base(k) : portion(k, base(k) * f)]);
  }
  function built() {
    const q = gosto(); if (!q) return [];
    /* o que foi acrescentado vem primeiro, para aparecer no cardápio */
    /* quem marcou cenoura cozida recebe a crua */
    const likes = q.likes.map(k => k === "cenouracoz" ? "cenoura" : k);
    const has = (l, type) => [...(type ? mine(type) : []), ...l.filter(k => likes.includes(k))];
    const pick = (l, i, type) => { const x = has(l, type); return x.length ? x[i % x.length] : null; };
    const make = {
      cafe: i => [pick(["ovo", "frango", "atum"], i), pick(["paofr", "cuscuz", "pao", "goma"], i), pick(["mozarela", "requeijao", "ricota"], i), pick(FRUTAS, i, "fruta")],
      lanche1: i => [pick(FRUTAS, i + 1, "fruta"), i ? pick(["grego"], 0) : pick([], 0, "lanche")],
      almoco: i => [pick(["arroz", "macarrao", "mandioca", "batata"], i, "carbo"), has(["feijao"])[0], pick(["moida", "peito", "patinho", "porco", "linguica", "frango"], i, "prot"), pick(["cabotia", "cenoura", "abobrinha", "alface"], i, "legume")],
      lanche2: i => i === 0 && !mine("lanche").length && has(["pao", "rap10", "paofr", "goma"]).length && has(["frango", "atum", "ovo", "mozarela"]).length
        ? [pick(["pao", "rap10", "paofr", "goma"], 0), pick(["frango", "atum", "ovo", "mozarela"], 0), pick(["requeijao", "maionese"], 0)]
        : [pick(FRUTAS, i + 2, "fruta"), pick(["grego"], 0, "lanche")],
      /* jantar: um prato de comida de verdade ou um sanduíche, sem misturar os dois */
      jantar: i => {
        const bread = pick(["paofr", "pao", "rap10"], 0);
        if (i === 1 && bread) return [bread, pick(["frango", "moida", "patinho", "atum", "ovo"], 0, "prot"), pick(["mozarela", "requeijao"], 0), pick(["alface", "cenoura"], 0)];
        const carb = pick(["arroz", "macarrao", "mandioca", "batata", "cuscuz"], i + mine("carbo").length, "carbo");
        return [carb, carb === "arroz" ? has(["feijao"])[0] : null, pick(["frango", "peito", "patinho", "moida", "porco", "linguica", "ovo"], i + 1, "prot"), pick(["cenoura", "alface", "abobrinha", "cabotia"], i, "legume")];
      },
      ceia: i => [pick(["pudim", "grego"], i, "lanche"), pick(FRUTAS, i + 3, "fruta")]
    };
    /* lanches da manhã e da tarde: até três combinações de frutas, mais os lanches que a pessoa acrescentou */
    const snacks = (fr, start) => {
      const r = fr.map((_, i) => fr[(i + start) % fr.length]), out = [];
      for (let i = 0; i < r.length && out.length < 3; i += 2) out.push([r[i], r[i + 1] || (r.length > 1 ? r[0] : null)]);
      return [...out, ...mine("lanche").map(k => [k])];
    };
    const on = MEALS.filter(m => q.meals.includes(m[0])), total = on.reduce((a, m) => a + m[2], 0), goal = target();
    return on.map(([id, name, share]) => {
      const seen = new Set(), options = [];
      const fr = /^lanche/.test(id) ? has(FRUTAS, "fruta") : [];
      (fr.length ? snacks(fr, id === "lanche1" ? 0 : 1) : [0, 1].map(make[id])).forEach(list => {
        const keys = [...new Set(list.filter(Boolean))], sig = [...keys].sort().join();
        if (!keys.length || seen.has(sig)) return; seen.add(sig);
        options.push({ name: "Opção " + (options.length + 1), items: scale(keys, goal * share / total) });
      });
      return { id, name, options };
    }).filter(m => m.options.length);
  }
  /* alimentos que a pessoa acrescentou: entram na base com a chave x_ */
  const extras = () => (A.data().food_extra || { list: [] }).list;
  function loadExtras() {
    Object.keys(DB).filter(k => k.startsWith("x_")).forEach(k => delete DB[k]);
    extras().forEach(e => { DB[e.id] = F(e.n, e.kcal, e.p, e.type, e.g, "porção", "porções", { x: 1 }); });
  }
  const mine = type => extras().filter(e => e.type === type).map(e => e.id);
  const liked = k => k.startsWith("x_") || gosto().likes.includes(k);
  /* no cardápio fixo, o alimento vira uma opção da refeição escolhida, no lugar do item do mesmo tipo */
  const short = n => n.split(",").slice(0, 2).join(",");
  const fixedMeals = () => C.food.meals.map(m => {
    const add = extras().filter(e => e.meal === m.id);
    if (!add.length) return m;
    return { ...m, options: [...m.options, ...add.map(e => {
      const base = m.options[0].items, i = base.findIndex(([k]) => DB[k].group === e.type);
      return { name: short(e.n), items: i < 0 ? [[e.id, e.g]] : base.map(([k, g], j) => j === i ? [e.id, equivalent(k, g, e.id)] : [k, g]) };
    })] };
  });
  const meals = () => C.food.quiz ? built() : fixedMeals();
  const recipes = () => { const all = window.RECIPES || []; if (!C.food.quiz) return all; const q = gosto(); return q ? all.filter(r => r.items.every(([k]) => q.likes.includes(k))) : []; };
  let A, C, part = "hoje", open = null, msg = "";

  const rawG = (k, g) => Math.round(g / DB[k].raw / 5) * 5;
  const half = x => Math.max(.5, Math.round(x * 2) / 2);
  const measure = (k, g) => { const f = DB[k]; if (f.x) return A.num(g) + " g"; const n = half(g / f.ug); return A.num(n) + " " + (n > 1 ? f.u2 : f.u1) + " (" + A.num(g) + " g" + (f.raw ? " pronta, cerca de " + rawG(k, g) + " g crua" : "") + ")"; };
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
    if (typeof v === "string") { const r = recipes().find(x => "r:" + x.id === v); if (r) return { key: v, name: r.name, items: r.items }; }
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
    meals().forEach(m => { const l = mealItems(m, d).map(x => [x.k, x.g]); all.push(...l); if (d.done.includes(m.id)) done.push(...l); });
    return { all: sum(all), done: sum(done), meals: d.done.length };
  }

  function card(api) {
    A = api; C = api.C; loadExtras();
    if (C.food.quiz && !gosto()) return A.btn("panel foodcard", () => A.go("comida"), A.h("foodcard-top", A.el("h3", null, "Alimentação"), A.icon("right")), A.el("p", { class: "hint" }, "Responda o questionário para montar o cardápio."));
    const t = totals(), old = !A.data()["fm_" + month()];
    return A.btn("panel foodcard", () => A.go("comida"),
      A.h("foodcard-top", A.el("h3", null, "Alimentação"), A.icon("right")),
      A.el("p", null, A.el("b", null, kc(t.done.kcal)), " de " + target() + " kcal hoje"),
      A.h("track", A.el("i", { style: "width:" + A.pct(t.done.kcal / target()) + "%" })),
      A.el("p", { class: "hint" }, t.meals + " de " + meals().length + " refeições registradas" + (old ? ". Falta o cálculo deste mês." : "")));
  }

  function summary(api) {
    A = api; C = api.C; loadExtras();
    if (C.food.quiz && !gosto()) return "Questionário";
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
        const f = DB[x.k], same = Object.keys(DB).filter(k => k !== x.k && DB[k].group === DB[x.base[0]].group && (C.food.quiz ? liked(k) : !DB[k].only));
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
      t.all.kcal < minKcal() ? A.el("p", { class: "msg" }, "O cardápio de hoje ficou abaixo de " + minKcal() + " kcal. Volte alguma troca ou acrescente uma refeição.") : null),
      meals().map(mealPanel),
      A.el("p", { class: "hint" }, "Trocas e opções valem só para hoje. Pese carne, arroz e feijão já prontos."),
      C.food.quiz ? null : [extraForm(), extraList()]];
  }

  /* ---------- receitas ---------- */
  let openRec = null;
  const GROUPS = [["cafe", "Café da manhã"], ["lanche", "Lanches"], ["prato", "Almoço e jantar"]];
  function stars(r) {
    const doc = A.data().food_notas || { t: "notas", n: {} }, v = doc.n[r.id] || 0;
    return A.h("stars", [1, 2, 3, 4, 5].map(i => A.btn(i <= v ? "on" : "", () => A.ready() && A.save("food_notas", { ...doc, n: { ...doc.n, [r.id]: i === v ? 0 : i } }), A.icon("star"), A.el("span", { class: "sr" }, "Nota " + i + " de 5"))));
  }
  /* abre logo abaixo da linha do cartão e leva a tela até lá */
  function toggleRec(id) {
    openRec = openRec === id ? null : id; A.render();
    const box = document.querySelector(".rdetail");
    if (box) box.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  function recipeCard(r) {
    const s = sum(r.items), slot = "rec_" + r.id, photo = A.cover(slot), web = (window.PHOTOS || {})[r.id];
    const remote = !photo && web ? A.el("img", { class: "rimg", src: web.u, alt: "Foto ilustrativa de " + r.name, loading: "lazy", crossorigin: "anonymous", referrerpolicy: "no-referrer" }) : null;
    /* tocar na foto (ou no espaço sem foto) também abre a receita */
    const tap = node => { node.addEventListener("click", () => toggleRec(r.id)); return node; };
    const pic = photo ? tap(A.el("img", { class: "rimg", src: photo, alt: r.name })) : remote ? tap(remote) : tap(A.h("rimg"));
    if (remote) remote.addEventListener("error", () => remote.replaceWith(tap(A.h("rimg"))));
    return A.h("rcard",
      A.editable("rcover", slot, r.name, pic),
      A.btn("rtitle", () => toggleRec(r.id), A.el("strong", null, r.name), A.el("small", null, Math.round(s.p) + " g de proteína, " + kc(s.kcal) + " kcal"), A.el("small", { class: "see" }, openRec === r.id ? "Fechar" : "Ver receita")),
      stars(r));
  }
  const tudo = q => A.el("a", { class: "pill wide outlink", href: "https://www.tudogostoso.com.br/busca?q=" + encodeURIComponent(q), target: "_blank", rel: "noopener noreferrer" }, "Ver no TudoGostoso");
  function credit(r) {
    const w = (window.PHOTOS || {})[r.id];
    return w && !A.cover("rec_" + r.id) ? A.el("p", { class: "hint credit" }, "Foto ilustrativa: " + w.a + ", " + w.l + ", ", A.el("a", { href: w.p, target: "_blank", rel: "noopener noreferrer" }, "Wikimedia Commons"), ". Recortada no app.") : null;
  }
  /* receitas salvas pela pessoa: link e anotações ficam só no aparelho */
  const saved = () => (A.data().food_minhas || { list: [] }).list;
  let mineBox = null;
  function savedForm() {
    if (mineBox) return mineBox;
    const n = A.el("input", { type: "text", id: "mr_n", maxlength: 60 }), u = A.el("input", { type: "url", id: "mr_u", maxlength: 300, placeholder: "https://" }), o = A.el("textarea", { id: "mr_o", rows: 3, maxlength: 800 });
    const out = A.el("p", { class: "msg", role: "status" });
    const field = (id, label, node) => A.h("field", A.el("label", { for: id }, label), node);
    mineBox = A.h("panel", A.el("h3", null, "Salvar uma receita"), field("mr_n", "Nome da receita", n), field("mr_u", "Link (opcional)", u), field("mr_o", "Suas anotações (opcional)", o),
      A.btn("cta", () => {
        if (!A.ready()) return;
        const url = u.value.trim();
        if (!n.value.trim()) { out.textContent = "Escreva o nome da receita."; return; }
        if (url && !/^https?:\/\/\S+$/.test(url)) { out.textContent = "O link precisa começar com https://"; return; }
        const item = { id: "r" + Date.now(), n: n.value.trim(), u: url, o: o.value.trim() };
        n.value = u.value = o.value = ""; out.textContent = "Receita salva.";
        A.save("food_minhas", { t: "minhas", list: [item, ...saved()] });
      }, "Salvar receita"), out);
    return mineBox;
  }
  function savedList() {
    const list = saved();
    return list.length ? [A.el("h3", { class: "cat" }, "Minhas receitas"), list.map(x => A.h("panel", A.el("h3", null, x.n),
      x.o ? A.el("p", { class: "note" }, x.o) : null,
      /^https?:\/\//.test(x.u) ? A.el("a", { class: "pill wide outlink", href: x.u, target: "_blank", rel: "noopener noreferrer" }, "Abrir receita") : null,
      A.btn("link", () => confirm("Apagar esta receita?") && A.save("food_minhas", { t: "minhas", list: saved().filter(y => y.id !== x.id) }), "Apagar")))] : null;
  }

  function recipeDetail(r) {
    const d = dayDoc(), slots = meals().filter(m => r.replaces.includes(m.id));
    return A.h("panel rdetail", A.h("food-row", A.el("h3", null, r.name), A.btn("link", () => toggleRec(r.id), "Fechar")),
      A.el("ul", { class: "foods" }, r.items.map(([k, g]) => A.el("li", null, A.h("food-row", A.h("", A.el("strong", null, DB[k].n), A.el("small", null, measure(k, g))))))),
      A.el("ol", { class: "how" }, r.how.map(x => A.el("li", null, x))),
      tudo(r.name), credit(r),
      A.h("actions", slots.map(m => { const on = d.opt[m.id] === "r:" + r.id; return A.btn("pill small" + (on ? " on" : ""), () => setDay({ opt: { ...d.opt, [m.id]: on ? 0 : "r:" + r.id } }), on ? "Usando no " + m.name.toLowerCase() : "Usar hoje no " + m.name.toLowerCase()); })));
  }
  function recipesPart() {
    return [savedList(), savedForm(), suggested()];
  }
  function suggested() {
    if (!recipes().length) return A.h("panel", A.el("p", { class: "hint" }, "Nenhuma receita combina só com o que foi marcado. Refaça o questionário marcando mais alimentos."));
    return GROUPS.map(([g, title]) => {
      const list = recipes().filter(r => r.group === g), at = list.findIndex(r => r.id === openRec), cards = list.map(recipeCard);
      if (at >= 0) cards.splice(Math.min(cards.length, at - at % 2 + 2), 0, recipeDetail(list[at]));
      return list.length ? [A.el("h3", { class: "cat" }, title), A.h("rgrid", cards)] : null;
    });
  }

  /* ---------- mercado ---------- */
  let span = 7, paying = false, limit = false, shopMsg = "";
  function shopList(days) {
    const g = {};
    meals().forEach(m => m.options[0].items.forEach(([k, q]) => g[k] = (g[k] || 0) + q * days));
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
        A.h("money", A.h("", A.el("b", null, A.brl(spent)), A.el("small", null, "gastos")), v.v ? A.h("", A.el("b", null, A.brl(Math.abs(left))), A.el("small", null, (left < 0 ? "acima de " : "sobram de ") + A.brl(v.v))) : null),
        A.h("track", A.el("i", { style: "width:" + A.pct(v.v ? spent / v.v : 0) + "%" })),
        A.el("p", { class: "hint" }, !v.v ? "Defina um limite para ver quanto sobra." : left > 0 ? "Cerca de " + A.brl(left / weeks) + " por semana até o fim do mês." : "A verba deste mês acabou."),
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
        for (const [k, label, lo, hi] of [["peso", "Peso", 30, 300], ["altura", "Altura", 130, 220], ["idade", "Idade", 18, 90], ["kcal", "Meta", minKcal(), 4000]]) {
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
    const p = perfil(), hist = A.all("metab"), r = p && calc(p), plan = sum(meals().flatMap(m => m.options[0].items)).kcal;
    return [r ? A.h("panel", A.el("h3", null, "Seu cálculo"),
      A.el("table", null, [["Metabolismo basal", r.tmb], ["Gasto estimado do dia", r.gasto], ["Sua meta", p.kcal], ["Déficit estimado", r.gasto - p.kcal]].map(([a, b]) => A.el("tr", null, A.el("td", null, a), A.el("td", null, b + " kcal")))),
      p.kcal < r.tmb - 100 ? A.el("p", { class: "msg" }, "A meta está bem abaixo do seu metabolismo basal. Converse com uma nutricionista antes de seguir assim.") : null,
      Math.abs(plan - p.kcal) > 150 ? A.el("p", { class: "msg" }, "O cardápio soma cerca de " + kc(plan) + " kcal e não muda sozinho com a meta. Ajuste as quantidades com uma nutricionista.") : null) : null,
      A.h("panel", A.el("h3", null, "Atualize todo mês"), profileForm(), A.el("p", { class: "hint" }, "Equação de Mifflin-St Jeor. É uma estimativa e não substitui uma nutricionista. Estes dados ficam só neste aparelho e entram no backup.")),
      hist.length ? A.h("panel", A.el("h3", null, "Mês a mês"), A.el("table", null, A.el("tr", null, ["Mês", "Peso", "Basal", "Meta"].map(x => A.el("th", null, x))),
        hist.map(e => A.el("tr", null, A.el("td", null, e.date.slice(5, 7) + "/" + e.date.slice(0, 4)), A.el("td", null, A.num(e.peso)), A.el("td", null, e.tmb), A.el("td", null, e.kcal))))) : null];
  }

  const TYPES = [["prot", "Proteína (carne, frango, peixe, ovo)"], ["carbo", "Carboidrato (arroz, massa, pão, feijão)"], ["fruta", "Fruta"], ["legume", "Legume ou verdura"], ["lanche", "Lanche, doce ou bebida"]];
  const PORTION = { prot: 120, carbo: 120, fruta: 150, legume: 80, lanche: 50 };
  const plain = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  let extraBox = null;
  function extraForm() {
    if (extraBox) return extraBox;
    const q = A.el("input", { type: "text", id: "ex_q", maxlength: 40, placeholder: "Ex.: strogonoff, coxinha, lasanha", autocomplete: "off" });
    const found = A.el("div", { class: "swaps" }), more = A.el("div", null), out = A.el("p", { class: "msg", role: "status" });
    function choose(item) {
      const name = A.el("input", { type: "text", id: "ex_n", maxlength: 60, value: item ? item[0] : q.value.trim() });
      const kcal = A.el("input", { type: "text", inputmode: "decimal", id: "ex_k", maxlength: 4, value: item ? String(item[1]) : "" });
      const type = A.el("select", { id: "ex_t" }, TYPES.map(([v, t]) => A.el("option", { value: v }, t))); type.value = item ? item[3] : "lanche";
      const g = A.el("input", { type: "text", inputmode: "numeric", id: "ex_g", maxlength: 4, value: String(PORTION[type.value]) });
      type.addEventListener("change", () => { g.value = String(PORTION[type.value]); });
      const slot = C.food.quiz ? null : A.el("select", { id: "ex_m" }, C.food.meals.map(m => A.el("option", { value: m.id }, m.name)));
      const field = (id, label, node) => A.h("field", A.el("label", { for: id }, label), node);
      found.replaceChildren(); out.textContent = "";
      more.replaceChildren(field("ex_n", "Nome", name), item ? A.el("p", { class: "hint" }, item[1] + " kcal e " + A.num(item[2]) + " g de proteína em 100 g (tabela TACO).") : field("ex_k", "Calorias em 100 g (está no rótulo)", kcal),
        field("ex_t", "Que tipo de alimento é?", type), field("ex_g", "Quanto você come de uma vez (gramas)", g),
        slot ? field("ex_m", "Em qual refeição entra?", slot) : null,
        A.btn("cta", () => {
          if (!A.ready()) return;
          const k = item ? item[1] : Number(kcal.value.replace(",", ".")), grams = Math.round(Number(g.value.replace(",", ".")));
          if (!name.value.trim()) { out.textContent = "Escreva o nome do alimento."; return; }
          if (!(k >= 1 && k <= 900)) { out.textContent = "Calorias: digite um valor entre 1 e 900."; return; }
          if (!(grams >= 5 && grams <= 1000)) { out.textContent = "Quantidade: digite entre 5 e 1000 gramas."; return; }
          const e = { id: "x_" + Date.now(), n: name.value.trim(), kcal: k, p: item ? item[2] : 0, type: type.value, g: grams };
          if (slot) e.meal = slot.value;
          q.value = ""; more.replaceChildren(); out.textContent = e.n + (slot ? " virou uma opção de " + slot.selectedOptions[0].textContent.toLowerCase() + "." : " entrou no cardápio.");
          A.save("food_extra", { t: "extras", list: [e, ...extras()] });
        }, "Adicionar ao cardápio"));
    }
    q.addEventListener("input", () => {
      more.replaceChildren(); out.textContent = "";
      const words = plain(q.value).split(/[^a-z0-9]+/).filter(w => w.length > 1);
      if (!words.length) { found.replaceChildren(); return; }
      const list = (window.TACO || []).filter(x => words.every(w => plain(x[0]).includes(w))).slice(0, 8);
      found.replaceChildren(...list.map(x => A.btn("swap", () => choose(x), A.el("span", null, x[0]), A.el("small", null, x[1] + " kcal em 100 g"))),
        A.btn("swap", () => choose(null), A.el("span", null, "Não achei, cadastrar pelo rótulo")));
    });
    q.addEventListener("keydown", e => { if (e.key === "Enter") e.preventDefault(); });
    extraBox = A.h("panel extras", A.el("h3", null, "Outros alimentos"), A.el("p", { class: "hint" }, "Digite uma comida que não está na lista e toque na opção."), A.h("field", A.el("label", { for: "ex_q" }, "Procurar alimento"), q), found, more, out);
    return extraBox;
  }
  function extraList() {
    const list = extras();
    return list.length ? A.h("panel", A.el("h3", null, "Acrescentados por você"), A.el("ul", { class: "shop" }, list.map(e => A.el("li", null,
      A.h("shop-txt", A.el("span", null, e.n), A.el("small", null, e.meal ? (C.food.meals.find(m => m.id === e.meal) || {}).name : e.g + " g, " + Math.round(e.kcal * e.g / 100) + " kcal")),
      A.btn("link", () => { if (!A.ready()) return; A.save("food_extra", { t: "extras", list: extras().filter(x => x.id !== e.id) }); if (A.data()[dayId()]) A.save(dayId(), { ...dayDoc(), opt: {}, swap: {} }); }, "Remover"))))) : null;
  }
  let quiz = null, editing = false;
  function quizPart() {
    if (!quiz) {
      const q = gosto() || {}, p = perfil() || {}, v = A.data().food_verba, inp = {};
      const field = (k, label, val) => { inp[k] = A.el("input", { type: "text", inputmode: "decimal", id: "q_" + k, maxlength: 7, value: val ? String(val).replace(".", ",") : "" }); return A.h("field", A.el("label", { for: "q_" + k }, label), inp[k]); };
      const boxes = [], mboxes = [];
      const box = (list, key, label, on) => { const i = A.el("input", { type: "checkbox", id: "q_" + list.name + key, value: key }); i.checked = on; list.items.push(i); return A.el("label", { class: "qchip", for: "q_" + list.name + key }, i, A.el("span", null, label)); };
      const L = { name: "l", items: boxes }, M = { name: "m", items: mboxes };
      const likes = GOSTOS.map(([title, keys]) => A.el("fieldset", null, A.el("legend", null, title), A.h("qchips", keys.map(k => box(L, k, DB[k].n.replace(/ \(.*\)| pronta| cozid[oa]| com leite desnatado/g, ""), (q.likes || []).includes(k))))));
      const when = A.el("fieldset", null, A.el("legend", null, "Quais refeições você faz?"), A.h("qchips", MEALS.map(m => box(M, m[0], m[1], (q.meals || ["cafe", "almoco", "lanche2", "jantar"]).includes(m[0])))));
      inp.at = A.el("select", { id: "q_at" }, WD.map(([val, text]) => A.el("option", { value: val }, text))); if (p.atividade) inp.at.value = p.atividade;
      inp.nao = A.el("textarea", { id: "q_nao", rows: 2, maxlength: 300 }); inp.nao.value = q.nao || "";
      const out = A.el("p", { class: "msg", role: "status" });
      const node = A.el("form", { class: "quiz", novalidate: true },
        A.h("panel", A.el("h3", null, "Sobre você"), field("peso", "Peso de hoje (kg)", lastWeight()), field("altura", "Altura (cm)", p.altura), field("idade", "Idade", p.idade),
          A.h("field", A.el("label", { for: "q_at" }, "Sua rotina"), inp.at)),
        A.h("panel", A.el("h3", null, "Marque só o que você gosta de comer"), likes),
        A.h("panel", when, A.h("field", A.el("label", { for: "q_nao" }, "O que você não come de jeito nenhum"), inp.nao),
          field("verba", "Dinheiro por mês para o mercado (opcional)", v && v.v), A.el("button", { type: "submit", class: "cta" }, "Montar meu cardápio"), out));
      node.addEventListener("submit", ev => {
        ev.preventDefault(); if (!A.ready()) return;
        const n = {};
        for (const [k, label, lo, hi] of [["peso", "Peso", 30, 300], ["altura", "Altura", 130, 220], ["idade", "Idade", 18, 90]]) {
          n[k] = Number(inp[k].value.trim().replace(",", "."));
          if (!(n[k] >= lo && n[k] <= hi)) { out.textContent = label + ": digite um valor entre " + lo + " e " + hi + "."; return; }
        }
        const picked = boxes.filter(i => i.checked).map(i => i.value), when = mboxes.filter(i => i.checked).map(i => i.value);
        const group = i => GOSTOS[i][1].some(k => picked.includes(k));
        if (!group(0) || !group(1)) { out.textContent = "Marque pelo menos uma proteína e um carboidrato."; return; }
        if (when.length < 3) { out.textContent = "Marque pelo menos três refeições."; return; }
        const atividade = inp.at.value, r = calc({ ...n, atividade }), kcal = Math.max(minKcal(), Math.round((r.gasto - 500) / 50) * 50), verba = money(inp.verba.value) || 0;
        editing = false; quiz = null; part = "hoje";
        A.save("food_gosto", { t: "gosto", date: A.today(), likes: picked, meals: when, nao: inp.nao.value.trim() });
        A.save("food_perfil", { t: "perfil", ...n, atividade, kcal });
        A.save("fm_" + month(), { t: "metab", date: A.today(), peso: n.peso, ...r, kcal });
        A.save("food_verba", { t: "verba", casa: {}, ...A.data().food_verba, v: verba });
        if (A.data()[dayId()]) A.save(dayId(), { ...dayDoc(), opt: {}, swap: {} });
        window.scrollTo(0, 0);
      });
      quiz = node;
    }
    return [extraForm(), extraList(), quiz, gosto() ? A.btn("pill wide", () => { editing = false; quiz = null; A.render(); }, "Voltar sem mudar") : null];
  }

  function view(api) {
    A = api; C = api.C; loadExtras();
    const parts = [["hoje", "Hoje", todayPart], ["receitas", "Receitas", recipesPart], ["compras", "Mercado", shopPart], ["calculo", "Meu cálculo", calcPart]];
    if (C.food.quiz && (!gosto() || editing)) return [A.head("Alimentação", "Responda para o app montar o cardápio com o que você gosta."), quizPart()];
    const q = C.food.quiz && gosto();
    return [A.head("Alimentação", "Seu cardápio, com o que você gosta de comer."),
      A.h("foodtabs", parts.map(([k, label]) => A.btn("pill small" + (part === k ? " on" : ""), () => { part = k; open = null; msg = ""; paying = false; limit = false; A.render(); }, label))),
      parts.find(x => x[0] === part)[2](),
      q && part === "hoje" ? [extraForm(), extraList(),
        q.nao ? A.h("panel", A.el("h3", null, "Não come"), A.el("p", { class: "hint" }, q.nao)) : null,
        A.btn("pill wide", () => { editing = true; quiz = null; A.render(); window.scrollTo(0, 0); }, "Refazer questionário")] : null];
  }
  return { summary, view, card };
})();
