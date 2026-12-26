/* First page: a moonlit lake with depth. Far things move less than near things. */
const Scene3D = (() => {
  let cv, g, petals, still, W, H, moon, ridges, stars, lamps, flying, glow;
  let tx = 0, ty = 0, cx = 0, cy = 0;
  const R = Math.random, TAU = Math.PI * 2;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // a lit sphere, shaded pixel by pixel once
  function makeMoon() {
    const n = 420, c = canvas(n, n), x = c.getContext('2d'), img = x.createImageData(n, n);
    const spots = Array.from({ length: 70 }, (_, i) => [R() * 1.7 - .85, R() * 1.7 - .85, i < 7 ? .14 + R() * .2 : .02 + R() * .06, i < 7 ? .16 : .09]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1, d = u * u + v * v;
      if (d > 1) continue;
      const z = Math.sqrt(1 - d);
      let tone = 1;
      for (const [a, b, r, k] of spots) { const q = ((u - a) ** 2 + (v - b) ** 2) / (r * r); if (q < 1) tone -= k * (1 - q * q); }
      const light = Math.max(0, -u * .5 - v * .45 + z * .74), s = (.34 + .74 * light) * tone, p = (j * n + i) * 4;
      img.data[p] = 255 * s; img.data[p + 1] = 228 * s; img.data[p + 2] = 212 * s;
      img.data[p + 3] = 255 * Math.min(1, (1 - Math.sqrt(d)) * n / 3);
    }
    x.putImageData(img, 0, 0); return c;
  }
  function makeRidge(base, rough, top, bottom) {
    const c = canvas(Math.ceil(W * 1.16), Math.ceil(H)), x = c.getContext('2d');
    const f = x.createLinearGradient(0, H * (base - rough), 0, H * .74);
    f.addColorStop(0, top); f.addColorStop(1, bottom);
    x.fillStyle = f; x.beginPath(); x.moveTo(0, H * .74);
    const a = R() * 9, b = R() * 9;
    for (let i = 0; i <= c.width; i += 6) {
      const t = i / c.width;
      x.lineTo(i, H * (base - rough * (.55 * Math.abs(Math.sin(t * 5 + a)) + .3 * Math.abs(Math.sin(t * 13 + b)) + .06 * Math.sin(t * 47))));
    }
    x.lineTo(c.width, H * .74); x.fill(); return c;
  }
  const lamp = (depth) => ({ x: R(), y: R(), d: depth, phase: R() * TAU });
  const flyer = (z) => ({ x: (R() - .5) * 2.6, y: (R() - .5) * 2, z: z || 3, a: R() * TAU, flip: R() * TAU, tone: R() * 3 | 0 });

  function resize() {
    if (!cv) return;
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(devicePixelRatio || 1, 1.5);
    if (w === W && h === H) return;
    W = w; H = h; cv.width = w * k; cv.height = h * k; g.setTransform(k, 0, 0, k, 0, 0);
    ridges = [makeRidge(.72, .2, '#4a2a55', '#6b3a63'), makeRidge(.735, .13, '#33193d', '#4a2449'), makeRidge(.745, .07, '#1d0d24', '#2b1230')];
    stars = Array.from({ length: Math.min(170, W * H / 6000) }, () => ({ x: R(), y: R() * .68, r: .4 + R() * 1.3, p: R() * TAU, d: R() }));
  }
  function draw(time, dt) {
    cx += (tx - cx) * Math.min(1, dt * 3); cy += (ty - cy) * Math.min(1, dt * 3);
    const sx = cx + Math.sin(time * .23) * .35, sy = cy + Math.sin(time * .31) * .2;   // the camera drifts on its own too
    const horizon = H * .74;
    let f = g.createLinearGradient(0, 0, 0, horizon);
    f.addColorStop(0, '#0d0716'); f.addColorStop(.55, '#2b1436'); f.addColorStop(1, '#8a4a6e');
    g.fillStyle = f; g.fillRect(0, 0, W, horizon);
    g.fillStyle = '#fff1e4';
    for (const s of stars) {
      g.globalAlpha = .35 + .55 * Math.abs(Math.sin(time * .7 + s.p));
      g.fillRect(s.x * W - sx * 10 * s.d, s.y * H - sy * 6 * s.d, s.r, s.r);
    }
    const r = Math.min(W, H) * .25, mx = W * .5 - sx * 14, my = H * .36 - sy * 8;
    g.globalAlpha = 1;
    f = g.createRadialGradient(mx, my, r * .8, mx, my, r * 2.4);
    f.addColorStop(0, 'rgba(255,205,200,.38)'); f.addColorStop(1, 'rgba(255,190,200,0)');
    g.fillStyle = f; g.fillRect(0, 0, W, horizon);
    g.globalAlpha = .62; g.drawImage(moon, mx - r, my - r, r * 2, r * 2); g.globalAlpha = 1;
    ridges.forEach((c, i) => g.drawImage(c, -W * .08 - sx * (14 + i * 16), -sy * (2 + i * 3)));
    // lake
    f = g.createLinearGradient(0, horizon, 0, H);
    f.addColorStop(0, '#6e3a62'); f.addColorStop(.18, '#2d1438'); f.addColorStop(1, '#0c0612');
    g.fillStyle = f; g.fillRect(0, horizon - 1, W, H - horizon + 1);
    g.fillStyle = '#ffd9cc';
    for (let i = 0; i < 34; i++) {            // moonlight broken up by ripples, wider as it comes closer
      const t = i / 34, y = horizon + 2 + t * t * (H - horizon), wave = Math.sin(time * 1.3 + i * 1.9);
      const len = r * (.35 + t * 1.3) * (.55 + .45 * Math.sin(time * .9 + i * 2.7));
      g.globalAlpha = .34 * (1 - t);
      g.fillRect(mx - len / 2 + wave * (4 + t * 22), y, len, 1 + t * 2.4);
    }
    // sky lanterns: small and slow far away, large and quicker up close
    for (const l of lamps) {
      l.y -= dt * (.008 + l.d * .022); if (l.y < -.12) { l.y = 1.05; l.x = R(); }
      const s = 5 + l.d * l.d * 26, x = l.x * W + Math.sin(time * .5 + l.phase) * 12 - sx * l.d * 70, y = l.y * H - sy * l.d * 35;
      g.globalAlpha = .35 + l.d * .6;
      g.drawImage(glow, x - s * 2.4, y - s * 2.4, s * 4.8, s * 4.8);
      g.fillStyle = '#ffb877'; g.beginPath();
      g.moveTo(x - s * .5, y - s * .55); g.quadraticCurveTo(x, y - s * .95, x + s * .5, y - s * .55);
      g.lineTo(x + s * .34, y + s * .55); g.lineTo(x - s * .34, y + s * .55); g.fill();
      g.fillStyle = '#fff0c4'; g.fillRect(x - s * .24, y + s * .3, s * .48, s * .2);
    }
    // petals flying out of the distance toward the viewer
    flying.forEach((p, i) => {
      p.z -= dt * .28; p.a += dt * .8; p.flip += dt * 1.8;
      const x = W / 2 + (p.x / p.z) * W * .5 - sx * 60 / p.z, y = H / 2 + (p.y / p.z) * H * .5 - sy * 40 / p.z, s = 13 / p.z;
      if (p.z < .3 || x < -80 || x > W + 80 || y < -80 || y > H + 80) { flying[i] = flyer(); return; }
      g.save(); g.translate(x, y); g.rotate(p.a); g.scale(Math.cos(p.flip) * .85 + .15, 1);
      g.globalAlpha = Math.min(1, (3 - p.z) * 1.4) * Math.min(1, (p.z - .3) * 1.6) * .9;
      g.drawImage(petals[p.tone], -s / 2, -s / 2, s, s); g.restore();
    });
    g.globalAlpha = 1;
  }
  return {
    init(el, petalArt, calm) {
      cv = el; g = cv.getContext('2d'); petals = petalArt; still = calm; moon = makeMoon();
      glow = canvas(64, 64);
      const x = glow.getContext('2d'), f = x.createRadialGradient(32, 32, 2, 32, 32, 32);
      f.addColorStop(0, 'rgba(255,170,100,.75)'); f.addColorStop(1, 'rgba(255,140,110,0)'); x.fillStyle = f; x.fillRect(0, 0, 64, 64);
      lamps = Array.from({ length: 16 }, (_, i) => lamp((i / 16) ** 1.4)).sort((a, b) => a.d - b.d);
      flying = Array.from({ length: 34 }, () => flyer(.4 + R() * 2.6));
      // mouse on a computer, tilt on a phone
      addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; });
      addEventListener('deviceorientation', e => {
        if (e.gamma == null) return;
        tx = Math.max(-1, Math.min(1, e.gamma / 25)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
      });
      resize();
    },
    resize,
    frame(time, dt) { draw(still ? 0 : time, still ? 0 : dt); }
  };
})();
