/* Manequim 3D por medidas. Malha e variações: MakeHuman (assets CC0). */
window.Body = (() => {
  const KEYS = ["cintura", "quadril", "busto", "braco", "coxa"];
  const dec = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
  let M = null;
  function init() {
    if (M) return M;
    const D = window.BODY_DATA, base = Float32Array.from(dec(D.base, Int16Array), v => v / 1000);
    const morphs = {};
    for (const [k, [i, d]] of Object.entries(D.morphs)) morphs[k] = [dec(i, Uint16Array), dec(d, Int16Array)];
    M = { n: D.n, base, morphs, tris: dec(D.tris, Uint16Array), joints: D.joints, male: null, marks: null };
    findMarks(); paint();
    return M;
  }
  function shape(p) {
    const v = M.base.slice();
    const add = (name, k) => { if (!k) return; const [ix, d] = M.morphs[name]; for (let n = 0; n < ix.length; n++) { const i = ix[n] * 3; v[i] += k * d[n * 3] / 1000; v[i + 1] += k * d[n * 3 + 1] / 1000; v[i + 2] += k * d[n * 3 + 2] / 1000; } };
    if (p.w > 0) add("wmax", p.w); else add("wmin", -p.w);
    for (const k of KEYS) { const t = p[k] || 0; if (t > 0) add(k + "+", t); else add(k + "-", -t); }
    return v;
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
    if (k === "braco") {
      const a = joint(v, "l-shoulder"), b = joint(v, "l-elbow"), nor = b.map((x, i) => x - a[i]), o = a.map((x, i) => x + .5 * nor[i]);
      const c = slice(v, o, nor).sort((p, q) => Math.hypot(...p.mid.map((x, i) => x - o[i])) - Math.hypot(...q.mid.map((x, i) => x - o[i])))[0];
      return tape(c.c, nor);
    }
    const o = [0, v[M.marks[k] * 3 + 1], 0], c = (k === "coxa" ? leg : torso)(slice(v, o, [0, 1, 0]));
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
    M.marks = { cintura: search(.60, .68, torso, -1), quadril: search(.49, .55, torso, 1), busto: male ? search(.69, .72, torso, 1) : search(.70, .75, torso, 1), coxa: marker(lo + .42 * (hi - lo)) };
  }
  /* ajusta o manequim: peso e altura dão a forma geral, cada medida refina a sua região */
  function fit(m, male) {
    init();
    const h = m.altura, bmi = m.peso ? m.peso / (h / 100) ** 2 : 22;
    const p = { w: Math.max(-1, Math.min(1.4, bmi < 22 ? (bmi - 22) / 5 : (bmi - 22) / 11)) };
    const cm = (v, k) => { const [lo, hi] = extent(v); return circ(v, k) * h / (hi - lo); };
    const given = KEYS.filter(k => m[k] > 0);
    for (let round = 0; round < 3; round++) for (const k of given) {
      const now = cm(shape(p), k), t = p[k] || 0, probe = t + (m[k] > now ? .5 : -.5), then = cm(shape({ ...p, [k]: probe }), k);
      if (Math.abs(then - now) < .05) continue;
      p[k] = Math.max(-2.5, Math.min(2.5, t + (m[k] - now) * (probe - t) / (then - now)));
    }
    const verts = shape(p), got = {};
    given.forEach(k => got[k] = cm(verts, k));
    return { verts, got };
  }
  /* roupa: top e short (só short no masculino), definidos na malha base */
  function paint() {
    const v = M.base, t = M.tris, [lo, hi] = extent(v);
    /* por vértice: distância do eixo e altura relativa; o corte da roupa é feito no shader */
    M.cloth = () => { const col = new Float32Array(t.length * 3); for (let n = 0; n < t.length; n++) { col[n * 3] = Math.abs(v[t[n] * 3]); col[n * 3 + 1] = (v[t[n] * 3 + 1] - lo) / (hi - lo); } return col; };
  }
  function viewer(canvas) {
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec3 p,n,c;uniform float a,s,asp,cy;varying vec3 N,C;void main(){float k=cos(a),q=sin(a);mat3 r=mat3(k,0,-q,0,1,0,q,0,k);vec3 P=r*(p-vec3(0,cy,0));N=r*n;C=c;gl_Position=vec4(P.x*s/asp,P.y*s,-P.z*.05,1);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision mediump float;uniform float m;varying vec3 N,C;void main(){float sh=step(C.x,2.6)*step(mix(.435,.37,m),C.y)*step(C.y,.575),tp=(1.-m)*step(C.x,1.55)*step(.69,C.y)*step(C.y,.785);vec3 K=mix(vec3(.80,.63,.52),vec3(.34,.35,.37),max(sh,tp));vec3 n=normalize(N);float d=max(dot(n,normalize(vec3(.4,.5,.8))),0.),f=max(dot(n,normalize(vec3(-.7,.2,.3))),0.),r=pow(1.-abs(n.z),3.);gl_FragColor=vec4(K*(.48+.52*d+.18*f)+r*.12,1);}"));
    gl.linkProgram(pr); gl.useProgram(pr); gl.enable(gl.DEPTH_TEST);
    const buf = {}, set = (name, data) => { buf[name] = buf[name] || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); };
    let isMale = 0, angle = .35, scale = .1, cy = 0, count = 0, last = null;
    const U = n => gl.getUniformLocation(pr, n);
    function draw() {
      const d = window.devicePixelRatio || 1, w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
      if (!w || !h || !count) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(U("a"), angle); gl.uniform1f(U("s"), scale); gl.uniform1f(U("asp"), w / h); gl.uniform1f(U("cy"), cy); gl.uniform1f(U("m"), isMale);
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
      show(verts, male, height, maxHeight) {
        const t = M.tris, nor = new Float32Array(M.n * 3), P = new Float32Array(t.length * 3), N = new Float32Array(t.length * 3), [lo, hi] = extent(verts);
        for (let f = 0; f < t.length; f += 3) {
          const [a, b, c] = [t[f] * 3, t[f + 1] * 3, t[f + 2] * 3];
          const u = [0, 1, 2].map(i => verts[b + i] - verts[a + i]), w = [0, 1, 2].map(i => verts[c + i] - verts[a + i]);
          const x = u[1] * w[2] - u[2] * w[1], y = u[2] * w[0] - u[0] * w[2], z = u[0] * w[1] - u[1] * w[0];
          for (const k of [a, b, c]) { nor[k] += x; nor[k + 1] += y; nor[k + 2] += z; }
        }
        for (let n = 0; n < t.length; n++) for (let i = 0; i < 3; i++) { P[n * 3 + i] = verts[t[n] * 3 + i]; N[n * 3 + i] = nor[t[n] * 3 + i]; }
        count = t.length; cy = (lo + hi) / 2; scale = 1.9 / (hi - lo) * Math.min(1, height / maxHeight);
        set("p", P); set("n", N); set("c", M.cloth()); isMale = male ? 1 : 0; draw();
      }
    };
  }
  return { init, fit, viewer, KEYS };
})();
