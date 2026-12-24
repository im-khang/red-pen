// before with marks, then after. show(t) draws the picture at t seconds; nothing depends on real time.
const W = 1080, H = 1350, PW = 1280, O = DATA.opt, RED = '#e3241b', PAPER = '#efece4', INK = '#17181a';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), out = t => 1 - (1 - clamp(t)) ** 4, io = t => (t = clamp(t), t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2), mix = (a, b, t) => a + (b - a) * t;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const el = (p, css, html = '') => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;' + css; d.innerHTML = html; p.append(d); return d; };
const SANS = '"Inter","Helvetica Neue",Arial,sans-serif', TOP = 212, FOOT = DATA.opt.handle ? 44 : 0;
window.ready = (async () => {
  await document.fonts.load('60px Hand');
  document.body.style.cssText = `width:${W}px;height:${H}px;background:${PAPER};overflow:hidden;position:relative`;
  const before = DATA.before, after = DATA.after, BH = before.page.height, AH = after.page.height, total = before.total;
  const view = el(document.body, `left:0;top:${TOP}px;width:${W}px;height:${H - TOP - FOOT}px;overflow:hidden;background:${PAPER}`), VH = H - TOP - FOOT;
  const page = async (img, h) => { const w = el(view, `left:0;top:0;width:${PW}px;height:${h}px;transform-origin:0 0;box-shadow:0 14px 60px rgba(0,0,0,.28)`), i = new Image(); i.src = img; i.style.cssText = `display:block;width:${PW}px;height:${h}px`; w.append(i); await i.decode(); return w; };
  const A = await page(before.img, BH), B = await page(after.img, AH);
  let svg = '', n = 0; const strokes = [];
  before.marks.forEach(m => m.boxes.forEach((b, j) => { svg += `<path d="${Pen.path(m.style, b, m.id * 50 + j, 9)}" pathLength="1" fill="none" stroke="${RED}" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 1" stroke-dashoffset="1"/>`; strokes.push({ m, b }); }));
  A.insertAdjacentHTML('beforeend', `<svg style="position:absolute;left:0;top:0;overflow:visible" width="${PW}" height="${BH}">${svg}</svg>`);
  const paths = [...A.querySelectorAll('path')];
  // stops: the camera goes to a group of boxes. Default: the first box of each kind.
  const stops = (O.stops || before.marks.slice(0, 5).map(m => ({ kind: m.kind }))).map(s => {
    const m = before.marks.find(x => x.kind === s.kind), idx = strokes.map((k, i) => [k, i]).filter(([k]) => k.m === m).map(([, i]) => i);
    const use = (s.pick || [1]).map(n => idx[n - 1]).filter(i => i !== undefined), bs = use.map(i => strokes[i].b), x = Math.min(...bs.map(b => b[0])), y = Math.min(...bs.map(b => b[1])), w = Math.max(...bs.map(b => b[0] + b[2])) - x, h = Math.max(...bs.map(b => b[1] + b[3])) - y;
    return { use, note: s.note || m.note, box: [x, y, w, h], hold: s.hold || 1.7 };
  }).filter(s => s.use.length);
  stops.forEach(s => { const [x, y, w, h] = s.box, z = clamp(Math.min(900 / (w + 90), 560 / (h + 60)), .8, 2.3); s.cam = [clamp(x + w / 2, W / 2 / z - 40, PW - W / 2 / z + 40), y + h / 2 + 60 / z, z]; s.tag = el(view, `left:0;top:0;padding:2px 26px 10px;background:#fffdf6;color:${RED};font:700 92px/1 Hand;white-space:nowrap;transform-origin:50% 50%;box-shadow:0 8px 26px rgba(0,0,0,.35)`, esc(s.note)); s.tw = s.tag.offsetWidth; });
  const head = el(document.body, `left:0;top:0;width:${W}px;height:${TOP}px;background:${PAPER};z-index:5`);
  const title = el(head, `left:54px;top:44px;font:800 58px/1.08 ${SANS};letter-spacing:-.035em;color:${INK};width:780px`), num = el(head, `right:50px;top:20px;width:210px;text-align:center;color:${RED};font:700 150px/1 Hand`), lab = el(head, `right:50px;top:154px;width:210px;text-align:center;color:${RED};font:700 38px/1 Hand`);
  el(document.body, `right:26px;bottom:12px;z-index:9;font:600 20px/1 ${SANS};color:#6b6862`, esc(O.handle || ''));
  const L1 = O.before || 'My agent built this page.', L2 = O.after || 'Same page, after.', L3 = O.end || 'Before and after.';
  // timeline
  const intro = 1.5; let t = intro; stops.forEach(s => { s.t = t; t += s.hold; }); const tAll = t, tSwap = tAll + 1.7, tWalk = tSwap + 1.1, tEnd = tWalk + 3.2, END = tEnd + 2.8;
  const full = (h, z = W / PW) => [PW / 2, VH / 2 / z, z], wide = [PW / 2, BH / 2, Math.min(VH / (BH + 120), .8)];
  const put = (d, [x, y, z], dx = 0) => { d.style.transform = `translate(${W / 2 - x * z + dx}px,${VH / 2 - y * z}px) scale(${z})`; };
  const lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), a[2] * (b[2] / a[2]) ** k];
  const say = s => { if (title.textContent !== s) title.textContent = s; };
  window.show = t => {
    let cam = full(BH); for (const s of stops) cam = lerp(cam, s.cam, io((t - s.t) / .7)); cam = lerp(cam, wide, io((t - tAll) / .8));
    const swap = io((t - tSwap) / .8), end = io((t - tEnd) / .8);
    // first picture: the first stop is already marked, so the still frame tells the story
    const done = new Array(paths.length).fill(0); stops.forEach((s, k) => s.use.forEach((i, j) => { done[i] = Math.max(done[i], k ? out((t - s.t - .5 - j * .11) / .42) : 1); }));
    const rest = done.map((v, i) => v ? -1 : i).filter(i => i >= 0 && t >= tAll); rest.forEach((i, j) => { done[i] = out((t - tAll - .55 - j * (.7 / Math.max(1, rest.length))) / .3); });
    paths.forEach((p, i) => { p.setAttribute('stroke-dashoffset', done[i] >= .999 ? 0 : 1 - done[i]); p.style.opacity = done[i] > .01 ? 1 : 0; p.setAttribute('stroke-width', clamp(5.5 / mix(cam[2], .5, end), 4, 15)); });
    stops.forEach((s, k) => { const on = k ? out((t - s.t - .62) / .28) : 1, off = clamp((t - (s.t + s.hold) - .02) / .18), z = cam[2], [x, y, w, h] = s.box, cx = clamp((x + w / 2 - cam[0]) * z + W / 2, s.tw / 2 + 40, W - s.tw / 2 - 40), cy = (y + h - cam[1]) * z + VH / 2 + 84; s.tag.style.opacity = on * (1 - off); s.tag.style.transform = `translate(${cx - s.tw / 2}px,${cy - 52}px) rotate(-3deg) scale(${mix(1.25, 1, on)})`; });
    const seenN = Math.round(done.reduce((a, b) => a + (b > .5), 0)), z2 = Math.min((VH - 170) / BH, 480 / PW);
    // after page: slides in over the marked one, walks down, then both stand side by side
    const zf = W / PW, y0 = VH / 2 / zf, y1 = Math.max(y0, AH - VH / 2 / zf), walk = [PW / 2, mix(y0, Math.min(y1, y0 + 1150), io((t - tWalk - .7) / 2.3)), zf];
    const side = (h, right) => { const z = 504 / PW; return [PW / 2 + (right ? -1 : 1) * 264 / z, VH / 2 / z - 12 / z, z]; };
    put(A, lerp(cam, side(BH, false), end), 0); put(B, lerp(walk, side(AH, true), end), (1 - swap) * (W + 60)); B.style.visibility = swap > 0 ? 'visible' : 'hidden';
    A.style.visibility = swap >= 1 && end <= 0 ? 'hidden' : 'visible';
    say(t < tSwap + .35 ? L1 : t < tEnd + .3 ? L2 : L3);
    const c = t < tSwap + .35 ? seenN : after.total; num.textContent = c; lab.textContent = c === 1 ? 'red mark' : 'red marks';
  };
  show(0); return END;
})();
