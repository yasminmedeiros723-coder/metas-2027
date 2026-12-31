/* Ilustrações originais em SVG. Cada app usa a própria paleta. */
window.makeArt = function (P, style) {
  return function (kind, el) {
    const [bg, a, b, c, d] = P;
    const R = (x, y, w, h, f, o) => el("rect", { x, y, width: w, height: h, fill: f, opacity: o });
    const Ci = (cx, cy, r, f, o) => el("circle", { cx, cy, r, fill: f, opacity: o });
    const Pa = (dd, f, s, w) => el("path", { d: dd, fill: f || "none", stroke: s, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" });
    const leaves = (x, y, s, f) => el("g", { transform: `translate(${x} ${y}) scale(${s})` }, Pa("M0 90 C8 50 4 20 24 -10", null, f, 2),
      [[4, 62, -50], [8, 46, 40], [9, 30, -45], [14, 16, 45], [17, 2, -35], [24, -10, 20]].map(([px, py, r]) => el("path", { d: "M0 0C6-9 18-9 25 0C18 9 6 9 0 0Z", fill: f, transform: `translate(${px} ${py}) rotate(${r - 45})` })));
    const arch = (x, y, w, h, f) => Pa(`M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}Z`, f);
    let k = [R(0, 0, 400, 300, bg)];
    const soft = style === "soft";
    if (soft) {
      // moodboard: arcos, sol, sombras e papel
      const base = [R(0, 225, 400, 75, a, .55)];
      const scenes = {
        hero: [arch(40, 40, 150, 260, a), arch(58, 62, 114, 240, d), Ci(115, 128, 36, b), arch(215, 110, 130, 190, c), R(232, 190, 96, 110, a), leaves(300, 120, 1.700, b), Pa("M0 262C90 230 170 290 400 238V300H0Z", c)],
        work: [...base, R(70, 80, 190, 160, d), Pa("M95 210V135l55-35 55 35v75M130 210v-45h40v45M80 225h170", null, c, 3), Ci(310, 90, 42, a), leaves(315, 130, 1.200, b), Pa("M250 250l90-95", null, c, 8)],
        money: [...base, arch(150, 60, 120, 200, b), Ci(105, 210, 42, a), Ci(105, 196, 42, d), Ci(105, 182, 42, a), Ci(310, 80, 34, c), leaves(290, 140, 1.100, c)],
        home: [...base, Pa("M70 260V140L180 70l110 70v120Z", d), arch(150, 160, 60, 100, c), R(95, 160, 36, 36, a), R(228, 160, 36, 36, a), Ci(330, 70, 30, b), leaves(305, 150, 1.300, b)],
        travel: [Ci(285, 95, 50, b), Pa("M0 205C80 185 130 225 220 200S340 190 400 205V300H0Z", a), Pa("M0 245C90 220 170 270 400 232V300H0Z", c), Pa("M40 205L130 90l50 70 35-40 75 85Z", d), Pa("M60 80c14-12 24-12 32 0 8-12 18-12 32 0", null, c, 3)],
        read: [...base, Pa("M80 90q60-20 120 10 60-30 120-10v140q-60-20-120 10-60-30-120-10Z", d), Pa("M200 100v140M105 125q35-8 70 4M105 155q35-8 70 4M225 129q35-12 70-4M225 159q35-12 70-4", null, c, 3), Ci(320, 65, 30, a)],
        care: [arch(95, 45, 210, 255, a), Ci(200, 135, 58, d), leaves(120, 120, 1.900, b), leaves(250, 170, 1.300, c), Pa("M0 270C90 250 250 290 400 255V300H0Z", c)],
        tech: [...base, R(85, 80, 230, 145, c, 1), R(97, 92, 206, 121, d), Pa("M60 232h280", null, c, 10), Ci(150, 150, 26, a), arch(200, 130, 60, 83, b), leaves(330, 135, 1.100, b)]
      };
      k = k.concat(scenes[kind] || scenes.care);
    } else {
      // revista esportiva: diagonais, anéis e silhuetas de objetos
      const dojo = style === "dojo";
      const onda = (x, y) => el("g", null, [[34, c], [26, bg], [18, c], [10, bg]].map(([r, f]) => Ci(x, y, r, f)));
      const mar = [0, 1, 2].map(row => Array.from({ length: 8 }, (_, i) => onda(i * 60 - (row % 2) * 30, 278 + row * 17)));
      const cut = dojo ? [Ci(296, 96, 74, c), Pa("M-10 70C70 40 150 78 240 52l-30 16 44-2C160 92 80 78-10 100Z", a), ...mar] : [Pa("M250 0H330L180 300H100Z", a), Pa("M345 0H372L222 300H195Z", c)];
      const scenes = {
        hero: [...cut, Ci(300, 105, 66, b), Ci(300, 105, 44, bg), Ci(300, 105, 22, c), Pa("M0 300L120 190l60 50 90-110 130 125V300Z", d), Pa("M0 300L90 240l70 30 95-70 145 80v20Z", "#0c0d0d")],
        body: [...cut, el("g", { transform: "rotate(-24 200 150)" }, R(95, 138, 210, 24, b), R(110, 90, 30, 120, d), R(75, 108, 28, 84, d), R(260, 90, 30, 120, d), R(297, 108, 28, 84, d))],
        train: [...cut, Pa("M200 0v55", null, d, 6), Pa("M160 75q40-28 80 0v160q-40 30-80 0Z", c), R(160, 105, 80, 14, bg), R(160, 195, 80, 14, bg), Ci(105, 190, 34, d), R(84, 210, 42, 32, b)],
        read: [...cut, R(105, 195, 200, 38, c), R(120, 157, 180, 38, d), R(98, 119, 190, 38, a), R(135, 81, 150, 38, b), Pa("M130 214h60M150 176h60M128 138h60M165 100h60", null, bg, 5)],
        draw: [...cut, R(80, 55, 190, 215, d), Pa("M105 220c25-90 55-20 75-80s45-50 62-5M110 245h100", null, bg, 6), Pa("M255 215l80-130 30 18-80 130-36 22Z", c)],
        care: [...cut, Ci(200, 150, 95, a), Ci(200, 150, 66, bg), Pa("M95 155h55l20-45 30 85 22-55 14 15h70", null, b, 8)],
        money: [...cut, Ci(150, 200, 54, b), Ci(150, 175, 54, c), Ci(150, 150, 54, d), Ci(265, 95, 38, b), Pa("M220 250l45-55 30 25 50-70m0 0h-30m30 0v30", null, d, 8)],
        home: [...cut, Pa("M85 265V145l115-85 115 85v120Z", d), R(175, 185, 52, 80, c), R(108, 165, 40, 40, a), R(252, 165, 40, 40, a)],
        travel: [...cut, Ci(290, 85, 45, c), Pa("M0 230L110 90l45 60 40-42 110 122Z", a), Pa("M0 235C110 200 250 265 400 215V300H0Z", d)],
        tech: [...cut, R(120, 45, 100, 200, d), R(129, 60, 82, 170, bg), R(215, 85, 90, 180, b), R(223, 98, 74, 154, bg), Ci(170, 130, 22, c)],
        game: [...cut, Pa("M110 110h180c45 0 65 120 35 130-25 8-40-45-70-45h-110c-30 0-45 53-70 45-30-10-10-130 35-130Z", d), Pa("M135 135v40M115 155h40", null, bg, 9), Ci(262, 142, 10, c), Ci(285, 165, 10, b)]
      };
      if (dojo) scenes.hero = [Ci(285, 100, 70, c), Pa("M0 300L130 175l45 40 55-60 170 145Z", d), ...mar,
        Pa("M88 98q112 16 224 0l-6 22q-106 12-212 0Z", "#8e1f28"), R(110, 140, 180, 14, c), R(128, 118, 18, 160, c), R(254, 118, 18, 160, c), R(192, 120, 16, 22, c)];
      k = k.concat(scenes[kind] || scenes.body);
    }
    return el("svg", { viewBox: "0 0 400 300", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" }, k);
  };
};
