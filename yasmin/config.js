window.CONFIG = (function () {
  const S = (id, cat, title, art, extra) => Object.assign({ id, cat, title, art }, extra);
  const C1 = "Carreira", C2 = "Bem-estar", C3 = "Casa, dinheiro e experiências";
  return {
    id: "yasmin", name: "Yasmin", weightTarget: 65,
    art: makeArt(["#f2c9cd", "#dc929d", "#77833a", "#47531f", "#fcf3ea"], "soft"),
    quotes: ["Um passo de cada vez também é caminho.", "Construa hoje um pedaço da vida que você desenhou.", "Constância vale mais que pressa.", "Cuidar de você também faz parte do projeto.", "Independência se constrói em camadas.", "O que é pequeno hoje sustenta o que vem depois.", "Comece pelo que cabe no seu dia."],
    habits: [{ k: "ingles", label: "Estudar inglês" }, { k: "redes", label: "TikTok e Instagram até 1h cada" }, { k: "doce", label: "Dia sem doce" }, { k: "refri", label: "Dia sem refrigerante" }, { k: "natural", label: "Usei o cabelo natural" }],
    logs: {
      peso: { title: "Peso e fotos de evolução", art: "care", button: "Registrar peso", fields: [{ k: "peso", label: "Peso (kg)", kind: "number", req: true }, { k: "foto", label: "Foto de evolução (opcional)", kind: "photo" }] },
      vaga: { title: "Candidaturas de estágio", art: "work", button: "Registrar candidatura", fields: [{ k: "onde", label: "Escritório ou vaga", kind: "text", req: true }, { k: "status", label: "Situação", kind: "select", options: ["Enviada", "Entrevista", "Aprovada", "Sem retorno", "Recusada"] }, { k: "obs", label: "Anotações (opcional)", kind: "text" }] },
      projeto: { title: "Portfólio e projetos autorais", art: "home", button: "Guardar avanço", fields: [{ k: "nome", label: "Projeto", kind: "text", req: true }, { k: "obs", label: "O que avançou", kind: "area" }, { k: "foto", label: "Imagem (opcional)", kind: "photo" }] },
      ugc: { title: "UGC e afiliados", art: "tech", button: "Registrar ação", fields: [{ k: "acao", label: "O que fiz", kind: "text", req: true }] },
      cabelo: { title: "Cabelo natural", art: "care", button: "Guardar foto", fields: [{ k: "foto", label: "Foto", kind: "photo", req: true }, { k: "obs", label: "Cuidados (opcional)", kind: "text" }] }
    },
    agenda: true,
    food: {
      kcal: 1500, budget: 200, pantry: ["arroz", "feijao", "moida"],
      meals: [
        { id: "cafe", name: "Café da manhã", time: "07:30", options: [{ name: "Crepioca", items: [["ovo", 50], ["goma", 30], ["mozarela", 30], ["melancia", 200]] }] },
        { id: "lanche1", name: "Lanche da manhã", options: [{ name: "Fruta", items: [["melao", 200]] }, { name: "Iogurte grego com fruta", items: [["grego", 100], ["melao", 150]] }] },
        { id: "almoco", name: "Almoço", time: "12:00", options: [{ name: "Prato", items: [["arroz", 100], ["feijao", 80], ["moida", 100], ["cabotia", 100]] }] },
        { id: "lanche2", name: "Lanche da tarde", time: "15:30", options: [{ name: "Sanduíche natural", items: [["pao", 50], ["frango", 60], ["requeijao", 20]] }, { name: "Rap10 de frango", items: [["rap10", 40], ["frango", 60], ["requeijao", 20], ["cenoura", 34]] }] },
        { id: "jantar", name: "Jantar", options: [{ name: "Rap10", items: [["rap10", 40], ["moida", 60], ["mozarela", 20], ["alface", 20], ["maionese", 12], ["molhos", 20]] }, { name: "Arroz e carne", items: [["arroz", 100], ["feijao", 80], ["moida", 100], ["cenouracoz", 100]] }] },
        { id: "sobremesa", name: "Sobremesa", options: [{ name: "Pudim diet", items: [["pudim", 125]] }] }
      ],
      recipes: [
        { id: "omeletecafe", group: "cafe", name: "Omelete com queijo e melão", replaces: ["cafe"], items: [["ovo", 100], ["mozarela", 20], ["melao", 200]], how: ["Bata os ovos com uma pitada de sal.", "Leve à frigideira em fogo baixo e tampe.", "Cubra com a mussarela, dobre e sirva com o melão."] },
        { id: "panqueca", group: "cafe", name: "Panqueca de banana", replaces: ["cafe", "lanche2"], items: [["ovo", 100], ["banana", 65]], how: ["Amasse a banana e misture com os ovos.", "Despeje pequenas porções na frigideira antiaderente.", "Vire quando as bordas firmarem."] },
        { id: "crepioca", group: "lanche", name: "Crepioca de frango com requeijão", replaces: ["jantar", "lanche2"], items: [["ovo", 50], ["goma", 30], ["frango", 60], ["requeijao", 20]], how: ["Bata o ovo com a goma até ficar liso.", "Despeje na frigideira antiaderente em fogo baixo e tampe.", "Vire quando firmar, recheie com o frango e o requeijão e dobre."] },
        { id: "escondidinho", group: "prato", name: "Escondidinho de cabotiá", replaces: ["almoco", "jantar"], items: [["cabotia", 250], ["moida", 100], ["mozarela", 20]], how: ["Cozinhe a abóbora e amasse com uma pitada de sal.", "Coloque a carne moída temperada no fundo de um pote.", "Cubra com o purê e a mussarela e leve ao forno ou micro-ondas até derreter."] },
        { id: "omelete", group: "prato", name: "Omelete de forno com queijo", replaces: ["jantar", "almoco"], items: [["ovo", 100], ["mozarela", 30], ["cenoura", 34], ["frango", 40]], how: ["Bata os ovos com uma pitada de sal.", "Misture o frango e a cenoura ralada.", "Cubra com a mussarela e asse em fogo médio até firmar."] },
        { id: "rapqueijo", group: "lanche", name: "Rap10 pizza de frigideira", replaces: ["jantar", "lanche2"], items: [["rap10", 40], ["frango", 60], ["mozarela", 30], ["molhos", 15]], how: ["Passe o ketchup no Rap10.", "Espalhe o frango e a mussarela.", "Tampe a frigideira em fogo baixo até o queijo derreter."] }
      ]
    },
    categories: [C1, C2, C3],
    goals: [
      S("estagio", C1, "Conseguir um estágio", "work", { prio: true, log: "vaga", steps: ["Escolher os melhores trabalhos da faculdade", "Montar o portfólio e revisar o currículo", "Enviar candidaturas e acompanhar respostas"] }),
      S("port", C1, "Ampliar o portfólio", "home", { log: "projeto", note: "Começando por quarto e sala.", steps: ["Fazer um projeto autoral pequeno"] }),
      S("renda", C1, "Renda própria com UGC e afiliados", "tech", { log: "ugc", steps: ["Escolher um nicho para UGC", "Gravar vídeos de amostra", "Montar um mini portfólio", "Abordar marcas toda semana"] }),
      S("orat", C1, "Fazer um curso de oratória", "read"),
      S("ing", C1, "Avançar no inglês", "travel"),
      S("peso", C2, "Chegar aos 65 kg", "care", { log: "peso", auto: a => { const ini = a.startW(); if (!ini) return [0, 0, "kg", "Informe o peso inicial"]; if (!a.entries("peso").length && ini <= 65) return [0, 0, "kg", "Registre uma pesagem"]; const max = Math.max(0, ini - 65); return max ? [Math.min(a.lost(), max), Math.round(max * 10) / 10, "kg"] : [1, 1, "kg", "Meta alcançada"]; } }),
      S("terapia", C2, "Começar a terapia", "care"),
      S("alim", C2, "Ter uma alimentação saudável", "care"),
      S("cab", C2, "Aceitar o cabelo natural e deixar crescer", "care", { log: "cabelo" }),
      S("redes", C2, "Reduzir o tempo nas redes", "tech"),
      S("morar", C3, "Morar juntos", "home", { prio: true, steps: ["Calcular aluguel, contas, mercado e custos de entrada", "Juntar o valor de entrada sem usar a reserva", "Acompanhar os planos de mudança"] }),
      S("reserva", C3, "Reserva de emergência", "money", { months: { key: "mes", title: "Meses em que separei o valor" }, note: "Os valores continuam na planilha." }),
      S("rio", C3, "Viajar para o Rio de Janeiro", "travel", { note: "Prioridade entre as viagens.", steps: ["Definir o orçamento das viagens"] }),
      S("interc", C3, "Intercâmbio", "travel", { note: "Definir destino e quanto guardar." }),
      S("pc", C3, "Trocar de PC", "tech"),
      S("cel", C3, "Trocar de celular", "tech")
    ],
    rewards: api => [["vaga", "Candidaturas enviadas", [1, 5, 10, 20], "candidaturas", "Primeira candidatura"], ["projeto", "Avanços no portfólio", [1, 5, 10, 20], "registros", "Primeiro avanço no portfólio"], ["ugc", "Ações de renda própria", [1, 10, 25, 50], "ações", "Primeira ação de renda própria"]].map(([t, title, steps, unit, firstLabel]) => {
      const l = api.entries(t).reverse();
      return { title, unit, value: l.length, max: steps[3], left: "para chegar", list: steps.map(n => ({ key: "marco_" + t + n, label: n === 1 ? firstLabel : n + (t === "projeto" ? " avanços no portfólio" : t === "ugc" ? " ações de renda própria" : " " + unit), need: n, on: l.length >= n, date: l[n - 1] && l[n - 1].date })) };
    }),
    winsSub: "Marcos que se liberam conforme você registra.",
    noReward: "Seus marcos são medalhas. Eles aparecem na linha do tempo, em Evolução.",
    homeStat: (api, el, f) => el("div", { class: "stats" },
      [[api.entries("vaga").length, "candidaturas"], [api.entries("projeto").length, "avanços no portfólio"], [Math.max(0, ...["ingles", "redes", "doce", "refri", "natural"].map(k => f.streak(f.habitDays(k)).cur)), "dias na maior sequência"]].map(([v, t]) => el("div", null, el("b", null, v), el("span", null, t)))),
    evolution: u => [u.weightChart(), u.compare("peso", "Fotos de evolução"), u.miniWeek(),
      u.periods([["Dias de inglês", [...u.habitDays("ingles")]], ["Redes no limite", [...u.habitDays("redes")]], ["Dias sem doce", [...u.habitDays("doce")]], ["Dias sem refrigerante", [...u.habitDays("refri")]], ["Dias de cabelo natural", [...u.habitDays("natural")]], ["Candidaturas", u.entries("vaga").map(e => e.date)], ["Portfólio", u.entries("projeto").map(e => e.date)], ["UGC e afiliados", u.entries("ugc").map(e => e.date)]]),
      u.weekly("vaga", "Candidaturas por semana"),
      u.head("Antes e depois"), u.compare("cabelo", "Cabelo"), u.compare("projeto", "Projetos")]
  };
})();
