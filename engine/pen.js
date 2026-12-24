// Draws hand-made looking marks as SVG. Same input, same drawing.
window.Pen = (() => {
  const rnd = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const curve = p => p.reduce((d, q, i) => { if (!i) return `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`; const a = p[i - 1], z = p[i - 2] || a, n = p[i + 1] || q; return d + `C${(a[0] + (q[0] - z[0]) / 6).toFixed(1)} ${(a[1] + (q[1] - z[1]) / 6).toFixed(1)} ${(q[0] - (n[0] - a[0]) / 6).toFixed(1)} ${(q[1] - (n[1] - a[1]) / 6).toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`; }, '');
  function path(style, [x, y, w, h], seed, pad = 10) {
    const r = rnd(seed * 7919 + 13), p = [];
    if (style === 'underline') { const n = Math.max(3, Math.round(w / 90)); for (let i = 0; i <= n; i++) p.push([x - 4 + (w + 8) * i / n, y + h + 5 + (r() - .5) * 5]); return curve(p); }
    // a squarish loop that overshoots its start, like a real circled word
    const cx = x + w / 2, cy = y + h / 2, a = w / 2 + pad + r() * 5, b = h / 2 + pad + r() * 4, st = -2.3 + r() * .4, k = Math.min(w, h) > 90 ? 5 : 2.6;
    for (let i = 0; i <= 30; i++) { const t = st + i / 30 * (Math.PI * 2 + .45), c = Math.cos(t), s = Math.sin(t), g = 1 + (r() - .5) * .025 + i / 30 * .03; p.push([cx + Math.sign(c) * Math.abs(c) ** (2 / k) * a * g, cy + Math.sign(s) * Math.abs(s) ** (2 / k) * b * g]); }
    return curve(p);
  }
  return { path, rnd };
})();
