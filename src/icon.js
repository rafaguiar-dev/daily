const { nativeImage } = require('electron');

// ---------- ícone: o "D" do Daily, desenhado em código (sem arquivo) ----------
// Quadrado arredondado em degradê azul + D branco em traço com um ponto no meio.
function drawIcon(size, badge = false) {
  const buf = Buffer.alloc(size * size * 4);
  const SS = 4; // amostras por lado (borda lisa)
  const rad = size * 0.27;
  const off = size * 0.2;
  const k = (size * 0.6) / 24; // 24 = tamanho do desenho original
  const sw = 2.4 / 2; // meia espessura do traço
  const seg = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  };
  const inD = (u, v) => {
    let d = Math.min(seg(u, v, 7, 5, 11.5, 5), seg(u, v, 7, 19, 11.5, 19), seg(u, v, 7, 5, 7, 19));
    if (u >= 11.5) d = Math.min(d, Math.abs(Math.hypot(u - 11.5, v - 12) - 7));
    return d <= sw || Math.hypot(u - 11.6, v - 12) <= 2.2;
  };
  const inTile = (x, y) => {
    const qx = Math.max(Math.abs(x - size / 2) - (size / 2 - rad), 0);
    const qy = Math.max(Math.abs(y - size / 2) - (size / 2 - rad), 0);
    return Math.hypot(qx, qy) <= rad;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let tile = 0, glyph = 0, dot = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS, py = y + (sy + 0.5) / SS;
          if (!inTile(px, py)) continue;
          tile++;
          if (inD((px - off) / k, (py - off) / k)) glyph++;
          if (badge && Math.hypot(px - size * 0.82, py - size * 0.18) < size * 0.2) dot++;
        }
      }
      const n = SS * SS;
      const t = (x + y) / (2 * size); // degradê na diagonal
      let R = 91 + (143 - 91) * t, G = 108 + (160 - 108) * t, B = 255;
      const g = glyph / Math.max(tile, 1);
      R += (255 - R) * g; G += (255 - G) * g; B += (255 - B) * g;
      if (dot) { const d = dot / Math.max(tile, 1); R += (255 - R) * d; G += (80 - G) * d; B += (100 - B) * d; }
      const i = (y * size + x) * 4;
      buf[i] = Math.round(B);
      buf[i + 1] = Math.round(G);
      buf[i + 2] = Math.round(R);
      buf[i + 3] = Math.round((tile / n) * 255);
    }
  }
  return nativeImage.createFromBitmap(buf, { width: size, height: size });
}

module.exports = { drawIcon };
