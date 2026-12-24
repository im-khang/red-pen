// The marked screenshot: page on the left, notes in the margin.
window.ready = (async () => {
  const W = 1280, H = DATA.page.height; await document.fonts.load('40px Hand');
  document.body.style.cssText = `width:${W + 300}px;height:${H}px;background:#fff`;
  const img = new Image(); img.src = DATA.img; img.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px`; document.body.append(img); await img.decode();
  let s = '', last = 0;
  DATA.marks.forEach((m, i) => {
    m.boxes.forEach((b, j) => { s += `<path d="${Pen.path(m.style, b, m.id * 50 + j, 7)}" fill="none" stroke="#e0201b" stroke-width="4" stroke-linecap="round" opacity=".88"/>`; });
    const b = m.boxes[0], y = Math.min(H - 60, Math.max(last + 74, b[1] + b[3] / 2)); last = y;
    s += `<g font-family="Hand" fill="#e0201b"><text x="${W + 16}" y="${y}" font-size="33" font-weight="700">${m.id}. ${m.note}${m.count > 1 ? ` x${m.count}` : ''}</text><text x="${W + 16}" y="${y + 26}" font-size="23">${m.measured.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></g>`;
    s += `<text x="${b[0] - 6}" y="${b[1] - 8}" font-family="Hand" font-weight="700" font-size="30" fill="#e0201b">${m.id}</text>`;
  });
  document.body.insertAdjacentHTML('beforeend', `<svg style="position:absolute;left:0;top:0" width="${W + 300}" height="${H}">${s}</svg>`); return 1;
})();
