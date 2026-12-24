// Runs in the page. Returns what can be measured, in page pixels. The agent decides what is really a fault.
() => {
  const out = [], vw = document.documentElement.clientWidth;
  const all = [...document.body.querySelectorAll('*')].filter(e => !e.closest('script,style,noscript,template,svg *'));
  const cs = new Map(), S = e => cs.get(e) || (cs.set(e, getComputedStyle(e)), cs.get(e));
  const box = e => { const r = e.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.width, r.height]; };
  const seen = e => { const r = e.getBoundingClientRect(), s = S(e); return r.width > 3 && r.height > 3 && r.right > 0 && r.left < vw && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && (!e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true })); };
  const own = e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join(' ').replace(/\s+/g, ' ').trim();
  const cv = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgba = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
  const lum = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  // solid colour behind an element, or null when an image or gradient makes it unknowable
  const behind = e => { const st = []; for (let n = e; n; n = n.parentElement) { const s = S(n) || getComputedStyle(n); if (s.backgroundImage !== 'none') return null; const c = rgba(s.backgroundColor); if (c[3] > 0) st.push(c); if (c[3] === 1) break; } return st.reverse().reduce((b, c) => over(c, b), [255, 255, 255, 1]); };
  const words = e => { const g = document.createRange(); g.selectNodeContents(e); const r = [...g.getClientRects()].filter(r => r.width > 1); if (!r.length) return box(e); const x = Math.min(...r.map(r => r.left)), y = Math.min(...r.map(r => r.top)); return [x + scrollX, y + scrollY, Math.max(...r.map(r => r.right)) - x, Math.max(...r.map(r => r.bottom)) - y]; };
  const add = (kind, e, measured, style = 'circle', b = style === 'underline' || kind === 'claim' ? words(e) : undefined) => out.push({ kind, style, measured, text: (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80), box: (b || box(e)).map(Math.round), el: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') });
  const vis = all.filter(seen), texts = vis.filter(e => own(e).length > 1);
  const px = v => parseFloat(v) || 0, heads = vis.filter(e => /^H[1-6]$/.test(e.tagName));
  const isCtl = e => !!e.closest('a,button,input,select,textarea,label,[role=button],[role=tab],summary');
  const emoji = /\p{Extended_Pictographic}/u, onlyEmoji = t => t && emoji.test(t) && !t.replace(/[\p{Extended_Pictographic}\uFE0F\u200D\s]/gu, '');
  const isBox = e => { const s = S(e), b = e.getBoundingClientRect(); return b.width > 90 && b.height > 50 && px(s.borderTopLeftRadius) >= 6 && ((px(s.borderTopWidth) >= 1 && rgba(s.borderTopColor)[3] > 0.04) || s.boxShadow !== 'none' || rgba(s.backgroundColor)[3] > 0.02); };

  for (const e of vis) {
    const s = S(e), r = e.getBoundingClientRect(), l = px(s.borderLeftWidth), t = px(s.borderTopWidth);
    if (l >= 3 && l <= 8 && t < l - 1 && r.height > 30 && rgba(s.borderLeftColor)[3] > 0.3 && e.tagName !== 'BLOCKQUOTE') add('side-stripe', e, `${l}px stripe on one side`);
    if ((s.webkitBackgroundClip === 'text' || s.backgroundClip === 'text') && s.backgroundImage.includes('gradient')) add('gradient-text', e, 'text filled with a gradient', 'underline');
    else if (s.backgroundImage.includes('gradient') && r.width > 40 && r.height > 24) {
      const cols = (s.backgroundImage.match(/(rgba?|hsla?|oklch|oklab|color)\([^()]*\)|#[0-9a-f]{3,8}/gi) || []).map(rgba).filter(c => c[3] > 0.25).map(hsl).filter(c => c[1] > 0.35 && c[2] > 0.2 && c[2] < 0.85);
      if (cols.filter(c => c[0] >= 235 && c[0] <= 310).length) add('purple-gradient', e, `gradient through hue ${Math.round(cols.find(c => c[0] >= 235 && c[0] <= 310)[0])}`);
    }
    const sh = s.boxShadow !== 'none' && s.boxShadow.match(/^((?:rgba?|oklch|oklab|color)\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px/);
    if (sh && +sh[4] >= 18 && rgba(sh[1])[3] >= 0.15 && hsl(rgba(sh[1]))[1] > 0.4) add('glow', e, `coloured shadow, ${Math.round(+sh[4])}px blur`);
    if (r.width <= 14 && r.height <= 14 && Math.abs(r.width - r.height) < 2 && px(s.borderTopLeftRadius) >= r.width / 2 - 1 && rgba(s.backgroundColor)[3] > 0.5 && !e.children.length && !own(e) && s.animationName !== 'none') add('pulse-dot', e, 'dot that pulses');
    if (isBox(e)) { let d = 0; for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) if (isBox(n)) d++; if (d >= 2) e.__deep = d; }
  }
  for (const e of vis) if (e.__deep && !vis.some(c => c !== e && e.contains(c) && c.__deep)) add('box-in-box', e, `${e.__deep + 1} boxes deep`);
  for (const e of texts) {
    const s = S(e), t = own(e), f = px(s.fontSize), b = e.getBoundingClientRect();
    if (onlyEmoji(t) && f >= 14) { add('emoji-icon', e, 'emoji used as an icon'); continue; }
    if (/^H[1-6]$/.test(e.tagName) && emoji.test(t)) add('emoji-icon', e, 'emoji inside a heading', 'underline');
    const upper = s.textTransform === 'uppercase' || (/[A-Z]{3}/.test(t) && t === t.toUpperCase());
    if (upper && f <= 14 && t.length < 48 && !isCtl(e) && heads.some(h => { const g = h.getBoundingClientRect(); return g.top >= b.bottom - 4 && g.top - b.bottom < 44 && Math.abs((g.left + g.width / 2) - (b.left + b.width / 2)) < g.width / 2 + 40 && px(S(h).fontSize) >= 20; })) add('eyebrow', e, `${Math.round(f)}px capitals above a heading`, 'underline');
    else if (px(s.borderTopLeftRadius) >= b.height / 2 - 1 && b.height < 44 && b.height > 14 && b.width > b.height * 1.3 && !isCtl(e) && (rgba(s.backgroundColor)[3] > 0.03 || px(s.borderTopWidth) >= 1)) add('pill', e, 'pill that does nothing');
    if (f < 12 && t.length > 2) add('tiny-text', e, `${+f.toFixed(1)}px text`, 'underline');
    const bg = behind(e); if (bg && !e.closest('[aria-hidden=true],[disabled]') && !(s.webkitBackgroundClip === 'text')) { const fg = over(rgba(s.color), bg), a = lum(fg), c = lum(bg), k = (Math.max(a, c) + .05) / (Math.min(a, c) + .05), big = f >= 24 || (f >= 18.66 && +s.fontWeight >= 700), need = big ? 3 : 4.5; if (k < need - 0.05) add('low-contrast', e, `contrast ${k.toFixed(1)}:1, needs ${need}:1`, 'underline'); }
    const num = /^[~+]?\d[\d.,]*\s*([kmb]\+?|\+|%|x|★|\/5)\s*★?$/i.test((e.innerText || '').trim()) && f >= 20;
    if (num || /\b(joined|trusted|loved|used|chosen) by\s+(over\s+|more than\s+)?\d|\bjoin\s+(over\s+)?\d[\d,.]*\s*[k+]?|\b(featured in|as seen (in|on))\b/i.test(t) || /★{4,}|⭐{4,}/.test(t)) add('claim', e, `"${t.slice(0, 34)}"`);
    const w = t.match(/\b(seamless(ly)?|effortless(ly)?|elevate|supercharge|unleash|unlock|game.chang\w+|cutting.edge|next.level|revolutioni\w+|empower\w*|all.in.one|10x|transform your|take control|built for modern|say goodbye)\b/i); if (w) add('stock-phrase', e, `"${w[0].toLowerCase()}"`, 'underline');
    if (/^(0\d)\s*([/.:|—–-]|$)/.test(t) && t.length < 30) add('fake-number', e, `"${t.slice(0, 12)}" numbering`);
  }
  // rows of three or more siblings with the same shape: small picture, heading, sentence
  for (const p of vis) {
    const k = [...p.children].filter(c => seen(c) && isBox(c)); if (k.length < 3) continue;
    const sig = c => [...c.children].filter(seen).map(x => x.tagName[0] === 'H' ? 'H' : own(x).length > 24 || x.tagName === 'P' ? 'P' : 'I').join('');
    const a = sig(k[0]), y = k[0].getBoundingClientRect().top; if (!/^I+H.*P/.test(a) || !k.every(c => sig(c) === a) || Math.abs(k[2].getBoundingClientRect().top - y) > 4) continue;
    const bs = k.map(box), x0 = Math.min(...bs.map(b => b[0])), y0 = Math.min(...bs.map(b => b[1])); add('same-cards', p, `${k.length} cards with the same recipe`, 'circle', [x0, y0, Math.max(...bs.map(b => b[0] + b[2])) - x0, Math.max(...bs.map(b => b[1] + b[3])) - y0]);
  }
  // text with something painted over it: ask the browser what is on top at points along each line
  const X0 = scrollX, Y0 = scrollY, moving = e => { for (let n = e; n; n = n.parentElement) if (['fixed', 'sticky'].includes(S(n).position)) return true; return false; };
  for (const e of texts.slice(0, 600)) {
    if (e.closest('[aria-hidden=true]') || moving(e)) continue;
    const g = document.createRange(), node = [...e.childNodes].find(n => n.nodeType === 3 && n.data.trim()); g.selectNodeContents(node);
    scrollTo({ top: g.getBoundingClientRect().top + scrollY - 300, behavior: 'instant' });
    let hit = 0, n = 0;
    for (const r of [...g.getClientRects()].slice(0, 6)) for (const fx of [.08, .3, .5, .7, .92]) {
      const st = document.elementsFromPoint(r.left + r.width * fx, r.top + r.height * .5), at = st.indexOf(e); if (at < 0) continue; n++;
      if (st.slice(0, at).some(o => !e.contains(o) && !o.contains(e) && !moving(o) && (rgba(S(o).backgroundColor)[3] > .3 || px(S(o).borderTopWidth) >= 1 || own(o)))) hit++;
    }
    if (n && hit) add('overlap', e, 'something is drawn over this text');
  }
  scrollTo({ left: X0, top: Y0, behavior: 'instant' });
  const long = texts.filter(e => own(e).length > 20 && !isCtl(e)), mid = long.filter(e => S(e).textAlign === 'center');
  const uniq = f => new Set(texts.map(f)).size;
  return { marks: out, page: { width: vw, height: document.documentElement.scrollHeight, textBlocks: long.length, centred: mid.length, fontSizes: uniq(e => S(e).fontSize), radii: new Set(vis.map(e => S(e).borderTopLeftRadius).filter(v => px(v) > 0)).size, boxes: vis.filter(isBox).length } };
}
