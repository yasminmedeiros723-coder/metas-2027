/* Manequim 3D por medidas. Malha e variações: MakeHuman (assets CC0). */
window.Body = (() => {
  const KEYS = ["cintura", "quadril", "busto", "braco", "coxa", "panturrilha", "sob", "umbigo", "ombros"];
  const dec = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
  let M = null;
  function init() {
    if (M) return M;
    const D = window.BODY_DATA, base = Float32Array.from(dec(D.base, Int16Array), v => v / 1000);
    const morphs = {};
    for (const [k, [i, d]] of Object.entries(D.morphs)) morphs[k] = [dec(i, Uint16Array), dec(d, Int16Array)];
    M = { n: D.n, base, morphs, tris: dec(D.tris, Uint16Array), olho: dec(D.olho, Uint16Array), cilio: dec(D.cilio, Uint16Array), joints: D.joints, male: null, marks: null };
    findMarks(); bustOnly(); navel(); paint();
    return M;
  }
  /* barriga e flancos: volume extra na altura e no lado certos; seios: caimento do MakeHuman */
  function corpo(v, l) {
    const male = window.BODY_DATA.sex === "male", b = M.base, [lo, hi] = extent(b);
    const belly = Number(l.barriga) || 0, flank = Number(l.flancos) || 0, sag = male ? 0 : Number(l.caido) || 0;
    if (sag) { const [ix, d] = M.morphs["caido+"]; for (let n = 0; n < ix.length; n++) for (let c = 0; c < 3; c++) v[ix[n] * 3 + c] += sag * d[n * 3 + c] / 1000; }
    if (!belly && !flank) return v;
    const g = (a, c, s) => Math.exp(-(((a - c) / s) ** 2));
    for (let i = 0; i < M.n; i++) {
      const x = b[i * 3], y = (b[i * 3 + 1] - lo) / (hi - lo), z = b[i * 3 + 2];
      if (y < .48 || y > .70 || Math.abs(x) > 1.9) continue;
      if (belly && z > 0) { const w = belly * g(y, male ? .595 : .578, .034) * g(x, 0, .95) * Math.min(1, z / .7); v[i * 3 + 2] += .42 * w; v[i * 3 + 1] -= .07 * w; }
      if (flank) { const side = Math.min(1, Math.abs(x) / 1.1), w = flank * g(y, .598, .027) * side * side * (z < .5 ? 1 : .5); v[i * 3] += Math.sign(x) * .30 * w; v[i * 3 + 2] -= .07 * w; }
    }
    return v;
  }
  /* o ajuste de busto ou peito também engrossava as costelas: aqui ele passa a valer só acima da linha logo abaixo */
  function bustOnly() {
    const b = M.base, y0 = b[M.marks.sob * 3 + 1], y1 = b[M.marks.busto * 3 + 1];
    for (const k of ["busto+", "busto-"]) {
      const [ix, d] = M.morphs[k], out = Float32Array.from(d);
      for (let n = 0; n < ix.length; n++) { const t = Math.max(0, Math.min(1, (b[ix[n] * 3 + 1] - y0) / (.85 * (y1 - y0)))), w = t * t * (3 - 2 * t); for (let c = 0; c < 3; c++) out[n * 3 + c] = d[n * 3 + c] * w; }
      M.morphs[k] = [ix, out];
    }
  }
  /* a malha não traz ajuste para a altura do umbigo: cria um, alargando o tronco só nessa faixa */
  function navel() {
    const b = M.base, [lo, hi] = extent(b), y0 = b[M.marks.umbigo * 3 + 1], sig = .028 * (hi - lo), ix = [], up = [], down = [];
    for (let i = 0; i < M.n; i++) {
      const x = b[i * 3], dy = (b[i * 3 + 1] - y0) / sig, z = b[i * 3 + 2];
      if (Math.abs(dy) > 2.2 || Math.abs(x) > 1.9) continue;
      const w = .22 * Math.exp(-dy * dy), d = [x * w, 0, (z - .1) * w].map(a => Math.round(a * 1000));
      ix.push(i); up.push(...d); down.push(...d.map(a => -a));
    }
    M.morphs["umbigo+"] = [ix, up]; M.morphs["umbigo-"] = [ix, down];
  }
  function shape(p, l) {
    const v = M.base.slice();
    const add = (name, k) => { if (!k) return; const [ix, d] = M.morphs[name]; for (let n = 0; n < ix.length; n++) { const i = ix[n] * 3; v[i] += k * d[n * 3] / 1000; v[i + 1] += k * d[n * 3 + 1] / 1000; v[i + 2] += k * d[n * 3 + 2] / 1000; } };
    if (p.w > 0) add("wmax", p.w); else add("wmin", -p.w);
    for (const k of KEYS) { const t = p[k] || 0; if (t > 0) add(k + "+", t); else add(k + "-", -t); }
    return l ? corpo(v, l) : v;
  }
  function extent(v) { let lo = 1e9, hi = -1e9; const t = M.tris; for (let n = 0; n < t.length; n++) { const y = v[t[n] * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; } return [lo, hi]; }
  /* corta a malha por um plano e devolve os contornos separados */
  function slice(v, o, nor) {
    const t = M.tris, side = i => (v[i * 3] - o[0]) * nor[0] + (v[i * 3 + 1] - o[1]) * nor[1] + (v[i * 3 + 2] - o[2]) * nor[2];
    const pts = new Map(), parent = new Map();
    const find = k => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
    for (let f = 0; f < t.length; f += 3) {
      const cut = [];
      for (let e = 0; e < 3; e++) {
        const a = t[f + e], b = t[f + (e + 1) % 3], sa = side(a), sb = side(b);
        if ((sa < 0) === (sb < 0)) continue;
        const key = a < b ? a + "_" + b : b + "_" + a, u = sa / (sa - sb);
        if (!pts.has(key)) { pts.set(key, [0, 1, 2].map(c => v[a * 3 + c] + u * (v[b * 3 + c] - v[a * 3 + c]))); parent.set(key, key); }
        cut.push(key);
      }
      if (cut.length === 2) parent.set(find(cut[0]), find(cut[1]));
    }
    const out = new Map();
    for (const [k, p] of pts) { const r = find(k); if (!out.has(r)) out.set(r, []); out.get(r).push(p); }
    return [...out.values()].filter(c => c.length > 8).map(c => ({ c, mid: [0, 1, 2].map(i => c.reduce((a, p) => a + p[i], 0) / c.length), min: Math.min(...c.map(p => p[0])), max: Math.max(...c.map(p => p[0])) }));
  }
  /* comprimento de fita métrica: perímetro do envoltório convexo no plano do corte */
  function tape(pts, nor) {
    const n = Math.hypot(...nor), z = nor.map(a => a / n);
    let x = Math.abs(z[0]) < .9 ? [1, 0, 0] : [0, 0, 1];
    const d = x[0] * z[0] + x[1] * z[1] + x[2] * z[2]; x = x.map((a, i) => a - d * z[i]); const l = Math.hypot(...x); x = x.map(a => a / l);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const q = pts.map(p => [p[0] * x[0] + p[1] * x[1] + p[2] * x[2], p[0] * y[0] + p[1] * y[1] + p[2] * y[2]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = list => { const h = []; for (const p of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    const h = [...half(q), ...half(q.slice().reverse())];
    return h.reduce((s, p, i) => s + Math.hypot(p[0] - h[(i + 1) % h.length][0], p[1] - h[(i + 1) % h.length][1]), 0);
  }
  const joint = (v, k) => { const l = M.joints[k]; return [0, 1, 2].map(c => l.reduce((a, i) => a + v[i * 3 + c], 0) / l.length); };
  const torso = cs => cs.find(c => c.min < 0 && c.max > 0);
  const leg = cs => cs.filter(c => c.mid[0] > .1 && c.mid[0] < 2.6).sort((a, b) => b.c.length - a.c.length)[0];
  function circ(v, k) {
    /* largura dos ombros: a ponta do ombro fica um pouco para fora da articulação */
    if (k === "ombros") return 2 * Math.abs(joint(v, "l-shoulder")[0]) * 1.16;
    if (k === "braco") {
      const a = joint(v, "l-shoulder"), b = joint(v, "l-elbow"), nor = b.map((x, i) => x - a[i]), o = a.map((x, i) => x + .5 * nor[i]);
      const c = slice(v, o, nor).sort((p, q) => Math.hypot(...p.mid.map((x, i) => x - o[i])) - Math.hypot(...q.mid.map((x, i) => x - o[i])))[0];
      return tape(c.c, nor);
    }
    const o = [0, v[M.marks[k] * 3 + 1], 0], c = (k === "coxa" || k === "panturrilha" ? leg : torso)(slice(v, o, [0, 1, 0]));
    return c ? tape(c.c, [0, 1, 0]) : 0;
  }
  function findMarks() {
    const male = window.BODY_DATA.sex === "male";
    const v = M.base, [lo, hi] = extent(v);
    const marker = y => { let best = 0, s = 1e9; for (let n = 0; n < M.tris.length; n++) { const i = M.tris[n], d = Math.abs(v[i * 3 + 1] - y) + Math.abs(v[i * 3]) * .5; if (d < s) { s = d; best = i; } } return best; };
    const search = (from, to, pick, sign) => {
      let best = null, by = 0;
      for (let f = from; f <= to + 1e-9; f += .01) { const y = lo + f * (hi - lo), c = pick(slice(v, [0, y, 0], [0, 1, 0])); if (!c) continue; const p = tape(c.c, [0, 1, 0]) * sign; if (best === null || p > best) { best = p; by = y; } }
      return marker(by);
    };
    M.marks = { cintura: search(.60, .68, torso, -1), quadril: search(.49, .55, torso, 1), busto: male ? search(.69, .72, torso, 1) : search(.70, .75, torso, 1), coxa: marker(lo + .42 * (hi - lo)), panturrilha: search(.17, .25, leg, 1), sob: marker(lo + (male ? .665 : .688) * (hi - lo)), umbigo: marker(lo + .598 * (hi - lo)) };
  }
  /* ajusta o manequim: peso e altura dão a forma geral, cada medida refina a sua região */
  function fit(m, male, l) {
    init();
    const h = m.altura, bmi = m.peso ? m.peso / (h / 100) ** 2 : 22;
    const p = { w: Math.max(-1, Math.min(1.4, bmi < 22 ? (bmi - 22) / 5 : (bmi - 22) / 11)) };
    const cm = (v, k) => { const [lo, hi] = extent(v); return circ(v, k) * h / (hi - lo); };
    const given = KEYS.filter(k => m[k] > 0);
    /* a fita é calculada sem o caimento dos seios, que só muda a aparência */
    const firm = l && { ...l, caido: 0 };
    for (let round = 0; round < 8; round++) for (const k of given) {
      const now = cm(shape(p, firm), k); if (Math.abs(now - m[k]) < .3) continue;
      const t = p[k] || 0, probe = t + (m[k] > now ? .5 : -.5), then = cm(shape({ ...p, [k]: probe }, firm), k);
      if (Math.abs(then - now) < .05) continue;
      p[k] = Math.max(-2.5, Math.min(2.5, t + .8 * (m[k] - now) * (probe - t) / (then - now)));
    }
    const verts = shape(p, l), measured = shape(p, firm), got = {};
    given.forEach(k => got[k] = cm(measured, k));
    return { verts, got };
  }
  /* roupa: top e short (só short no masculino), definidos na malha base */
  function paint() {
    const v = M.base, t = M.tris, [lo, hi] = extent(v);
    /* por vértice: distância do eixo e altura relativa; o corte da roupa é feito no shader */
    M.cloth = () => { const col = new Float32Array(t.length * 3); for (let n = 0; n < t.length; n++) { col[n * 3] = Math.abs(v[t[n] * 3]); col[n * 3 + 1] = (v[t[n] * 3 + 1] - lo) / (hi - lo); } return col; };
  }
  /* ---------- feições ---------- */
  const FEAT = ["gordura", "queixoL", "queixoA", "macas", "olhoT", "olhoD", "olhoA", "olhoI", "sobrA", "narizL", "narizC", "narizP", "narizD", "bocaL", "labioS", "labioI", "cabecaL", "cabecaA"];
  /* 0 nos dois controles = levemente oval */
  const headShape = l => { const c = k => Math.max(-1, Math.min(1, Number(l[k]) || 0)); return [.035 - .065 * c("cabecaL"), .032 + .05 * c("cabecaA")]; };
  function features(base, l) {
    const v = base.slice();
    const add = (name, k) => { const m = M.morphs[name]; if (!m || !k) return; const [ix, d] = m; for (let n = 0; n < ix.length; n++) for (let c = 0; c < 3; c++) v[ix[n] * 3 + c] += k * d[n * 3 + c] / 1000; };
    if (l.formato) add("forma_" + l.formato, .85);
    for (const k of FEAT) { const t = Math.max(-1, Math.min(1, Number(l[k]) || 0)); add(k + (t > 0 ? "+" : "-"), Math.abs(t)); }
    /* formato da cabeça: deforma por igual pele, olhos, cílios e articulações, sem mexer no pescoço */
    const [lo, hi] = extent(base), h = hi - lo, [fina, longa] = headShape(l);
    for (let i = 0; i < v.length; i += 3) {
      const t = Math.max(0, Math.min(1, (v[i + 1] - (lo + .85 * h)) / (.03 * h))), w = t * t * (3 - 2 * t);
      if (w && Math.abs(v[i]) < .12 * h) { v[i] *= 1 - fina * w; v[i + 1] += (v[i + 1] - (lo + .925 * h)) * longa * w; }
    }
    return v;
  }
  /* ---------- aparência: cabelo gerado a partir da própria cabeça ---------- */
  const DEF = { pele: "#cca185", corCabelo: "#2b1d16", cabelo: "curto", top: "#57595e", short: "#57595e", olhos: "#4a2c1a", boca: "", barba: 0, sobrF: 0, barriga: 0, flancos: 0, caido: 0, piercing: 0, formato: "", sobrE: 0, sardas: 0, ondas: 0 };
  function headBox(v) {
    const [lo, hi] = extent(v), chin = lo + .868 * (hi - lo);
    let x = 0, z0 = 1e9, z1 = -1e9;
    for (const i of M.tris) if (v[i * 3 + 1] > chin + .35 * (hi - chin)) { x = Math.max(x, Math.abs(v[i * 3])); z0 = Math.min(z0, v[i * 3 + 2]); z1 = Math.max(z1, v[i * 3 + 2]); }
    return { lo, hi, chin, h: hi - chin, rx: x, zc: (z0 + z1) / 2, rz: (z1 - z0) / 2 };
  }
  function hairMesh(v, nor, B, style) {
    const P = [], N = [], K = []; /* posição, normal ou direção do fio, [tom, -, tipo] */
    if (style === "careca") return { P, N, K };
    const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const margin = i => { const u = (v[i * 3 + 1] - B.chin) / B.h, z = (v[i * 3 + 2] - B.zc) / B.rz; const xx = Math.min(1, Math.abs(v[i * 3]) / B.rx); return u > 1.2 ? -1 : u - Math.max(.3, Math.min(.77, .60 + .34 * z) - (style === "raspado" || style.startsWith("h-") ? 0 : .2 * xx * xx * Math.max(0, z))); }, scalp = i => margin(i) > 0;
    const at = (i, t) => { const n = unit([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]); return [plus([v[i * 3], v[i * 3 + 1], v[i * 3 + 2]], n, t), n]; };
    const vert = (p, n, tone, kind, edge = 1) => { P.push(...p); N.push(...n); K.push(tone, edge, kind); };
    const curly = style.startsWith("cacheado"), long = style === "cacheado-longo" || style.startsWith("liso");
    /* base rente ao couro cabeludo, para não aparecer pele entre os fios */
    const t = M.tris, tris = [], areas = [];
    let total = 0;
    for (let f = 0; f < t.length; f += 3) {
      const ids = [t[f], t[f + 1], t[f + 2]];
      if (ids.some(i => margin(i) > -.04 && v[i * 3 + 1] > B.chin)) for (const i of ids) { const male = style.startsWith("h-") || (B.male && style === "curto"), [p, n] = at(i, style === "raspado" || male ? .012 : .014), u = (v[i * 3 + 1] - B.chin) / B.h; vert(p, n, male ? Math.max(.12, Math.min(1, (u - .52) / .34)) : 1, 1, margin(i)); }
      if (!ids.every(scalp)) continue;
      const [a, b, c] = ids.map(i => at(i, .03)[0]), ar = Math.hypot(...cross(plus(b, a, -1), plus(c, a, -1))) / 2;
      total += ar; tris.push(ids); areas.push(total);
    }
    const root = () => {
      const x = rnd() * total; let lo = 0, hi = areas.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (areas[m] < x) lo = m + 1; else hi = m; }
      let u = rnd(), w = rnd(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
      const [A, Bb, C] = tris[lo].map(i => at(i, .04)), mix = k => [0, 1, 2].map(j => A[k][j] * (1 - u - w) + Bb[k][j] * u + C[k][j] * w);
      return [mix(0), unit(mix(1))];
    };
    const center = [0, B.chin + B.h * .55, B.zc], rad = [B.rx * .96, B.h * .47, B.rz * .96], face = B.chin + B.h * .84;
    /* mantém o fio fora da cabeça, do rosto e do corpo */
    const clear = (p, gap) => {
      const d = [0, 1, 2].map(i => (p[i] - center[i]) / (rad[i] + gap)), l = Math.hypot(...d);
      if (l < 1 && p[1] > B.chin) p = [0, 1, 2].map(i => center[i] + (p[i] - center[i]) / l);
      if (p[1] < face && p[2] > B.zc + B.rz * .2) {
        const edge = B.rx * (.9 + .2 * Math.max(0, (face - p[1]) / B.h));
        if (Math.abs(p[0]) < edge) p = [(p[0] < 0 ? -1 : 1) * edge, p[1], p[2]];
        p = [p[0], p[1], Math.min(p[2], B.zc + B.rz * .62)];
      }
      if (p[1] < B.chin) { const f = Math.min(1, (B.chin - p[1]) / 1.1), lim = B.zc + B.rz * .62 - f * (B.rz * .62 + .45); p = [p[0], p[1], Math.min(p[2], lim)]; }
      return p;
    };
    const ribbon = (path, width, tone) => {
      let prev = null;
      for (let k = 0; k < path.length; k++) {
        const dir = unit(plus(path[Math.min(k + 1, path.length - 1)], path[Math.max(k - 1, 0)], -1));
        const side = unit(cross(dir, plus(path[k], center, -1))), w = width * (1 - .8 * (k / (path.length - 1)) ** 2);
        const cur = [plus(path[k], side, -w), plus(path[k], side, w), dir];
        if (prev) { vert(prev[0], prev[2], tone, 2); vert(prev[1], prev[2], tone, 2); vert(cur[0], cur[2], tone, 2); vert(cur[0], cur[2], tone, 2); vert(prev[1], prev[2], tone, 2); vert(cur[1], cur[2], tone, 2); }
        prev = cur;
      }
    };
    const strand = (o) => {
      const [p0, n] = root(), sx = p0[0] < 0 ? -1 : 1, tone = rnd();
      const tan = d => unit(plus(d, n, -(d[0] * n[0] + d[1] * n[1] + d[2] * n[2])));
      let dir = o.to ? unit(plus(o.to, p0, -1)) : tan([sx * o.part, -.25 - rnd() * .2, -.55]), p = p0;
      const len = o.len * (.8 + .4 * rnd()), steps = o.steps, step = len / steps, gap = .03 + rnd() * o.puff, path = [p0];
      for (let k = 1; k <= steps; k++) {
        if (o.to) { const d = plus(o.to, p, -1), left = Math.hypot(...d); if (left < step) break; dir = unit(plus(dir, unit(d), .9)); }
        else dir = unit(plus(dir, [0, -1, 0], o.drop));
        p = clear(plus(p, dir, step), gap * Math.min(1, k / 3));
        path.push(p);
      }
      if (o.coil) {
        const ph = rnd() * 6.28, turns = o.turns * len, r = o.coil * (.7 + .6 * rnd());
        for (let k = 1; k < path.length; k++) {
          const d = unit(plus(path[k], path[k - 1], -1)), a = unit(cross(d, plus(path[k], center, -1))), c = cross(d, a), th = ph + turns * 6.28 * k / steps, g = r * Math.min(1, k / 3);
          path[k] = plus(plus(path[k], a, g * Math.cos(th)), c, g * Math.sin(th));
        }
      }
      ribbon(path, o.width, tone);
    };
    /* cabelos soltos: mechas que descem pela cabeça e caem sobre ombros e costas */
    const flow = o => {
      const cy0 = B.chin + B.h * .52, R = [B.rx * 1.05, B.h * .50, B.rz * 1.06], end = B.chin - o.drop;
      const top = cy0 + .1, DY = .12, rows = Math.ceil((top - end + .8) / DY), A = 48;
      const body = Array.from({ length: rows }, () => new Float32Array(A));
      for (const i of M.tris) {
        const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2] - B.zc, r = Math.round((top - y) / DY);
        if (r < 0 || r >= rows || Math.abs(x) > 1.7) continue;
        const a = Math.floor((Math.atan2(x, z) + Math.PI) / (2 * Math.PI) * A) % A, d = Math.hypot(x, z);
        for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (body[r + j]) body[r + j][(a + k + A) % A] = Math.max(body[r + j][(a + k + A) % A], d);
      }
      const bodyR = (y, th) => { const row = body[Math.max(0, Math.min(rows - 1, Math.round((top - y) / DY)))]; const f = (th + Math.PI) / (2 * Math.PI) * A - .5, i = Math.floor(f), t = f - i; return row[(i + A) % A] * (1 - t) + row[(i + 1 + A) % A] * t; };
      const SA = 48, SP = 24, surf = new Float32Array(SA * SP);
      for (const i of M.tris) {
        const x = v[i * 3], y = v[i * 3 + 1] - cy0, z = v[i * 3 + 2] - B.zc;
        if (v[i * 3 + 1] < B.chin || Math.abs(x) > B.rx * 1.3) continue;
        const a = Math.floor((Math.atan2(x, z) + Math.PI) / (2 * Math.PI) * SA) % SA, e = Math.max(0, Math.min(SP - 1, Math.floor((Math.atan2(y, Math.hypot(x, z)) / Math.PI + .5) * SP))), d = Math.hypot(x, y, z);
        for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (e + j >= 0 && e + j < SP) { const n = (e + j) * SA + (a + k + SA) % SA; surf[n] = Math.max(surf[n], d); }
      }
      const headR = (th, phi) => {
        const fa = (th + Math.PI) / (2 * Math.PI) * SA - .5, fe = Math.max(0, Math.min(SP - 1.001, (phi / Math.PI + .5) * SP - .5)), a = Math.floor(fa), e = Math.floor(fe), ta = fa - a, te = fe - e;
        const at = (ee, aa) => surf[ee * SA + (aa + SA * 2) % SA] || B.rx;
        return (at(e, a) * (1 - ta) + at(e, a + 1) * ta) * (1 - te) + (at(e + 1, a) * (1 - ta) + at(e + 1, a + 1) * ta) * te;
      };
      const pos = (th, y, r) => [r * Math.sin(th), y, B.zc + r * Math.cos(th)];
      for (let g = 0; g < o.clumps; g++) {
        const [p0] = root(), thr = Math.atan2(p0[0] / R[0], (p0[2] - B.zc) / R[2]), phr = Math.asin(Math.max(-1, Math.min(1, (p0[1] - cy0) / R[1])));
        const rank = Math.max(0, Math.min(1, Math.abs(thr) / Math.PI + (rnd() - .5) * .35)), phase = (thr < 0 ? 2.4 : 0) + rnd() * o.spread, tone = rnd(), cl = rnd() * o.puff, cut = (rnd() - .5) * o.drop * .16 + (rnd() - .5) * .2;
        for (let n = 0; n < o.per; n++) {
          const jt = (rnd() - .5), jp = (rnd() - .5), jr = rnd(), th0 = thr + jt * .32, ph0 = Math.min(1.5, phr + jp * .14);
          const sg = th0 < 0 ? -1 : 1, thf0 = B.male ? 1.32 : o.coil ? .9 : .68, thf = sg * (thf0 + Math.pow(Math.min(Math.PI, Math.abs(th0)) / Math.PI, B.male ? .85 : 1.45) * (Math.PI - thf0));
          const gap = .045 + cl * .6 + jr * o.puff * .5, ph = phase + (rnd() - .5) * o.loose;
          const path = [], na = 9;
          let arc = 0, prev = null, last = 0;
          const push = (th, y, r, k) => {
            /* passa por fora da orelha */
            if (!B.male) { const da = (Math.abs(th) - 1.55) / .5, dy = (y - B.chin - B.h * .4) / (B.h * .22); r += .09 * Math.exp(-da * da - dy * dy); }
            const q = pos(th, y, r);
            if (prev) arc += Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]);
            prev = q;
            const amp = o.wave * Math.min(1, Math.max(0, arc - .35) * 1.6) * (y > B.chin - .2 && Math.abs(th) < 1.9 ? (o.lambda < 1 && !o.coil ? .62 : .45) : 1), w = 6.28 * arc / o.lambda + ph;
            const dr = amp * (o.coil ? Math.cos(w) : .8 * Math.sin(w)), dt = amp * (o.coil ? Math.sin(w) : .7 * Math.sin(w + 1.2));
            path.push(pos(th + dt / Math.max(.3, r), y + (o.coil ? amp * .5 * Math.sin(w * .5) : 0), r + dr));
          };
          for (let k = 0; k <= na; k++) {
            const u = k / na, th = th0 + (thf - th0) * Math.pow(u, 1.15), t2 = Math.abs(th) / 1.5, phi = Math.max(ph0 * (1 - u), .74 * (1 - t2 * t2 * t2) * (1 - u * u * u));
            const d = headR(th, phi) + .012 + gap * Math.min(1, u * 1.3) * (.35 + .65 * Math.min(1, Math.abs(th) / 2)), r = d * Math.cos(phi);
            last = r; push(th, cy0 + d * Math.sin(phi), r, u);
          }
          const stop = end + cut + (rnd() - .5) * .22, len = cy0 - stop, nh = Math.max(4, Math.ceil(len / o.step));
          for (let k = 1; k <= nh; k++) {
            const u = k / nh, y = cy0 - len * u, low = Math.max(0, (cy0 - y) / (cy0 - B.chin + .6)), m2 = Math.min(1, low * low), rk = Math.max(0, Math.min(1, rank + jt * .22));
            const down = o.drop > .6 ? (rk < .5 ? (B.male ? .55 + rk * 1.8 : .4 + rk * 2.1) : 1.95 + (rk - .5) * 2.39) : Math.abs(thf) + (Math.PI - Math.abs(thf)) * .3, th = thf + sg * (down - Math.abs(thf)) * m2;
            const e = 1 / Math.hypot(Math.sin(th) / R[0], Math.cos(th) / R[2]);
            let r = e * (1 + o.flare * Math.min(1.5, low * (.5 + u))) + gap + jr * o.puff * low * .9 - o.tuck * Math.pow(u, 4) * 2;
            const near = Math.max(0, Math.min(1, (y - B.chin + .5) / .9));
            if (near > 0 && Math.abs(th) < 2.2) r += (bodyR(y, th) + .025 + jr * .07 - r) * near * (rk < .5 ? .85 : .4);
            if (y < B.chin + .25) r = Math.max(r, Math.min(B.rx * 1.85, bodyR(y, th) + .04 + gap * .8 * (1 - near)));
            r = last + (r - last) * (r > last ? .8 : .28); last = r;
            push(th, y, r, u);
          }
          ribbon(path, o.width, Math.min(1, tone * .55 + (gap / (.05 + o.puff)) * .3 + rnd() * .2));
        }
      }
    };
    /* cortes masculinos: laterais em degradê e fios no alto, penteados numa direção */
    const crop = o => {
      const cy0 = B.chin + B.h * .52, R = [B.rx * 1.04, B.h * .49, B.rz * 1.05], partX = B.rx * .48;
      let made = 0;
      for (let guard = 0; made < o.count && guard < o.count * 8; guard++) {
        const [p0] = root(), u = (p0[1] - B.chin) / B.h;
        if (u < .83) continue;
        made++;
        const front = Math.max(0, (p0[2] - B.zc) / B.rz), tone = rnd(), path = [p0];
        let dir;
        if (o.kind === "social") dir = p0[0] < partX ? [-1, .1, -.45] : [1, -.45, -.35];
        else if (o.kind === "tras") dir = [p0[0] * .15, .15, -1];
        else if (o.kind === "franja") dir = [p0[0] * .2, -.1, 1];
        else dir = [-.35 + p0[0] * .2, .25, -1];
        const lock = o.kind === "topete" && rnd() < .025 && front > .6;
        if (lock) dir = [-.9, -.1, .45];
        const steps = 12, len = o.len * (.75 + .5 * rnd()) * (lock ? 1.6 : 1), lift = o.lift * (.35 + .65 * front) * (.7 + .6 * rnd()), ph = rnd() * 6.28;
        let p = p0, d = unit(dir);
        for (let k = 1; k <= steps; k++) {
          const t = k / steps;
          let q = plus(p, d, len / steps);
          const e = [0, 1, 2].map(i => (q[i] - [0, cy0, B.zc][i]) / R[i]), l = Math.hypot(...e) || 1;
          const g = .04 + lift * Math.sin(Math.PI * Math.min(1, t * .85 + .08)) / .5;
          q = [0, 1, 2].map(i => [0, cy0, B.zc][i] + e[i] * R[i] * (1 + g) / l);
          if (o.mess) q = plus(q, [Math.sin(t * 7 + ph), Math.cos(t * 5 + ph * 2), Math.sin(t * 6 + ph * 3)], o.mess * t);
          if (o.kind === "franja" && q[2] > B.zc + B.rz * .5 && q[1] < B.chin + B.h * .76) break;
          d = unit(plus(q, p, -1)); p = q; path.push(q);
        }
        if (path.length > 2) ribbon(path, o.width, tone);
      }
    };
    const run = (count, o) => { for (let i = 0; i < count; i++) strand(o); };
    const wavy = { wave: .14, lambda: .64, spread: .9, loose: .5, puff: .2, flare: .2, tuck: .12, width: .019, step: .065 };
    const straight = { wave: .006, lambda: 2, spread: 6.28, loose: 1, puff: .08, flare: .04, tuck: .07, width: .017, step: .16 };
    const curls = { wave: .10, lambda: .40, spread: 6.28, loose: 1.3, puff: .28, flare: .22, tuck: 0, width: .017, step: .05, coil: true };
    const SOLTO = {
      "curto": [straight, -.3, 150],
      "ondulado-curto": [wavy, .2, 150], "ondulado-medio": [wavy, 1.3, 200], "ondulado-longo": [wavy, 3.3, 260],
      "liso-medio": [straight, 1.15, 200], "liso-longo": [straight, 2.8, 230],
      "cacheado": [curls, .25, 130], "cacheado-longo": [curls, 2.2, 170]
    };
    if (SOLTO[style] && !(B.male && style === "curto")) { const [kind, drop, clumps] = SOLTO[style]; flow({ ...kind, drop, clumps, per: 14 }); }
    const HOMEM = {
      "h-social": { kind: "social", count: 2600, len: .85, lift: .09, width: .017 },
      "h-topete": { kind: "topete", count: 2600, len: .95, lift: .24, width: .016, mess: .06 },
      "h-tras": { kind: "tras", count: 2600, len: 1.05, lift: .08, width: .017 },
      "curto": { kind: "franja", count: 1800, len: .32, lift: .03, width: .018 },
      "h-franja": { kind: "franja", count: 2400, len: .5, lift: .04, width: .016 }
    };
    if (HOMEM[style] && (B.male || style !== "curto")) crop(HOMEM[style]);
    if (style === "coque") {
      const bun = [0, B.hi - .1, B.zc - B.rz * .75];
      run(1100, { len: 1.1, steps: 8, puff: .03, drop: 0, part: 0, width: .026, to: bun });
      for (let i = 0; i < 260; i++) {
        const axis = unit([rnd() - .5, rnd() - .5, rnd() - .5]), a = unit(cross(axis, [0, 1, .3])), c = cross(axis, a), r = .24 + rnd() * .2, h0 = (rnd() - .5) * .3, st = rnd() * 6.28;
        ribbon(Array.from({ length: 11 }, (_, k) => plus(plus(plus(bun, a, r * Math.cos(st + k * .38)), c, r * Math.sin(st + k * .38)), axis, h0)), .022, rnd());
      }
    }
    return { P, N, K };
  }
  function viewer(canvas) {
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec3 p,n,c;uniform float a,s,asp,cy;varying vec3 N,C,Q,O;void main(){float k=cos(a),q=sin(a);mat3 r=mat3(k,0,-q,0,1,0,q,0,k);vec3 P=r*(p-vec3(0,cy,0));N=r*n;C=c;Q=p;O=n;gl_Position=vec4(P.x*s/asp,P.y*s,-P.z*.05,1);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform float m,sobr,sobrf,sard,barba,risca,ondas;uniform vec3 skin,hair,topc,shortc,lipc;uniform vec3 eyec;uniform vec4 anc;varying vec3 N,C,Q,O;float hs(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*4375.85);}void main(){vec3 L=normalize(vec3(.45,.55,.75)),F=normalize(vec3(-.75,.2,.35)),H=normalize(L+vec3(0,0,1));if(C.z>4.5){vec3 n=normalize(N);float d=max(dot(n,L),0.);vec3 c=vec3(.30,.31,.34)+vec3(.45)*d+vec3(.9)*pow(max(dot(n,H),0.),18.);gl_FragColor=vec4(c,1);return;}if(C.z>3.5){if(C.x<.75||(m>.5&&fract(Q.x*90.)>.45))discard;gl_FragColor=vec4(mix(hair*.3,skin*.5,m*.7),1);return;}if(C.z>2.5){vec3 n=normalize(N);float r=length(C.xy);vec3 c=vec3(.87,.84,.82);float iris=1.-smoothstep(.43,.47,r);vec3 ic=eyec*(.75+.5*smoothstep(.1,.45,r));c=mix(c,ic,iris);c=mix(c,vec3(.03),1.-smoothstep(.17,.21,r));c*=.62+.38*clamp(dot(n,L),0.,1.)+.1;c*=1.-.3*smoothstep(.1,.6,C.y);c+=vec3(.8)*(1.-smoothstep(.05,.09,length(C.xy-vec2(.17,.17))));gl_FragColor=vec4(c,1);return;}if(C.z>1.5){vec3 T=normalize(N);float tl=dot(T,L),th=dot(T,normalize(H+vec3(0,(C.x-.5)*.3,0))),df=sqrt(max(0.,1.-tl*tl)),sp=pow(max(0.,1.-th*th),24.);vec3 c=hair*(.55+.75*C.x)*(.42+.62*df)+(hair*.8+vec3(.09,.075,.06))*sp*.55;gl_FragColor=vec4(c,1);return;}float sh=step(C.x,2.6)*step(mix(.435,.37,m),C.y)*step(C.y,.575),tp=(1.-m)*step(C.x,1.55)*step(.69,C.y)*step(C.y,.785);float cl=max(sh,tp),sk=1.-cl;vec3 K=mix(mix(skin,shortc,sh),topc,tp);if(sh>.5&&ondas>.5&&m>.5){vec2 p=vec2(Q.x+Q.z*.55,Q.y)/1.0;float d=-1.;for(int i=0;i<4;i++){float r=floor(p.y*2.)-1.+float(i);float off=mod(r,2.)*.5;vec2 c=vec2(floor(p.x-off+.5)+off,r*.5);float l=length(p-c);if(l<.62&&d<0.)d=l;}if(d>=0.&&fract(d*4.4)<.26)K=vec3(.80,.13,.17);}vec3 n=normalize(N);if(C.z>.5){if(C.y+(hs(floor(Q*45.))-.5)*.022<0.)discard;K=mix(skin*.93,hair*(.62+.3*hs(floor(vec3(Q.x*55.,Q.y*9.,Q.z*55.)))),C.x*smoothstep(0.,.13,C.y+(hs(floor(vec3(Q.x*70.,Q.y*12.,Q.z*70.)))-.5)*.05));K=mix(K,skin*.8,(1.-smoothstep(.006,.028,abs(Q.x-risca)))*.5*step(-5.,risca)*step(.5,normalize(O).z+normalize(O).y));sk=0.;}else{K*=1.+(hs(floor(Q*(cl>.5?38.:55.)))-.5)*(cl>.5?.09:.035);if(C.y>.855&&normalize(O).z>.15){float x=abs(Q.x),dx=x-anc.x,y0=anc.y+.205,by=sobrf<.5?y0-dx*dx*.7-abs(dx)*.02:sobrf<1.5?y0-.012:sobrf<2.5?y0+.032-(dx-.06)*(dx-.06)*2.1:sobrf<3.5?y0+.045-abs(dx-.08)*.42:sobrf<4.5?y0+.022-dx*dx*2.3:y0+dx*.24;float tp=1.-.45*smoothstep(0.,.27,dx),br=(1.-smoothstep((.014+.016*sobr)*tp,(.034+.022*sobr)*tp,abs(Q.y-by)))*smoothstep(-.24,-.15,dx)*(1.-smoothstep(.17,.29,dx));K=mix(K,hair*.8,br*(.7+.25*hs(floor(Q*90.))));float lip=1.-smoothstep(.72,1.08,length(vec2(Q.x/(anc.z),(Q.y-anc.w-.02*m)/.085)));K=mix(K,lipc,lip*.8);float sf=step(.80,hs(floor(Q*48.)))*sard*(1.-smoothstep(.6,1.,length(vec2(Q.x/.6,(Q.y-anc.y+.24)/.17))));K=mix(K,skin*vec3(.66,.50,.42),sf*.75);}}if(barba>.5&&C.z<.5){float x=abs(Q.x),h=hs(floor(Q*75.)),y=Q.y-anc.w+(h-.5)*.03,z=smoothstep(-.1,.2,normalize(O).z),low=smoothstep(-.035,.035,y+.37-max(0.,x-.18)*.85)*smoothstep(-.8,-.45,normalize(O).y);float bg=(1.-smoothstep(.2,.34,x))*(1.-smoothstep(.02,.055,abs(y-(.125-x*x*.6))));float gt=(1.-smoothstep(.2,.36,x))*(1.-smoothstep(-.15,-.07,y))*low;float jw=(1.-smoothstep(-.08,.05,y+.02-max(0.,x-.26)*.8))*low*(1.-smoothstep(.62,.8,x))*(1.-(1.-smoothstep(.2,.3,x))*smoothstep(-.14,-.07,y));float mk=barba<1.5?max(bg,jw):barba<2.5?bg:barba<3.5?max(bg,gt):max(bg,max(jw,gt));float dens=barba<1.5?.25+.4*step(.5,h):.7+.25*h;K=mix(K,hair*(.5+.6*h),mk*z*dens);}float nl=dot(n,L),wr=clamp((nl+.45)/1.45,0.,1.),f=max(dot(n,F),0.),rim=pow(1.-clamp(n.z,0.,1.),3.),hemi=.5+.5*n.y;vec3 light=mix(vec3(.34,.30,.30),vec3(.50,.50,.53),hemi)+vec3(.66,.63,.59)*wr+vec3(.10,.12,.15)*f;vec3 c=K*light;c+=sk*vec3(.06,.018,.01)*smoothstep(.0,.5,wr)*(1.-smoothstep(.5,1.,wr));c+=vec3(1.,.93,.86)*pow(max(dot(n,H),0.),mix(14.,28.,sk))*mix(.04,.11,sk)+rim*vec3(.10,.10,.12);gl_FragColor=vec4(c,1);}"));
    gl.linkProgram(pr); gl.useProgram(pr); gl.enable(gl.DEPTH_TEST);
    const buf = {}, set = (name, data) => { buf[name] = buf[name] || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); };
    let isMale = 0, angle = .35, scale = .1, cy = 0, count = 0, last = null;
    const U = n => gl.getUniformLocation(pr, n);
    let look = { ...DEF }, anc = [0, 0, 1, 0], chinY = 0, shown = null;
    const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255);
    const hex = c => "#" + c.map(n => Math.round(n * 255).toString(16).padStart(2, "0")).join("");
    function draw() {
      const d = Math.min(3.5, (window.devicePixelRatio || 1) * 2), /* desenha maior e reduz: contornos lisos */ w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
      if (!w || !h || !count) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(U("a"), angle); gl.uniform1f(U("s"), scale); gl.uniform1f(U("asp"), w / h); gl.uniform1f(U("cy"), cy); gl.uniform1f(U("m"), isMale);
      gl.uniform4f(U("anc"), ...anc); gl.uniform1f(U("sobr"), Number(look.sobrE) || 0); gl.uniform1f(U("sobrf"), Number(look.sobrF) || 0); gl.uniform1f(U("sard"), Number(look.sardas) || 0); gl.uniform1f(U("barba"), Number(look.barba) || 0); const st = look.cabelo, part = st === "h-social" ? chinY : /^(ondulado|liso|cacheado-longo)/.test(st) ? 0 : -9; gl.uniform1f(U("risca"), part); gl.uniform1f(U("ondas"), Number(look.ondas) || 0);
      const s = rgb(look.pele), lip = look.boca || hex(isMale ? [s[0] * .86, s[1] * .70, s[2] * .68] : [s[0] * .92, s[1] * .66, s[2] * .68]);
      for (const [u, k] of [["skin", "pele"], ["hair", "corCabelo"], ["topc", "top"], ["shortc", "short"], ["eyec", "olhos"]]) gl.uniform3f(U(u), ...rgb(look[k]));
      gl.uniform3f(U("lipc"), ...rgb(lip));
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
    canvas.addEventListener("pointerdown", e => { last = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", e => { if (last === null) return; angle += (e.clientX - last) * .012; last = e.clientX; draw(); });
    canvas.addEventListener("pointerup", () => { last = null; });
    canvas.addEventListener("pointercancel", () => { last = null; });
    return {
      draw,
      turn: a => { angle = a; draw(); },
      /* height: altura em cm; a escala fixa permite comparar duas datas */
      show(verts, male, height, maxHeight, head) { shown = [verts, male, height, maxHeight, head]; build(); },
      look(l) {
        const next = { ...DEF, ...l }, mesh = ["cabelo", "formato", "sobrF", "piercing", ...FEAT].some(k => next[k] !== look[k]);
        look = next;
                if (mesh && shown) build(); else draw();
      }
    };
    function build() {
      const [body, male, height, maxHeight, head] = shown, verts = features(body, look);
      const t = M.tris, nor = new Float32Array(M.n * 3), B = Object.assign(headBox(verts), { male }), { lo, hi } = B;
      for (let f = 0; f < t.length; f += 3) {
        const [a, b, c] = [t[f] * 3, t[f + 1] * 3, t[f + 2] * 3];
        const u = [0, 1, 2].map(i => verts[b + i] - verts[a + i]), w = [0, 1, 2].map(i => verts[c + i] - verts[a + i]);
        const x = u[1] * w[2] - u[2] * w[1], y = u[2] * w[0] - u[0] * w[2], z = u[0] * w[1] - u[1] * w[0];
        for (const k of [a, b, c]) { nor[k] += x; nor[k + 1] += y; nor[k + 2] += z; }
      }
      for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
      /* olhos (esferas) e cílios */
      const E = { P: [], N: [], K: [] };
      for (const [list, type] of [[M.olho, 3], [M.cilio, 4]]) {
        const centers = [-1, 1].map(sx => { const ids = [...list].filter(i => verts[i * 3] * sx > 0); return [0, 1, 2].map(c => (Math.min(...ids.map(i => verts[i * 3 + c])) + Math.max(...ids.map(i => verts[i * 3 + c]))) / 2); });
        for (const i of list) {
          const o = centers[verts[i * 3] > 0 ? 1 : 0], d = [0, 1, 2].map(c => verts[i * 3 + c] - o[c]), r = Math.hypot(...d) || 1;
          E.P.push(verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2]); E.N.push(d[0] / r, d[1] / r, d[2] / r);
          E.K.push(type === 3 ? d[0] / r : d[1] > 0 ? 1 : 0, type === 3 ? d[1] / r : 0, type);
        }
      }
      /* piercing: duas esferas de metal na sobrancelha esquerda do boneco */
      if (look.piercing) {
        const eye = joint(verts, "l-eye"), dx = .11, f = Number(look.sobrF) || 0;
        const off = f === 0 ? -dx * dx * .7 - dx * .02 : f === 1 ? -.012 : f === 2 ? .032 - (dx - .06) ** 2 * 2.1 : f === 3 ? .045 - Math.abs(dx - .08) * .42 : f === 4 ? .022 - dx * dx * 2.3 : dx * .24;
        const zAt = (x, y) => {
          let z = -1e9;
          for (let n = 0; n < t.length; n += 3) {
            const [a, b, c] = [t[n] * 3, t[n + 1] * 3, t[n + 2] * 3];
            const det = (verts[b + 1] - verts[c + 1]) * (verts[a] - verts[c]) + (verts[c] - verts[b]) * (verts[a + 1] - verts[c + 1]);
            if (Math.abs(det) < 1e-9) continue;
            const u = ((verts[b + 1] - verts[c + 1]) * (x - verts[c]) + (verts[c] - verts[b]) * (y - verts[c + 1])) / det, w = ((verts[c + 1] - verts[a + 1]) * (x - verts[c]) + (verts[a] - verts[c]) * (y - verts[c + 1])) / det;
            if (u >= 0 && w >= 0 && u + w <= 1) z = Math.max(z, u * verts[a + 2] + w * verts[b + 2] + (1 - u - w) * verts[c + 2]);
          }
          return z;
        };
        for (const [sx, sy] of [[-.008, .052], [.014, -.05]]) {
          const x = Math.abs(eye[0]) + dx + sx, y = eye[1] + .205 + off + sy, o = [x, y, zAt(x, y) + .012], R = .024;
          const pt = (i, j) => { const th = i / 10 * Math.PI * 2, ph = (j / 6 - .5) * Math.PI; return [Math.cos(ph) * Math.sin(th), Math.sin(ph), Math.cos(ph) * Math.cos(th)]; };
          for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) for (const d of [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j), pt(i + 1, j + 1), pt(i, j + 1)]) {
            E.P.push(o[0] + d[0] * R, o[1] + d[1] * R, o[2] + d[2] * R); E.N.push(...d); E.K.push(0, 0, 5);
          }
        }
      }
      const H = hairMesh(verts, nor, B, look.cabelo), ne = E.P.length / 3, extra = ne + H.P.length / 3;
      const P = new Float32Array((t.length + extra) * 3), N = new Float32Array(P.length), Col = new Float32Array(P.length);
      for (let n = 0; n < t.length; n++) for (let i = 0; i < 3; i++) { P[n * 3 + i] = verts[t[n] * 3 + i]; N[n * 3 + i] = nor[t[n] * 3 + i]; }
      P.set(E.P, t.length * 3); N.set(E.N, t.length * 3); Col.set(M.cloth()); Col.set(E.K, t.length * 3);
      P.set(H.P, (t.length + ne) * 3); N.set(H.N, (t.length + ne) * 3); Col.set(H.K, (t.length + ne) * 3);
      count = t.length + extra;
      const jt = k => joint(verts, k), eye = jt("l-eye"), mouth = jt("mouth");
      chinY = B.rx * .48;
      /* altura dos lábios calibrada na malha base */
      anc = [Math.abs(eye[0]), eye[1], .25 * (1 + .18 * (Number(look.bocaL) || 0)), mouth[1] - (male ? .4703 : .3307) * (1 + headShape(look)[1])];
      if (head) { cy = B.chin + B.h * .25; scale = .8 / B.h; } else { cy = (lo + hi) / 2 + .15; scale = 1.84 / (hi - lo) * Math.min(1, height / maxHeight); }
      set("p", P); set("n", N); set("c", Col); isMale = male ? 1 : 0; draw();
    }
  }
  return { init, fit, viewer, KEYS, DEF };
})();
