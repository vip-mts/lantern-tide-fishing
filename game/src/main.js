// Lantern Tide — a fisher's day. Cast into three waters across four hours
// of light, read the bobber, play the tension, log the catch, and spend the
// day's takings on gear that changes tomorrow's fishing.

import { SPECIES, RARITY_STYLE, rollSpecies, rollWeight, fishValue } from './species.js';
import { SPOTS, HOURS, GEAR, GOALS, DAY_CASTS, hourForCast } from './world.js';
import { VIEW, paintSky, paintWater, paintShore, paintFisher, paintFish, paintBobber, paintSplash, panel, roundRect, text } from './art.js';
import { ensureAudio, toggleMute, sounds } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(location.search);
let seedState = (Number(params.get('seed')) || 20261213) >>> 0;
function random() {
  seedState = (seedState * 1664525 + 1013904223) >>> 0;
  return seedState / 4294967296;
}

const game = {
  mode: 'title', // title | idle | charging | flying | waiting | reeling | caught | dayEnd
  overlay: null, // null | log | shop
  spotIndex: 1,
  castIndex: 0,
  coins: 40,
  earned: 0,
  catches: [],
  goalsDone: new Set(),
  gear: { rod: 0, line: 0, lure: 0 },
  charge: 0,
  chargeDir: 1,
  bobber: null,
  bite: null,
  fight: null,
  lastCatch: null,
  message: '',
  messageAt: 0,
  toast: '',
  toastAt: 0,
  time: 0,
  muted: false,
  bestKg: 0,
};

function spot() { return SPOTS[game.spotIndex]; }
function hour() { return HOURS[hourForCast(game.castIndex)]; }
function gearItem(kind) { return GEAR[kind][game.gear[kind]]; }

function say(message) {
  game.message = message;
  game.messageAt = game.time;
  statusLine.textContent = message;
}
function toast(message) {
  game.toast = message;
  game.toastAt = game.time;
}

function newDay() {
  game.castIndex = 0;
  game.earned = 0;
  game.catches = [];
  game.goalsDone = new Set();
  game.lastCatch = null;
  game.bobber = null;
  game.fight = null;
  game.overlay = null;
  game.mode = 'idle';
  say('Dawn on the lake. Choose your water, then hold SPACE to cast.');
}

function checkGoals() {
  for (const goal of GOALS) {
    if (!game.goalsDone.has(goal.id) && goal.test(game)) {
      game.goalsDone.add(goal.id);
      game.coins += 15;
      toast(`Goal met: ${goal.text}  (+15 coins)`);
      sounds.goal();
    }
  }
}

// ---- Casting -------------------------------------------------------------
// Hold to charge: the power meter sweeps, and where you release decides how
// far the bait lands and how deep it settles inside the spot's depth range.
function startCharge() {
  if (game.mode !== 'idle' || game.overlay) return;
  ensureAudio();
  game.mode = 'charging';
  game.charge = 0;
  game.chargeDir = 1;
}
function releaseCast() {
  if (game.mode !== 'charging') return;
  const power = game.charge;
  const reach = power * gearItem('rod').castPower;
  const [shallow, deep] = spot().depthRange;
  const depth = Math.min(1, shallow + (deep - shallow) * Math.min(1, reach));
  const landX = 560 + Math.min(1.15, reach) * 560;
  const landY = VIEW.horizon + 96 + depth * 250;
  game.bobber = {
    x: 470, y: VIEW.horizon + 30, landX, landY, depth,
    flight: 0, fromX: 470, fromY: VIEW.horizon + 18,
  };
  game.mode = 'flying';
  sounds.cast();
}

// ---- Waiting for the bite -------------------------------------------------
// Nibbles telegraph interest; the real bite dips the bobber hard and opens a
// short window. Strike too early on a nibble and you scare the fish off.
function beginWait() {
  const lure = gearItem('lure');
  const fish = rollSpecies(spot().id, hourForCast(game.castIndex), game.bobber.depth, lure, random);
  const wait = (2.6 + random() * 4.6) / spot().biteSpeed;
  game.bite = { fish, at: game.time + wait, nibbles: 0, nextNibble: game.time + wait * (0.35 + random() * 0.3), window: 0 };
  game.mode = 'waiting';
  say(`Bait settled ${depthWord(game.bobber.depth)}. Watch the bobber…`);
}
function depthWord(depth) {
  if (depth < 0.3) return 'in the warm shallows';
  if (depth < 0.55) return 'at mid-water';
  if (depth < 0.8) return 'down in the cold';
  return 'on the deep floor';
}
function strike() {
  if (game.mode !== 'waiting') return;
  if (game.bite.window > 0) {
    startFight(game.bite.fish);
  } else {
    sounds.splash();
    say('Too soon — the fish spooks and is gone. Cast again.');
    endCast(false);
  }
}

// ---- The fight ------------------------------------------------------------
// Hold to reel: the fish comes closer but tension climbs, fastest when the
// fish surges (its shadow lunges and the line sings). Release to let it run
// and cool the line. Land it before the tension breaks or it shakes free.
function startFight(fish) {
  const kg = rollWeight(fish, random);
  game.fight = {
    fish, kg,
    distance: 1, tension: 0.25, stamina: 1,
    surgeAt: game.time + 1 + random() * 1.6, surging: 0,
    x: game.bobber.landX, y: game.bobber.landY,
    reelHeld: false, tickAt: 0,
  };
  game.mode = 'reeling';
  sounds.bite();
  say('Fish on! Hold SPACE to reel — ease off when it surges.');
}
function updateFight(dt) {
  const fight = game.fight;
  const line = gearItem('line');
  if (game.time >= fight.surgeAt && fight.surging <= 0) {
    fight.surging = 0.7 + random() * 0.7;
    fight.surgeAt = game.time + 1.4 + random() * 2.2;
    sounds.splash();
  }
  if (fight.surging > 0) fight.surging -= dt;
  const surgePower = fight.surging > 0 ? fight.fish.fight : 0;
  if (fight.reelHeld) {
    fight.distance -= dt * (0.21 - fight.fish.fight * 0.06) * (fight.surging > 0 ? 0.25 : 1);
    fight.tension += dt * (0.15 + surgePower * 0.8) / line.tensionRoom;
    fight.stamina -= dt * 0.09;
    if (game.time > fight.tickAt) { sounds.reelTick(); fight.tickAt = game.time + 0.09; }
  } else {
    fight.tension -= dt * 0.55;
    fight.distance += dt * (0.012 + surgePower * 0.05);
    fight.stamina -= dt * 0.02;
  }
  fight.tension = Math.max(0.04, fight.tension);
  fight.distance = Math.min(1.08, fight.distance);
  // The fish is drawn toward the shore as distance falls.
  const shoreX = 500;
  fight.x += ((shoreX + fight.distance * (game.bobber.landX - shoreX)) - fight.x) * Math.min(1, dt * 3);
  fight.y = game.bobber.landY - (1 - fight.distance) * 60 + Math.sin(game.time * 6) * 4;
  if (fight.tension >= 1) {
    sounds.snapped();
    say(`The line snaps! The ${fight.fish.name} keeps your ${gearItem('lure').name}.`);
    endCast(false);
  } else if (fight.distance <= 0.02) {
    landFish();
  } else if (fight.stamina <= 0 && fight.distance > 0.75) {
    say(`The ${fight.fish.name} shakes the hook and is gone.`);
    sounds.splash();
    endCast(false);
  }
}
function landFish() {
  const { fish, kg } = game.fight;
  const value = fishValue(fish, kg);
  const record = { fish, kg, value, spot: spot().name, hour: hour().name };
  game.catches.push(record);
  game.coins += value;
  game.earned += value;
  game.bestKg = Math.max(game.bestKg, kg);
  game.lastCatch = record;
  game.mode = 'caught';
  sounds.landed(fish.rarity);
  say(`Landed a ${fish.name}, ${kg.toFixed(2)} kg — worth ${value} coins.`);
  checkGoals();
}
function endCast(caught) {
  game.bobber = null;
  game.bite = null;
  game.fight = null;
  game.castIndex += 1;
  if (game.castIndex >= DAY_CASTS) {
    game.mode = 'dayEnd';
    say('The light goes. The day is done — see what it was worth.');
  } else if (!caught) {
    game.mode = 'idle';
  }
}

// ---- Shop -----------------------------------------------------------------
function buyGear(kind) {
  const next = GEAR[kind][game.gear[kind] + 1];
  if (!next) { toast('Already the finest tackle in the shop.'); return; }
  if (game.coins < next.price) { toast(`Need ${next.price} coins for the ${next.name}.`); return; }
  game.coins -= next.price;
  game.gear[kind] += 1;
  sounds.buy();
  toast(`${next.name} tied on. ${next.note}`);
}

// ---- Input ----------------------------------------------------------------
const held = { action: false };
function pressAction() {
  ensureAudio();
  if (game.mode === 'title') { newDay(); return; }
  if (game.overlay) return;
  if (game.mode === 'idle') startCharge();
  else if (game.mode === 'waiting') strike();
  else if (game.mode === 'reeling') game.fight.reelHeld = true;
  else if (game.mode === 'caught') endCast(true), game.mode = game.castIndex >= DAY_CASTS ? 'dayEnd' : 'idle';
  else if (game.mode === 'dayEnd') newDay();
}
function releaseAction() {
  if (game.mode === 'charging') releaseCast();
  if (game.mode === 'reeling' && game.fight) game.fight.reelHeld = false;
}
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') { event.preventDefault(); held.action = true; pressAction(); }
  else if (key === '1' || key === '2' || key === '3') chooseSpot(Number(key) - 1);
  else if (key === 'l') game.overlay = game.overlay === 'log' ? null : 'log';
  else if (key === 'b') game.overlay = game.overlay === 'shop' ? null : 'shop';
  else if (key === 'm') { ensureAudio(); game.muted = toggleMute(); toast(game.muted ? 'Sound off' : 'Sound on'); }
  else if (key === 'r' && game.mode !== 'title') newDay();
  else if (key === 'escape') game.overlay = null;
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') { held.action = false; releaseAction(); }
});
canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
  const y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
  if (handleClick(x, y)) return;
  held.action = true;
  pressAction();
});
window.addEventListener('pointerup', () => { if (held.action) { held.action = false; releaseAction(); } });

function chooseSpot(index) {
  if (!['idle', 'title'].includes(game.mode)) return;
  game.spotIndex = index;
  say(`${SPOTS[index].name} — ${SPOTS[index].note}`);
}

const clickZones = [];
function zone(x, y, w, h, action) { clickZones.push({ x, y, w, h, action }); }
function handleClick(x, y) {
  for (let i = clickZones.length - 1; i >= 0; i -= 1) {
    const z = clickZones[i];
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) { z.action(); return true; }
  }
  return false;
}

// ---- Update ---------------------------------------------------------------
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  game.time += dt;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
function update(dt) {
  if (game.mode === 'charging') {
    game.charge += game.chargeDir * dt * 0.85;
    if (game.charge >= 1) { game.charge = 1; game.chargeDir = -1; }
    if (game.charge <= 0) { game.charge = 0; game.chargeDir = 1; }
  } else if (game.mode === 'flying' && game.bobber) {
    const b = game.bobber;
    b.flight += dt * 1.5;
    const t = Math.min(1, b.flight);
    b.x = b.fromX + (b.landX - b.fromX) * t;
    b.y = b.fromY + (b.landY - b.fromY) * t - Math.sin(t * Math.PI) * 190;
    if (t >= 1) { sounds.plop(); beginWait(); }
  } else if (game.mode === 'waiting' && game.bite) {
    const bite = game.bite;
    if (bite.window > 0) {
      bite.window -= dt;
      if (bite.window <= 0) {
        say('It felt the hook and spat it out. Cast again.');
        sounds.splash();
        endCast(false);
      }
    } else if (game.time >= bite.at) {
      bite.window = 0.85;
      sounds.bite();
      say('BITE! Strike now — SPACE or click!');
    } else if (game.time >= bite.nextNibble && bite.nibbles < 3) {
      bite.nibbles += 1;
      bite.nextNibble = game.time + 0.7 + random() * 0.9;
      sounds.nibble();
    }
  } else if (game.mode === 'reeling' && game.fight) {
    updateFight(dt);
  }
}

// ---- Drawing --------------------------------------------------------------
function draw() {
  clickZones.length = 0;
  const t = game.time;
  const currentHour = hour();
  paintSky(ctx, currentHour, t);
  paintWater(ctx, currentHour, t, spot());
  paintShore(ctx, spot(), currentHour, t);

  const fisherX = spot().scenery === 'pier' ? 300 : 268;
  const groundY = spot().scenery === 'pier' ? VIEW.horizon + 80 : spot().scenery === 'reeds' ? VIEW.horizon + 128 : VIEW.horizon + 112;
  let rodAngle = -0.72 + Math.sin(t * 0.8) * 0.02;
  let bend = 0.06;
  if (game.mode === 'charging') { rodAngle = -0.72 - game.charge * 0.55; bend = game.charge * 0.35; }
  if (game.mode === 'flying') rodAngle = -0.25;
  if (game.mode === 'reeling' && game.fight) { rodAngle = -0.95; bend = 0.25 + game.fight.tension * 0.75; }
  if (game.mode === 'caught') { rodAngle = -1.05; bend = 0.3; }
  const rod = paintFisher(ctx, fisherX, groundY, rodAngle, bend, t);

  drawLineAndFish(rod, t);
  drawHud();
  if (game.mode === 'title') drawTitle();
  if (game.mode === 'charging') drawPowerMeter();
  if (game.mode === 'reeling' && game.fight) drawFightHud();
  if (game.mode === 'caught' && game.lastCatch) drawCatchCard(game.lastCatch);
  if (game.mode === 'dayEnd') drawDayEnd();
  if (game.overlay === 'log') drawLogBook();
  if (game.overlay === 'shop') drawShop();
  if (game.toast && t - game.toastAt < 3.4) {
    panel(ctx, VIEW.width / 2 - 300, 74, 600, 42, { fill: 'rgba(58,42,16,0.92)', edge: '#ffd76a' });
    text(ctx, game.toast, VIEW.width / 2, 96, { size: 17, align: 'center', color: '#ffe9b8' });
  }
}

function drawLineAndFish(rod, t) {
  const b = game.bobber;
  ctx.strokeStyle = 'rgba(245,248,240,0.85)';
  ctx.lineWidth = 1.6;
  if (game.mode === 'flying' && b) {
    ctx.beginPath();
    ctx.moveTo(rod.tipX, rod.tipY);
    ctx.quadraticCurveTo((rod.tipX + b.x) / 2, Math.min(rod.tipY, b.y) - 40, b.x, b.y);
    ctx.stroke();
    paintBobber(ctx, b.x, b.y, t, 0);
  } else if (game.mode === 'waiting' && b) {
    const dipped = game.bite.window > 0 ? 1 : (game.bite.nibbles > 0 && Math.sin(t * 7) > 0.55 ? 0.35 : 0);
    const topY = paintBobber(ctx, b.x, b.y, t, dipped);
    ctx.beginPath();
    ctx.moveTo(rod.tipX, rod.tipY);
    ctx.quadraticCurveTo((rod.tipX + b.x) / 2, Math.max(rod.tipY, topY) + 46, b.x, topY);
    ctx.stroke();
    // The interested fish: a shadow circling under the bobber, closer as
    // the bite nears, so patience itself is something you can read.
    const interest = Math.max(0, Math.min(1, 1 - (game.bite.at - t) / 5));
    const angle = t * (0.7 + interest) ;
    const radius = 120 - interest * 82;
    const fx = b.x + Math.cos(angle) * radius;
    const fy = b.y + 34 + Math.sin(angle) * 20 + game.bite.fish.depth * 40;
    paintFish(ctx, game.bite.fish, fx, fy, 74 + game.bite.fish.fight * 40, {
      flip: Math.sin(angle) > 0, wriggle: t * 6, alpha: 0.34 + interest * 0.3,
    });
    if (game.bite.window > 0) {
      text(ctx, 'BITE!', b.x, b.y - 58, { size: 34, align: 'center', color: '#ffd76a', weight: 800 });
      paintSplash(ctx, b.x, b.y, 0.8, t);
    }
  } else if (game.mode === 'reeling' && game.fight) {
    const fight = game.fight;
    const fishY = fight.y;
    ctx.beginPath();
    ctx.moveTo(rod.tipX, rod.tipY);
    const sag = 30 - fight.tension * 26;
    ctx.quadraticCurveTo((rod.tipX + fight.x) / 2, Math.max(rod.tipY, fishY) + sag, fight.x + 26, fishY - 8);
    ctx.strokeStyle = fight.tension > 0.78 ? 'rgba(255,120,90,0.95)' : 'rgba(245,248,240,0.9)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    const size = 124 + fight.kg * 16;
    paintFish(ctx, fight.fish, fight.x, fishY, Math.min(268, size), {
      flip: fight.surging > 0, wriggle: t * 13, alpha: 0.96,
      angle: Math.sin(t * 5) * 0.16 - 0.1,
    });
    paintSplash(ctx, fight.x, fishY + 8, fight.surging > 0 ? 1.25 : 0.55, t);
    if (fight.surging > 0) {
      text(ctx, 'IT SURGES — EASE OFF!', fight.x, fishY - 74, { size: 21, align: 'center', color: '#ffb08a', weight: 800 });
    }
  } else if (game.mode === 'caught' && game.lastCatch) {
    const c = game.lastCatch;
    const fishX = rod.tipX + 66;
    const fishY = rod.tipY + 128 + Math.sin(t * 2.2) * 5;
    ctx.beginPath();
    ctx.moveTo(rod.tipX, rod.tipY);
    ctx.lineTo(fishX, fishY - 26);
    ctx.stroke();
    paintFish(ctx, c.fish, fishX, fishY, Math.min(240, 104 + c.kg * 15), { wriggle: t * 9, angle: 0.5 });
    paintSplash(ctx, fishX, fishY + 44, 0.4, t);
  } else {
    // Idle: line hangs from the tip, lure swinging.
    const lureX = rod.tipX + Math.sin(t * 1.6) * 9;
    const lureY = rod.tipY + 66;
    ctx.beginPath();
    ctx.moveTo(rod.tipX, rod.tipY);
    ctx.quadraticCurveTo(rod.tipX + 4, rod.tipY + 36, lureX, lureY);
    ctx.stroke();
    ctx.fillStyle = '#d94f30';
    ctx.beginPath();
    ctx.arc(lureX, lureY + 5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath();
    ctx.arc(lureX, lureY + 1, 6, Math.PI, 0);
    ctx.fill();
  }
}

function drawHud() {
  // Top bar: the day at a glance.
  panel(ctx, 16, 14, 664, 52, { r: 12 });
  text(ctx, '🏮 Lantern Tide', 34, 41, { size: 22, weight: 800, color: '#ffd76a' });
  text(ctx, `${hour().name} · cast ${Math.min(game.castIndex + 1, DAY_CASTS)} of ${DAY_CASTS}`, 232, 41, { size: 16, color: '#cfe3ea' });
  text(ctx, `🪙 ${game.coins}`, 470, 41, { size: 18, weight: 800, color: '#ffe9b8' });
  text(ctx, `🐟 ${game.catches.length} caught`, 556, 41, { size: 16, color: '#cfe3ea' });
  // Day progress: four hour segments filling as casts pass.
  for (let i = 0; i < 4; i += 1) {
    const x = 34 + i * 158;
    roundRect(ctx, x, 58, 146, 5, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    const share = Math.max(0, Math.min(1, (game.castIndex / DAY_CASTS) * 4 - i));
    if (share > 0) {
      roundRect(ctx, x, 58, 146 * share, 5, 3);
      ctx.fillStyle = '#f2a65a';
      ctx.fill();
    }
  }
  // Spot tabs.
  SPOTS.forEach((s, i) => {
    const x = 700 + i * 188;
    const active = i === game.spotIndex;
    panel(ctx, x, 14, 178, 52, { fill: active ? 'rgba(94,58,20,0.92)' : 'rgba(16,32,44,0.78)', edge: active ? '#ffd76a' : 'rgba(255,214,140,0.25)', r: 12 });
    text(ctx, `${s.key} · ${s.name}`, x + 89, 34, { size: 15.5, align: 'center', weight: 800, color: active ? '#ffe9b8' : '#cfe3ea' });
    text(ctx, s.id === 'shallows' ? 'quick bites · small fish' : s.id === 'pier' ? 'trout & bream water' : 'slow bites · heavy fish', x + 89, 54, { size: 12, align: 'center', color: '#9db8c4', font: 'Verdana, sans-serif', weight: 400 });
    zone(x, 14, 178, 52, () => chooseSpot(i));
  });
  // Bottom bar: message and controls.
  panel(ctx, 16, VIEW.height - 58, VIEW.width - 32, 44, { r: 12 });
  text(ctx, game.message || 'Hold SPACE to cast · 1/2/3 choose water · L log · B tackle shop', 34, VIEW.height - 36, { size: 16.5, color: '#f4ecd8' });
  text(ctx, 'L log · B shop · M sound', VIEW.width - 34, VIEW.height - 36, { size: 14, align: 'right', color: '#9db8c4', font: 'Verdana, sans-serif', weight: 400 });
  zone(VIEW.width - 260, VIEW.height - 58, 120, 44, () => { game.overlay = game.overlay === 'log' ? null : 'log'; });
  zone(VIEW.width - 140, VIEW.height - 58, 124, 44, () => { game.overlay = game.overlay === 'shop' ? null : 'shop'; });
}

function drawPowerMeter() {
  const x = 880;
  const y = 250;
  panel(ctx, x - 18, y - 46, 252, 118, { r: 14 });
  text(ctx, 'CAST POWER', x + 108, y - 24, { size: 15, align: 'center', weight: 800, color: '#ffd76a', font: 'Verdana, sans-serif' });
  roundRect(ctx, x, y, 216, 26, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + 216, 0);
  grad.addColorStop(0, '#6fc3df');
  grad.addColorStop(0.55, '#a8d86a');
  grad.addColorStop(0.85, '#f2a65a');
  grad.addColorStop(1, '#d94f30');
  roundRect(ctx, x, y, 216 * game.charge, 26, 8);
  ctx.fillStyle = grad;
  ctx.fill();
  const [shallow, deep] = spot().depthRange;
  const depth = shallow + (deep - shallow) * Math.min(1, game.charge * gearItem('rod').castPower);
  text(ctx, `lands ${depthWord(depth)}`, x + 108, y + 48, { size: 15, align: 'center', color: '#cfe3ea' });
}

function drawFightHud() {
  const fight = game.fight;
  const x = 820;
  const y = 168;
  panel(ctx, x - 18, y - 48, 412, 196, { r: 14 });
  text(ctx, `${fight.fish.name} on the line!`, x + 188, y - 24, { size: 20, align: 'center', weight: 800, color: '#ffe9b8' });
  text(ctx, 'LINE TENSION', x, y + 8, { size: 12.5, weight: 800, color: '#9db8c4', font: 'Verdana, sans-serif' });
  roundRect(ctx, x, y + 20, 376, 22, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  roundRect(ctx, x, y + 20, 376 * Math.min(1, fight.tension), 22, 7);
  ctx.fillStyle = fight.tension > 0.78 ? '#e0483a' : fight.tension > 0.55 ? '#f2a65a' : '#a8d86a';
  ctx.fill();
  text(ctx, fight.tension > 0.78 ? 'ABOUT TO SNAP!' : 'hold to reel · release to ease', x + 188, y + 58, { size: 14, align: 'center', color: fight.tension > 0.78 ? '#ffb08a' : '#cfe3ea' });
  text(ctx, 'DISTANCE TO SHORE', x, y + 88, { size: 12.5, weight: 800, color: '#9db8c4', font: 'Verdana, sans-serif' });
  roundRect(ctx, x, y + 100, 376, 16, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  roundRect(ctx, x, y + 100, 376 * (1 - Math.min(1, fight.distance)), 16, 6);
  ctx.fillStyle = '#6fc3df';
  ctx.fill();
}

function drawCatchCard(catchRecord) {
  const { fish, kg, value } = catchRecord;
  const rarity = RARITY_STYLE[fish.rarity];
  const x = 756;
  const y = 150;
  panel(ctx, x, y, 468, 330, { fill: 'rgba(18,36,48,0.94)', edge: rarity.color, r: 18 });
  text(ctx, 'CAUGHT!', x + 234, y + 36, { size: 17, align: 'center', weight: 800, color: rarity.color, font: 'Verdana, sans-serif' });
  paintFish(ctx, fish, x + 234, y + 112, 270, { wriggle: game.time * 7 });
  text(ctx, fish.name, x + 234, y + 186, { size: 30, align: 'center', weight: 800, color: '#fff6e0' });
  text(ctx, fish.latin, x + 234, y + 214, { size: 15, align: 'center', color: '#9db8c4' });
  text(ctx, `${rarity.label} · ${kg.toFixed(2)} kg · ${value} coins`, x + 234, y + 246, { size: 18, align: 'center', weight: 800, color: '#ffe9b8' });
  text(ctx, fish.blurb, x + 234, y + 278, { size: 14.5, align: 'center', color: '#cfe3ea' });
  text(ctx, `Catch #${game.catches.length} today · SPACE to cast again`, x + 234, y + 308, { size: 13.5, align: 'center', color: '#9db8c4', font: 'Verdana, sans-serif', weight: 400 });
}

function drawTitle() {
  panel(ctx, 640, 128, 560, 430, { fill: 'rgba(14,30,42,0.9)', edge: 'rgba(255,214,140,0.55)', r: 20 });
  text(ctx, '🏮 Lantern Tide', 920, 184, { size: 46, align: 'center', weight: 800, color: '#ffd76a' });
  text(ctx, 'A FISHER’S DAY', 920, 222, { size: 15, align: 'center', weight: 800, color: '#9db8c4', font: 'Verdana, sans-serif' });
  const lines = [
    'Fourteen casts from dawn to dusk, three waters,',
    'twelve species — and one fish that carries its own light.',
    '',
    'Hold SPACE to charge the cast, release to throw.',
    'Where the bait settles decides what finds it.',
    'Strike when the bobber dips. Hold to reel,',
    'ease off when the fish surges, or the line snaps.',
    '',
    'Sell the day in the log book (L), buy better',
    'tackle in the shop (B), and fish the dusk deep.',
  ];
  lines.forEach((line, i) => text(ctx, line, 920, 262 + i * 25, { size: 16.5, align: 'center', color: '#e9f0e8' }));
  roundRect(ctx, 780, 492, 280, 48, 12);
  ctx.fillStyle = '#d98a2c';
  ctx.fill();
  text(ctx, 'Begin the day ▸', 920, 517, { size: 19, align: 'center', weight: 800, color: '#2c1c08' });
  zone(780, 492, 280, 48, () => pressAction());
}

function drawLogBook() {
  panel(ctx, 190, 96, 900, 528, { fill: 'rgba(20,34,40,0.97)', edge: 'rgba(255,214,140,0.5)', r: 18 });
  text(ctx, '📖 The Day’s Log', 640, 134, { size: 30, align: 'center', weight: 800, color: '#ffd76a' });
  const totalKg = game.catches.reduce((sum, c) => sum + c.kg, 0);
  text(ctx, `${game.catches.length} fish · ${totalKg.toFixed(2)} kg · earned ${game.earned} coins · purse ${game.coins}`, 640, 168, { size: 16.5, align: 'center', color: '#cfe3ea' });
  if (game.catches.length === 0) {
    text(ctx, 'Nothing yet. The lake is waiting.', 640, 300, { size: 19, align: 'center', color: '#9db8c4' });
  }
  game.catches.slice(-7).forEach((c, i) => {
    const y = 208 + i * 44;
    paintFish(ctx, c.fish, 292, y, 92, { wriggle: game.time * 5 + i });
    text(ctx, c.fish.name, 368, y, { size: 17, weight: 800, color: '#fff6e0' });
    text(ctx, `${c.kg.toFixed(2)} kg`, 590, y, { size: 16, color: '#cfe3ea' });
    text(ctx, `${c.spot} · ${c.hour}`, 700, y, { size: 14.5, color: '#9db8c4' });
    text(ctx, `${c.value} 🪙`, 1010, y, { size: 16, align: 'right', weight: 800, color: '#ffe9b8' });
  });
  // The day's goals, ticked as they fall.
  text(ctx, 'Goals for the day:', 250, 508, { size: 14, weight: 800, color: '#9db8c4', font: 'Verdana, sans-serif' });
  GOALS.forEach((goal, i) => {
    const done = game.goalsDone.has(goal.id) || goal.test(game);
    const x = 250 + (i % 3) * 272;
    const y = 536 + Math.floor(i / 3) * 28;
    text(ctx, `${done ? '✓' : '·'} ${goal.text}`, x, y, { size: 14.5, color: done ? '#a8d86a' : '#7d97a3' });
  });
  // Species checklist: silhouettes for what the day has not shown you yet.
  text(ctx, 'Species of the lake:', 250, 592, { size: 14, weight: 800, color: '#9db8c4', font: 'Verdana, sans-serif' });
  SPECIES.forEach((fish, i) => {
    const known = game.catches.some((c) => c.fish.id === fish.id);
    const x = 420 + i * 52;
    paintFish(ctx, fish, x, 592, 44, { alpha: known ? 1 : 0.22, wriggle: game.time * 4 + i });
  });
  text(ctx, 'L or click to close', 640, 618, { size: 13, align: 'center', color: '#7d97a3', font: 'Verdana, sans-serif', weight: 400 });
  zone(190, 96, 900, 528, () => { game.overlay = null; });
}

function drawShop() {
  panel(ctx, 190, 96, 900, 528, { fill: 'rgba(24,32,38,0.97)', edge: 'rgba(255,214,140,0.5)', r: 18 });
  text(ctx, '🎣 Tackle Shop', 640, 134, { size: 30, align: 'center', weight: 800, color: '#ffd76a' });
  text(ctx, `Purse: ${game.coins} coins — gear changes the cast, the fight and the bite`, 640, 168, { size: 16, align: 'center', color: '#cfe3ea' });
  const kinds = [['rod', 'Rod — cast further, settle deeper'], ['line', 'Line — tension the line forgives'], ['lure', 'Lure — what rises to the bait']];
  kinds.forEach(([kind, label], row) => {
    const y = 216 + row * 128;
    text(ctx, label, 250, y - 16, { size: 15, weight: 800, color: '#9db8c4', font: 'Verdana, sans-serif' });
    GEAR[kind].forEach((item, tier) => {
      const x = 250 + tier * 272;
      const owned = tier <= game.gear[kind];
      const current = tier === game.gear[kind];
      const next = tier === game.gear[kind] + 1;
      panel(ctx, x, y, 256, 92, {
        fill: current ? 'rgba(94,58,20,0.92)' : 'rgba(16,32,44,0.85)',
        edge: current ? '#ffd76a' : next && game.coins >= item.price ? '#a8d86a' : 'rgba(255,214,140,0.22)',
        r: 12,
      });
      text(ctx, item.name, x + 128, y + 24, { size: 16.5, align: 'center', weight: 800, color: owned ? '#ffe9b8' : '#e9f0e8' });
      text(ctx, item.note, x + 128, y + 48, { size: 12.5, align: 'center', color: '#9db8c4', font: 'Verdana, sans-serif', weight: 400 });
      text(ctx, current ? '✓ tied on' : owned ? 'owned' : next ? `buy · ${item.price} 🪙` : `${item.price} 🪙`, x + 128, y + 73, {
        size: 14, align: 'center', weight: 800,
        color: current ? '#a8d86a' : next && game.coins >= item.price ? '#a8d86a' : '#7d97a3',
      });
      if (next) zone(x, y, 256, 92, () => buyGear(kind));
    });
  });
  text(ctx, 'B or click outside a card to close', 640, 618, { size: 13, align: 'center', color: '#7d97a3', font: 'Verdana, sans-serif', weight: 400 });
  zone(190, 96, 900, 528, () => { game.overlay = null; });
}

function drawDayEnd() {
  panel(ctx, 340, 110, 600, 500, { fill: 'rgba(16,28,44,0.96)', edge: '#ffd76a', r: 20 });
  text(ctx, '🌆 The Day Is Done', 640, 158, { size: 34, align: 'center', weight: 800, color: '#ffd76a' });
  const totalKg = game.catches.reduce((sum, c) => sum + c.kg, 0);
  const best = game.catches.reduce((top, c) => (!top || c.kg > top.kg ? c : top), null);
  const speciesCount = new Set(game.catches.map((c) => c.fish.id)).size;
  const rows = [
    ['Fish landed', `${game.catches.length}`],
    ['Total weight', `${totalKg.toFixed(2)} kg`],
    ['Species logged', `${speciesCount} of ${SPECIES.length}`],
    ['Coins earned', `${game.earned}`],
    ['Purse for tomorrow', `${game.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 216 + i * 42;
    text(ctx, label, 430, y, { size: 18, color: '#cfe3ea' });
    text(ctx, value, 850, y, { size: 19, align: 'right', weight: 800, color: '#ffe9b8' });
  });
  if (best) {
    paintFish(ctx, best.fish, 640, 452, 210, { wriggle: game.time * 6 });
    text(ctx, `Best of the day: ${best.fish.name}, ${best.kg.toFixed(2)} kg`, 640, 508, { size: 17, align: 'center', weight: 800, color: '#fff6e0' });
  }
  const done = GOALS.filter((g) => game.goalsDone.has(g.id)).length;
  text(ctx, `Goals met: ${done} of ${GOALS.length}`, 640, 544, { size: 15, align: 'center', color: '#9db8c4' });
  roundRect(ctx, 500, 566, 280, 40, 11);
  ctx.fillStyle = '#d98a2c';
  ctx.fill();
  text(ctx, 'Fish tomorrow ▸', 640, 587, { size: 17, align: 'center', weight: 800, color: '#2c1c08' });
  zone(500, 566, 280, 40, () => newDay());
}

// Screenshot staging (?shot=…) poses the game in its most complete states;
// normal play never touches it.
stageShot(game, params.get('shot'), { SPECIES, say });
if (game.mode === 'title') say('Lantern Tide — press SPACE to begin the day.');
requestAnimationFrame(frame);
