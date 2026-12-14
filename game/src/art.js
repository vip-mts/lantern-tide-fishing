// Painting Lantern Tide: sky, hills, water, the pier, the fisher, and fish
// drawn species by species. Everything is canvas paths — no image files —
// so the screenshots are renders of exactly this code.

export const VIEW = { width: 1280, height: 720, horizon: 318 };

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, { fill = 'rgba(16,32,44,0.82)', edge = 'rgba(255,214,140,0.35)', r = 14 } = {}) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function text(ctx, value, x, y, { size = 16, color = '#f4ecd8', weight = 600, align = 'left', font = 'Georgia, serif', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
  ctx.restore();
}

// Deterministic pseudo-random from a seed, so scenery is stable frame to frame.
export function seeded(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function paintSky(ctx, hour, t) {
  const { width, horizon } = VIEW;
  ctx.fillStyle = gradient(ctx, 0, 0, 0, horizon, [[0, hour.sky[0]], [0.62, hour.sky[1]], [1, hour.sky[2]]]);
  ctx.fillRect(0, 0, width, horizon + 2);
  // Sun low over the far shore, with a halo that warms at dawn and dusk.
  const sunX = 180 + hour.sun * 920;
  const sunY = horizon - 150 + Math.abs(hour.sun - 0.5) * 190;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, `rgba(255,226,160,${0.75 - hour.glow * 0.15})`);
  halo.addColorStop(1, 'rgba(255,226,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  // Drifting cloud bands.
  const rand = seeded(77);
  for (let i = 0; i < 9; i += 1) {
    const cx = ((rand() * 1400 + t * (4 + i)) % 1500) - 110;
    const cy = 40 + rand() * 120;
    const cw = 80 + rand() * 140;
    ctx.fillStyle = 'rgba(255,248,232,0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw / 2, 10 + rand() * 7, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.26, cy - 8, cw / 3.2, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.28, cy - 5, cw / 3.6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,248,232,0.2)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 9, cw / 2.3, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far hills in two receding ridges.
  ridge(ctx, horizon, 58, 'rgba(52,84,92,0.55)', 1234);
  ridge(ctx, horizon, 34, 'rgba(38,66,66,0.85)', 987);
  // Pine silhouettes along the near ridge.
  const randPine = seeded(2468);
  ctx.fillStyle = 'rgba(26,52,50,0.9)';
  for (let i = 0; i < 46; i += 1) {
    const px = randPine() * VIEW.width;
    const ph = 15 + randPine() * 24;
    const py = horizon - 4 - randPine() * 16;
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px - ph * 0.3, py);
    ctx.lineTo(px + ph * 0.3, py);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(px - 1.4, py, 2.8, 5);
  }
  // A distant lighthouse with a turning beam at dusk.
  const lx = 1152;
  ctx.fillStyle = '#e8e0cc';
  ctx.fillRect(lx, horizon - 96, 16, 96);
  ctx.fillStyle = '#b8503c';
  ctx.fillRect(lx, horizon - 78, 16, 14);
  ctx.fillRect(lx, horizon - 48, 16, 14);
  ctx.fillStyle = '#33404c';
  ctx.fillRect(lx - 3, horizon - 108, 22, 13);
  if (hour.glow > 0.3) {
    const beam = ctx.createRadialGradient(lx + 8, horizon - 102, 2, lx + 8, horizon - 102, 150);
    beam.addColorStop(0, `rgba(255,214,120,${0.55 * hour.glow})`);
    beam.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(lx - 150, horizon - 252, 316, 300);
  }
  // Birds heading home.
  ctx.strokeStyle = 'rgba(30,44,56,0.65)';
  ctx.lineWidth = 2;
  const randBird = seeded(41);
  for (let i = 0; i < 6; i += 1) {
    const bx = ((randBird() * 1200 + t * 14) % 1360) - 40;
    const by = 60 + randBird() * 90 + Math.sin(t * 2 + i) * 3;
    const flap = Math.sin(t * 7 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
    ctx.stroke();
  }
}

function ridge(ctx, horizon, height, color, seed) {
  const rand = seeded(seed);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  let x = 0;
  while (x < VIEW.width) {
    const step = 90 + rand() * 150;
    ctx.quadraticCurveTo(x + step / 2, horizon - height * (0.5 + rand()), x + step, horizon - height * rand() * 0.5);
    x += step;
  }
  ctx.lineTo(VIEW.width, horizon);
  ctx.closePath();
  ctx.fill();
}

export function paintWater(ctx, hour, t, spot) {
  const { width, height, horizon } = VIEW;
  ctx.fillStyle = gradient(ctx, 0, horizon, 0, height, [[0, hour.water[0]], [1, hour.water[1]]]);
  ctx.fillRect(0, horizon, width, height - horizon);
  // Sun glitter path.
  const sunX = 180 + hour.sun * 920;
  const rand = seeded(555);
  for (let i = 0; i < 130; i += 1) {
    const gy = horizon + 8 + rand() * (height - horizon - 30);
    const spread = 30 + (gy - horizon) * 0.55;
    const gx = sunX + (rand() - 0.5) * spread * 2 + Math.sin(t * 1.6 + i) * 6;
    const len = 8 + rand() * 30 * ((gy - horizon) / (height - horizon) + 0.3);
    ctx.strokeStyle = `rgba(255,224,150,${0.1 + rand() * 0.3})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx - len / 2, gy);
    ctx.lineTo(gx + len / 2, gy);
    ctx.stroke();
  }
  // Gentle wave strokes everywhere else.
  const randWave = seeded(909);
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 90; i += 1) {
    const wy = horizon + 14 + randWave() * (height - horizon - 40);
    const wx = randWave() * width + Math.sin(t * 0.9 + i * 2.1) * 9;
    const len = 16 + randWave() * 44;
    ctx.strokeStyle = `rgba(220,242,248,${0.05 + randWave() * 0.13})`;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + len / 2, wy - 3, wx + len, wy);
    ctx.stroke();
  }
  // Underwater silhouettes: weed beds and the occasional cruising shadow,
  // denser where the spot is shallow.
  const weedCount = spot.scenery === 'reeds' ? 46 : spot.scenery === 'pier' ? 22 : 10;
  const randWeed = seeded(31337);
  for (let i = 0; i < weedCount; i += 1) {
    const wx = 60 + randWeed() * (width - 120);
    const base = height - randWeed() * 70;
    const tall = 40 + randWeed() * 90;
    ctx.strokeStyle = `rgba(24,74,58,${0.35 + randWeed() * 0.3})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx, base);
    ctx.quadraticCurveTo(wx + Math.sin(t + i) * 8, base - tall / 2, wx + Math.sin(t * 1.3 + i) * 13, base - tall);
    ctx.stroke();
  }
  const randShadow = seeded(2024);
  for (let i = 0; i < 5; i += 1) {
    const sx = ((randShadow() * 1400 + t * (9 + i * 3)) % 1500) - 110;
    const sy = horizon + 90 + randShadow() * 210;
    ctx.fillStyle = 'rgba(10,34,48,0.28)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 34 + randShadow() * 26, 8 + randShadow() * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The near shore: grass bank and reeds, a board pier, or dark rocks,
// depending on where the fisher stands.
export function paintShore(ctx, spot, hour, t) {
  const { height, horizon } = VIEW;
  if (spot.scenery === 'pier') {
    // Posts first, then the deck the fisher stands on.
    ctx.fillStyle = '#4c3a28';
    for (const px of [40, 150, 262, 374]) {
      ctx.fillRect(px, horizon + 96, 15, height - horizon - 96);
      ctx.fillStyle = 'rgba(20,40,50,0.35)';
      ctx.fillRect(px, height - 66, 15, 66);
      ctx.fillStyle = '#4c3a28';
    }
    ctx.fillStyle = gradient(ctx, 0, horizon + 78, 0, horizon + 112, [[0, '#8a6a44'], [1, '#5f452c']]);
    ctx.fillRect(0, horizon + 78, 470, 26);
    ctx.strokeStyle = 'rgba(40,26,14,0.55)';
    ctx.lineWidth = 2;
    for (let x = 8; x < 470; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, horizon + 78);
      ctx.lineTo(x, horizon + 104);
      ctx.stroke();
    }
    // Lantern posts along the pier, lit as the light fades.
    for (const px of [86, 322]) paintLanternPost(ctx, px, horizon + 78, hour, t);
    // Crates and a bucket of bait.
    ctx.fillStyle = '#77572f';
    ctx.fillRect(24, horizon + 44, 52, 36);
    ctx.strokeStyle = '#4c3517';
    ctx.strokeRect(24, horizon + 44, 52, 36);
    ctx.beginPath();
    ctx.moveTo(24, horizon + 62);
    ctx.lineTo(76, horizon + 62);
    ctx.stroke();
    ctx.fillStyle = '#7d97a3';
    ctx.beginPath();
    ctx.moveTo(392, horizon + 56);
    ctx.lineTo(426, horizon + 56);
    ctx.lineTo(420, horizon + 80);
    ctx.lineTo(398, horizon + 80);
    ctx.closePath();
    ctx.fill();
  } else if (spot.scenery === 'reeds') {
    ctx.fillStyle = gradient(ctx, 0, horizon + 40, 0, height, [[0, '#5d7d45'], [1, '#33512e']]);
    ctx.beginPath();
    ctx.moveTo(0, horizon + 66);
    ctx.quadraticCurveTo(240, horizon + 30, 430, horizon + 92);
    ctx.quadraticCurveTo(300, height - 40, 0, height);
    ctx.closePath();
    ctx.fill();
    const rand = seeded(64);
    for (let i = 0; i < 70; i += 1) {
      const rx = rand() * 470;
      const ry = horizon + 78 + rand() * 250;
      const tall = 44 + rand() * 80;
      ctx.strokeStyle = `rgba(${70 + rand() * 40},${120 + rand() * 40},60,0.9)`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.quadraticCurveTo(rx + Math.sin(t * 1.2 + i) * 6, ry - tall / 2, rx + Math.sin(t + i) * 11, ry - tall);
      ctx.stroke();
      if (rand() > 0.72) {
        ctx.fillStyle = '#6e4a26';
        ctx.beginPath();
        ctx.ellipse(rx + Math.sin(t + i) * 11, ry - tall - 6, 4, 11, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    paintLanternPost(ctx, 120, horizon + 96, hour, t);
  } else {
    // Deep channel: dark rocks and a warning buoy.
    ctx.fillStyle = gradient(ctx, 0, horizon + 60, 0, height, [[0, '#5a6068'], [1, '#2e343c']]);
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, horizon + 120);
    ctx.lineTo(120, horizon + 76);
    ctx.lineTo(250, horizon + 108);
    ctx.lineTo(360, horizon + 84);
    ctx.lineTo(440, horizon + 150);
    ctx.lineTo(380, height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (const [rx, ry, rw] of [[90, horizon + 104, 90], [250, horizon + 118, 110], [150, horizon + 180, 130]]) {
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw / 2, 12, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    paintLanternPost(ctx, 150, horizon + 104, hour, t);
    const buoyY = horizon + 128 + Math.sin(t * 1.8) * 5;
    ctx.fillStyle = '#c94f38';
    ctx.beginPath();
    ctx.moveTo(1010, buoyY - 26);
    ctx.lineTo(1034, buoyY + 10);
    ctx.lineTo(986, buoyY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4ecd8';
    ctx.fillRect(994, buoyY - 6, 32, 8);
  }
}

function paintLanternPost(ctx, x, groundY, hour, t) {
  ctx.strokeStyle = '#3d2c1c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, groundY);
  ctx.lineTo(x, groundY - 104);
  ctx.lineTo(x + 26, groundY - 104);
  ctx.stroke();
  const lx = x + 26;
  const ly = groundY - 88 + Math.sin(t * 1.4 + x) * 2;
  if (hour.glow > 0.08) {
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 74);
    glow.addColorStop(0, `rgba(255,206,110,${0.65 * hour.glow})`);
    glow.addColorStop(1, 'rgba(255,206,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 80, ly - 80, 160, 160);
  }
  ctx.fillStyle = '#2e2620';
  roundRect(ctx, lx - 11, ly - 15, 22, 30, 4);
  ctx.fill();
  ctx.fillStyle = hour.glow > 0.08 ? '#ffd76a' : '#cbb98a';
  roundRect(ctx, lx - 7, ly - 11, 14, 22, 3);
  ctx.fill();
}

// The fisher: a small figure in a yellow raincoat whose rod bends with the
// tension on the line. Returns the rod tip so the line can be drawn from it.
export function paintFisher(ctx, x, groundY, rodAngle, bend, t) {
  const hipY = groundY - 62;
  const shoulderY = groundY - 104;
  // Legs and boots.
  ctx.strokeStyle = '#37424e';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x - 13, groundY - 4);
  ctx.moveTo(x, hipY);
  ctx.lineTo(x + 17, groundY - 4);
  ctx.stroke();
  ctx.fillStyle = '#24303a';
  ctx.fillRect(x - 24, groundY - 9, 22, 9);
  ctx.fillRect(x + 8, groundY - 9, 24, 9);
  // Raincoat body, leaning into the fight as the rod bends.
  const lean = bend * 9;
  ctx.fillStyle = '#e8a93c';
  ctx.beginPath();
  ctx.moveTo(x - 19, hipY + 8);
  ctx.quadraticCurveTo(x - 22 + lean, shoulderY, x - 6 + lean, shoulderY - 8);
  ctx.lineTo(x + 16 + lean, shoulderY - 6);
  ctx.quadraticCurveTo(x + 24, hipY - 6, x + 19, hipY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(160,96,20,0.55)';
  ctx.fillRect(x - 19, hipY - 2, 38, 6);
  // Head, hat and scarf.
  const headX = x + 6 + lean;
  const headY = shoulderY - 26;
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(headX, headY, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 8, 23, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX, headY - 9, 13, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#3f7d8c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(headX - 4, headY + 13);
  ctx.quadraticCurveTo(headX - 20, headY + 22 + Math.sin(t * 3) * 3, headX - 30, headY + 34 + Math.sin(t * 3.4) * 4);
  ctx.stroke();
  // Arms to the rod grip.
  const gripX = x + 34 + lean;
  const gripY = shoulderY + 16;
  ctx.strokeStyle = '#d99a30';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x + 12 + lean, shoulderY + 2);
  ctx.quadraticCurveTo(x + 30 + lean, shoulderY + 14, gripX, gripY);
  ctx.moveTo(x + 8 + lean, shoulderY + 12);
  ctx.quadraticCurveTo(x + 22 + lean, shoulderY + 30, gripX - 12, gripY + 12);
  ctx.stroke();
  // The rod: a quadratic curve whose tip drops as tension rises.
  const rodLength = 215;
  const tipX = gripX + Math.cos(rodAngle) * rodLength;
  const tipY = gripY + Math.sin(rodAngle) * rodLength + bend * 66;
  const ctrlX = gripX + Math.cos(rodAngle) * rodLength * 0.55;
  const ctrlY = gripY + Math.sin(rodAngle) * rodLength * 0.55 + bend * 14;
  ctx.strokeStyle = '#5a4028';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 10);
  ctx.lineTo(gripX, gripY);
  ctx.stroke();
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(gripX, gripY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#8c97a3';
  ctx.beginPath();
  ctx.arc(gripX - 4, gripY + 12, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4c5866';
  ctx.beginPath();
  ctx.arc(gripX - 4, gripY + 12, 3.4, 0, Math.PI * 2);
  ctx.fill();
  return { tipX, tipY, gripX, gripY };
}

// A fish, drawn from its species colours and pattern. `size` is body length
// in pixels; `flip` faces it left; `wriggle` bends the tail for the fight.
export function paintFish(ctx, fish, x, y, size, { flip = false, wriggle = 0, alpha = 1, angle = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip ? -1 : 1, 1);
  ctx.globalAlpha = alpha;
  const L = size;
  const H = size * (fish.pattern === 'ribbon' ? 0.16 : fish.pattern === 'plates' ? 0.3 : 0.38);
  const tailSwing = Math.sin(wriggle) * L * 0.09;
  // Tail fin.
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.66, -H * 0.85 + tailSwing, -L * 0.62, tailSwing * 0.4);
  ctx.quadraticCurveTo(-L * 0.66, H * 0.85 + tailSwing, -L * 0.42, 0);
  ctx.closePath();
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.95, L * 0.2, -H * 0.4);
  ctx.quadraticCurveTo(0, -H * 0.28, -L * 0.18, -H * 0.42);
  ctx.closePath();
  ctx.fill();
  // Body.
  const bodyGrad = gradient(ctx, 0, -H / 2, 0, H / 2, [[0, fish.body], [0.55, fish.body], [1, fish.belly]]);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.1, -H * 0.58, L * 0.28, -H * 0.34);
  ctx.quadraticCurveTo(L * 0.52, -H * 0.08, L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.52, H * 0.1, L * 0.28, H * 0.36);
  ctx.quadraticCurveTo(-L * 0.1, H * 0.58, -L * 0.46, 0);
  ctx.closePath();
  ctx.fill();
  // Patterns, clipped to the body.
  ctx.save();
  ctx.clip();
  if (fish.pattern === 'bars') {
    ctx.fillStyle = 'rgba(38,58,34,0.55)';
    for (let i = 0; i < 5; i += 1) ctx.fillRect(-L * 0.34 + i * L * 0.17, -H / 2, L * 0.07, H);
  } else if (fish.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(160,70,20,0.6)';
    ctx.fillRect(-L * 0.46, -H * 0.09, L, H * 0.18);
  } else if (fish.pattern === 'spots' || fish.pattern === 'speckle') {
    const rand = seeded(fish.id.length * 131 + 7);
    ctx.fillStyle = fish.pattern === 'spots' ? 'rgba(232,240,200,0.75)' : 'rgba(240,120,80,0.8)';
    for (let i = 0; i < 26; i += 1) {
      ctx.beginPath();
      ctx.arc(-L * 0.42 + rand() * L * 0.82, -H * 0.42 + rand() * H * 0.8, 1.6 + rand() * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fish.pattern === 'scales' || fish.pattern === 'plates') {
    ctx.strokeStyle = 'rgba(30,40,50,0.28)';
    ctx.lineWidth = 1.4;
    const rows = fish.pattern === 'plates' ? 3 : 5;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        ctx.beginPath();
        ctx.arc(-L * 0.36 + c * L * 0.13 + (r % 2) * 5, -H * 0.34 + r * H * 0.18, L * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (fish.pattern === 'patch') {
    ctx.fillStyle = '#d94f30';
    const rand = seeded(88);
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(-L * 0.3 + rand() * L * 0.6, -H * 0.25 + rand() * H * 0.45, L * 0.11, H * 0.24, rand(), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fish.pattern === 'glow') {
    const rand = seeded(4242);
    for (let i = 0; i < 14; i += 1) {
      const gx = -L * 0.4 + rand() * L * 0.8;
      const gy = -H * 0.3 + rand() * H * 0.6;
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, 12);
      glow.addColorStop(0, 'rgba(255,215,106,0.95)');
      glow.addColorStop(1, 'rgba(255,215,106,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(gx - 12, gy - 12, 24, 24);
    }
    // The lantern lure on its stalk.
    ctx.strokeStyle = fish.fin;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(L * 0.34, -H * 0.3);
    ctx.quadraticCurveTo(L * 0.5, -H * 0.85, L * 0.66, -H * 0.72);
    ctx.stroke();
    const lamp = ctx.createRadialGradient(L * 0.68, -H * 0.7, 0, L * 0.68, -H * 0.7, 26);
    lamp.addColorStop(0, 'rgba(255,230,150,1)');
    lamp.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(L * 0.68 - 28, -H * 0.7 - 28, 56, 56);
  } else if (fish.pattern === 'ribbon') {
    ctx.strokeStyle = 'rgba(220,245,225,0.65)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 24; i += 1) {
      const px = -L * 0.46 + (i / 24) * L * 0.94;
      const py = Math.sin(i * 0.9) * H * 0.22;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
  // Pectoral fin, gill curve, eye and mouth.
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.ellipse(L * 0.12, H * 0.24, L * 0.11, H * 0.16, 0.7 + Math.sin(wriggle * 1.3) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(25,35,45,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(L * 0.24, 0, H * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.37, -H * 0.13, Math.max(3, L * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c2733';
  ctx.beginPath();
  ctx.arc(L * 0.385, -H * 0.13, Math.max(1.8, L * 0.02), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(25,35,45,0.55)';
  ctx.beginPath();
  ctx.arc(L * 0.5, H * 0.05, L * 0.045, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

export function paintBobber(ctx, x, y, t, dipped = 0) {
  const bobY = y + Math.sin(t * 2.6) * 2.4 + dipped * 12;
  ctx.strokeStyle = 'rgba(230,246,250,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i += 1) {
    const r = 10 + ((t * 16 + i * 15) % 42);
    ctx.globalAlpha = Math.max(0, 0.55 - r / 80);
    ctx.beginPath();
    ctx.ellipse(x, bobY + 4, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#e8e2d2';
  ctx.beginPath();
  ctx.arc(x, bobY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94f30';
  ctx.beginPath();
  ctx.arc(x, bobY, 8, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#8a2c1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, bobY - 8);
  ctx.lineTo(x, bobY - 19);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(x, bobY - 21, 3.4, 0, Math.PI * 2);
  ctx.fill();
  return bobY - 21;
}

export function paintSplash(ctx, x, y, strength, t) {
  const rand = seeded(Math.floor(x + y));
  ctx.fillStyle = 'rgba(235,248,252,0.9)';
  for (let i = 0; i < Math.floor(16 * strength); i += 1) {
    const angle = -Math.PI * (0.15 + rand() * 0.7);
    const dist = (14 + rand() * 46) * strength * (0.7 + 0.3 * Math.sin(t * 9 + i));
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist * 0.75, 1.6 + rand() * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(235,248,252,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 30 * strength + 12, 8 * strength + 3, 0, 0, Math.PI * 2);
  ctx.stroke();
}
