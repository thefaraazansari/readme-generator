/** Files: a tray of file cards; the one under the pointer lifts and the rest lean away. */
import HL from "./kernel.js";

const { Cam, clamp, facing, fillet, fit, hull, open, poly, proj, rad, ringAt, rrect, run, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, register } = HL;
const N = 6, W = 84, H = 56, G = 17, REST = -12, BACK = -24, FWD = 20, LIFT = 18;
const X0 = -5, X1 = W + 5, Y0 = -10, Y1 = (N - 1) * G + 10, WH = 22;
const NAMES = ["LICENSE", "tsconfig", "src/", "index.ts", "README.md", "package.json"];
// each file's body, as [from, to, height] rows: what kind of file it is, by shape
const BODY = [
  [[8, 76, 44], [8, 76, 37], [8, 76, 30], [8, 50, 23]],
  [[8, 14, 44], [16, 50, 37], [16, 62, 30], [8, 14, 23]],
  [[8, 40, 42], [8, 40, 30], [46, 76, 42], [46, 76, 30]],
  [[8, 46, 44], [18, 70, 37], [18, 58, 30], [8, 30, 23]],
  [[8, 58, 44], [8, 76, 34], [8, 70, 28], [8, 40, 22]],
  [[8, 14, 45], [16, 56, 38], [24, 70, 31], [16, 44, 24]],
];
export default function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, 0], [X0, Y1, 0], [X0, Y0, H + 8], [X1, Y0, H + 8 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const outer = rrect(X0, Y0, X1, Y1, 6, 6), inner = rrect(X0 + 2.4, Y0 + 2.4, X1 - 2.4, Y1 - 2.4, 3.6, 6);
  const LR = (p) => (p[0][0] <= p[p.length - 1][0] ? p : p.slice().reverse());
  const g = mk("g", {}, svg);
  const add = (d, cls) => mk("path", { d, class: cls }, g);
  add(poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, WH)))), "sil");
  add(poly(ringAt(P, inner, WH)), "nf");
  const cards = [];
  for (let i = 0; i < N; i++) {
    const t0 = [6, 31, 56][i % 3];
    const shape = fillet([[0, 0], [W, 0], [W, H], [t0 + 22, H], [t0 + 22, H + 8], [t0, H + 8], [t0, H], [0, H]], [1, 1, 3.2, 1.8, 2.4, 2.4, 1.8, 3.2]);
    const grp = mk("g", {}, g);
    cards.push({ shape, rows: BODY[i], back: mk("path", { class: "lo" }, grp), face: mk("path", { class: "sil" }, grp), text: mk("path", { class: "nf" }, grp), a: tween(REST), z: tween(0) });
  }
  const iF = LR(ringAt(P, run(inner, front), WH)), oT = LR(ringAt(P, run(outer, front), WH)), oB = LR(ringAt(P, run(outer, front), 0));
  add(poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), "fo");
  add(open(oT), "nf lo");
  add(open(iF), "nf");
  add(open([oT[0], ...oB, oT[oT.length - 1]]), "nf sil");
  const mark = (a) => cards.forEach((c, i) => c.face.classList.toggle("hi", i === (a < 0 ? N - 1 : a)));
  const top = (i) => P(W / 2, i * G + H * Math.sin(rad(REST)), H * Math.cos(rad(REST)));
  const c0 = top(0), c1 = top(1), d = [c1[0] - c0[0], c1[1] - c0[1]];
  const p0 = P(0, 0, 0), p1 = P(1, 0, 0), ex = [p1[0] - p0[0], p1[1] - p0[1]], det = d[0] * ex[1] - d[1] * ex[0];
  const hit = ([x, y]) => {
    const qx = x - c0[0], qy = y - c0[1], s = (qx * ex[1] - qy * ex[0]) / det, r = (d[0] * qy - d[1] * qx) / det;
    return Math.abs(r) > W / 2 + 6 || s < -0.5 || s > N ? -1 : clamp(Math.round(s), 0, N - 1);
  };
  const B = register(stage, (_dt, now) => {
    let moving = false;
    cards.forEach((c, i) => {
      const th = tval(c.a, now), lift = tval(c.z, now), s = Math.sin(rad(th)), co = Math.cos(rad(th)), y = i * G;
      const w = (u, v) => P(u, y + v * s, v * co + lift);
      c.back.setAttribute("d", poly(c.shape.map(([u, v]) => P(u, y + v * s - 1.4 * co, v * co + 1.4 * s + lift))));
      c.face.setAttribute("d", poly(c.shape.map(([u, v]) => w(u, v))));
      c.text.setAttribute("d", c.rows.map(([u0, u1, v]) => seg(w(u0, v), w(u1, v))).join(""));
      if (!tdone(c.a, now) || !tdone(c.z, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);
  let act = -1;
  read.textContent = "rest";
  mark(-1);
  function set(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cards.forEach((c, i) => {
      const delay = Math.abs(i - from) * stag;
      tset(c.a, a < 0 ? REST : i < a ? BACK : i > a ? FWD : 0, now, delay);
      tset(c.z, a === i ? LIFT : 0, now, delay);
    });
    mark(a);
    read.textContent = a < 0 ? "rest" : NAMES[a];
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}
