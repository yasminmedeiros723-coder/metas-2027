window.CONFIG = (function () {
  const S = (id, cat, title, art, extra) => Object.assign({ id, cat, title, art }, extra);
  const C1 = "Corpo", C2 = "Mente e criação", C3 = "Nossa vida";
  return {
    id: "gabriel", name: "Gabriel",
    agenda: { fac: false, areas: [["treino", "Treino"], ["saude", "Saúde"], ["casa", "Casa"], ["renda", "Trabalho"], ["pessoal", "Pessoal"]] },
    food: { quiz: true, male: true, kcal: 2000, budget: 0, pantry: [] },
    art: makeArt(["#141012", "#4e1218", "#e3d9cc", "#d62f3a", "#342b2e"], "dojo"),
    ranks: [["Genin", 0], ["Chunin", .2], ["Jonin", .4], ["Anbu", .6], ["Hokage", .85]],
    look: { short: "#121012", ondas: 1 },
    words: { "Metas em foco": "Missões em foco", "Hábitos de hoje": "Treino diário", "Metas de 2027": "Missões de 2027", "Próximas conquistas": "Próximas recompensas", "Metas": "Missões", "Sua evolução": "Seu caminho" },
    quotes: ["Todo mestre já foi iniciante.", "Um selo de cada vez.", "Treino de hoje, força de amanhã.", "Seu caminho ninja se faz todo dia.", "Caiu, levanta e treina de novo.", "Missão dada, missão cumprida.", "Paciência também é técnica."],
    habits: [{ k: "ingles", label: "15 minutos de inglês" }, { k: "desenho", label: "15 minutos de desenho" }, { k: "leitura", label: "15 minutos de leitura" }, { k: "refri", label: "Sem refrigerante" }],
    logs: {
      treino: { title: "Check-in do muay thai", art: "train", button: "Fazer check-in", fields: [{ k: "foto", label: "Foto depois do treino", kind: "photo", req: true }, { k: "obs", label: "Como foi (opcional)", kind: "text" }] },
      peso: { title: "Peso e evolução", art: "body", button: "Registrar peso", fields: [{ k: "peso", label: "Peso (kg)", kind: "number", req: true }, { k: "foto", label: "Foto de evolução (opcional)", kind: "photo" }] },
      livro: { title: "Livros terminados", art: "read", button: "Registrar livro", fields: [{ k: "nome", label: "Nome do livro", kind: "text", req: true }, { k: "resumo", label: "O que você entendeu, em poucas linhas", kind: "area", req: true }] },
      desenho: { title: "Meus desenhos", art: "draw", button: "Guardar desenho", fields: [{ k: "foto", label: "Foto do desenho", kind: "photo", req: true }, { k: "obs", label: "O que treinou (opcional)", kind: "text" }] },
      consulta: { title: "Acompanhamento", art: "care", button: "Registrar consulta", fields: [{ k: "com", label: "Com quem", kind: "select", options: ["Psiquiatra", "Terapeuta"] }, { k: "obs", label: "Anotações (opcional)", kind: "area" }] }
    },
    categories: [C1, C2, C3],
    goals: [
      S("m32", C1, "Perder 32 kg", "body", { prio: true, log: "peso", auto: a => [a.lost(), 32, "kg"] }),
      S("muay", C1, "30 treinos de muay thai", "train", { prio: true, log: "treino", note: "Um treino toda semana, no mínimo.", auto: a => [Math.min(30, a.entries("treino").length), 30, "treinos"] }),
      S("l8", C2, "Ler 8 livros", "read", { log: "livro", auto: a => [Math.min(8, a.entries("livro").length), 8, "livros"] }),
      S("des", C2, "Ficar bom nos desenhos", "draw", { log: "desenho" }),
      S("trat", C2, "Acompanhamento com psiquiatra e terapeuta", "care", { log: "consulta" }),
      S("morar", C3, "Morar juntos", "home", { prio: true }),
      S("extra", C3, "Todo dinheiro extra vai para a mudança", "money", { note: "Compromisso do ano. O valor fica na planilha." }),
      S("reserva", C3, "Reserva de emergência: R$ 300 por mês", "money", { months: { key: "mes", title: "Meses em que guardei R$ 300" } }),
      S("rio", C3, "Viajar para o Rio de Janeiro", "travel", { note: "R$ 300 por mês para a viagem.", months: { key: "viagem", title: "Meses em que guardei R$ 300 para a viagem" } }),
      S("cel1", C3, "Trocar o celular pessoal", "tech"),
      S("cel2", C3, "Trocar o celular de trabalho", "tech")
    ],
    rewards: api => {
      const kg = api.lost(), peso = api.entries("peso").reverse(), lv = api.entries("livro").reverse(), tr = api.entries("treino").reverse();
      const kgDate = m => { const e = peso.find(x => api.startW() - x.peso >= m - 0.05); return e && e.date; };
      const item = (key, label, need, value, date) => ({ key, label, need, on: value >= need, date, claim: true });
      return [
        { title: "Mangás do Naruto", value: kg, max: 32, unit: "kg", left: "kg para liberar", list: [5, 10, 15, 20, 25, 30, 32].map((m, i) => item("manga" + m, "Mangá " + (i + 1) + ": " + m + " kg", m, kg, kgDate(m))) },
        { title: "R$ 100 para jogos", value: lv.length, max: 8, unit: "livros", left: "livros para liberar", list: [2, 4, 6, 8].map(n => item("jogo" + n, "R$ 100 aos " + n + " livros", n, lv.length, lv[n - 1] && lv[n - 1].date)) },
        { title: "GTA 6", value: tr.length, max: 30, unit: "treinos", left: "treinos para liberar", list: [item("gta", "GTA 6", 30, tr.length, tr[29] && tr[29].date)] }
      ];
    },
    winsSub: "Sete mangás, quatro prêmios em dinheiro e um GTA 6.",
    noReward: "Quando receber um prêmio, marque aqui em cima. Ele fica guardado nesta lista.",
    homeStat: (api, el) => el("div", { class: "stats" },
      [[api.lost().toLocaleString("pt-BR"), "de 32 kg"], [api.entries("treino").length, "de 30 treinos"], [api.entries("livro").length, "de 8 livros"]].map(([v, t]) => el("div", null, el("b", null, v), el("span", null, t)))),
    evolution: u => {
      const draws = u.entries("desenho").filter(e => typeof e.foto === "string" && e.foto.startsWith("data:image/"));
      return [u.weightChart(), u.weekly("treino", "Treinos por semana"),
        u.periods([["Treinos", u.entries("treino").map(e => e.date)], ["Livros", u.entries("livro").map(e => e.date)], ["Desenhos guardados", u.entries("desenho").map(e => e.date)], ["Dias de desenho", [...u.habitDays("desenho")]], ["Dias de inglês", [...u.habitDays("ingles")]], ["Dias de leitura", [...u.habitDays("leitura")]], ["Dias sem refrigerante", [...u.habitDays("refri")]], ["Consultas", u.entries("consulta").map(e => e.date)]]),
        u.head("Antes e depois"), u.compare("peso", "Corpo"), u.compare("desenho", "Desenhos"),
        u.head("Galeria dos treinos"),
        u.entries("treino").length ? u.h("gallery", u.entries("treino").slice(0, 12).filter(e => String(e.foto).startsWith("data:image/")).map(e => u.el("figure", null, u.el("img", { src: e.foto, alt: "Treino de " + u.br(e.date) }), u.el("figcaption", null, u.br(e.date))))) : u.empty("As fotos dos check-ins aparecem aqui.", "Fazer check-in", () => u.openLog("treino"))];
    }
  };
})();
