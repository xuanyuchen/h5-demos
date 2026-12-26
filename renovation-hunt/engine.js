// Pure 60fps game engine for 《老破小抓装修：剖面图》
// Logical world matches bg.jpg exact dimensions: 720 x 1280.

export const WORLD_W = 720;
export const WORLD_H = 1280;
export const ROUND_SEC = 45.0;
export const MAX_PEACE = 100;
export const SUPER_CHARGE_NEEDED = 5;

const COL_SPANS = [
  [105, 265],
  [275, 444],
  [454, 614]
];

const ROW_SPANS = [
  [523, 634], // 5F
  [645, 756], // 4F
  [766, 878], // 3F
  [888, 999], // 2F
  [1010, 1121] // 1F
];

export const ROOMS = [];
for (let r = 0; r < ROW_SPANS.length; r++) {
  const floor = 5 - r;
  for (let c = 0; c < COL_SPANS.length; c++) {
    const [x1, x2] = COL_SPANS[c];
    const [y1, y2] = ROW_SPANS[r];
    ROOMS.push({
      id: `${floor}0${c + 1}`,
      index: r * 3 + c,
      floor,
      col: c,
      x: x1,
      y: y1,
      w: x2 - x1,
      h: y2 - y1,
      cx: (x1 + x2) / 2,
      cy: (y1 + y2) / 2
    });
  }
}

export function createRenovationGame() {
  return {
    status: 'idle', // 'idle' | 'playing' | 'won' | 'lost'
    timeLeft: ROUND_SEC,
    peace: MAX_PEACE,
    score: 0,
    combo: 0,
    maxCombo: 0,
    caught: 0,
    mistakes: 0,
    missedWorkers: 0,
    superCharge: 0,
    earplugsLeft: 1,
    earplugsTimer: 0,
    occupants: [], // { uid, roomIndex, kind: 'worker'|'cat'|'auntie'|'grandpa', ttl, maxTtl, age }
    knockbacks: [], // { kind, x, y, vx, vy, rot, vrot, scale, life, maxLife }
    beams: [], // { x1, y1, x2, y2, color, life, maxLife }
    waves: [], // { x, y, r, maxR, color, life, maxLife }
    particles: [],
    floats: [],
    slippers: [], // { x, y, scale, rot, life, maxLife }
    flashAlpha: 0,
    flashColor: '#ffe600',
    spawnTimer: 0.45,
    nextUid: 1,
    shakeTimer: 0
  };
}

export function startRenovationGame() {
  return {
    ...createRenovationGame(),
    status: 'playing'
  };
}

function makeBurst(x, y, color, count = 14, rng = Math.random) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.4;
    const spd = 90 + rng() * 220;
    out.push({
      x, y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 60,
      r: 5 + rng() * 6,
      color,
      life: 0.55 + rng() * 0.25,
      maxLife: 0.8
    });
  }
  return out;
}

export function spawnOccupant(state, rng = Math.random) {
  const busy = new Set(state.occupants.map(o => o.roomIndex));
  const freeRooms = ROOMS.filter(r => !busy.has(r.index));
  if (freeRooms.length === 0) return state;

  const room = freeRooms[Math.floor(rng() * freeRooms.length)];
  const activeWorkers = state.occupants.filter(o => o.kind === 'worker').length;

  // Ensure at least 1 worker is frequently active; ~62% worker, 19% cat, 19% auntie
  let kind = 'worker';
  if (activeWorkers >= 1) {
    const roll = rng();
    if (roll < 0.56) kind = 'worker';
    else if (roll < 0.78) kind = 'cat';
    else kind = 'auntie';
  }

  const progress = 1 - state.timeLeft / ROUND_SEC;
  const maxTtl = kind === 'worker'
    ? Math.max(1.55, 2.75 - progress * 1.1)
    : Math.max(1.7, 2.5 - progress * 0.6);

  const occ = {
    uid: state.nextUid,
    roomIndex: room.index,
    kind,
    ttl: maxTtl,
    maxTtl,
    age: 0,
    waveCooldown: 0
  };

  return {
    ...state,
    nextUid: state.nextUid + 1,
    occupants: [...state.occupants, occ]
  };
}

export function findRoomAt(wx, wy) {
  for (const r of ROOMS) {
    if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) {
      return r;
    }
  }
  return null;
}

export function tapRoom(state, roomIndex, rng = Math.random) {
  if (state.status !== 'playing') return state;
  const idx = state.occupants.findIndex(o => o.roomIndex === roomIndex);
  if (idx === -1) return state;

  const occ = state.occupants[idx];
  const room = ROOMS[roomIndex];
  const remaining = state.occupants.filter((_, i) => i !== idx);

  if (occ.kind === 'worker') {
    const combo = state.combo + 1;
    const maxCombo = Math.max(state.maxCombo, combo);
    const isFever = combo >= 5;
    const basePts = 100 + Math.min(combo, 10) * 25;
    const pts = isFever ? basePts * 2 : basePts;
    const superCharge = Math.min(SUPER_CHARGE_NEEDED, state.superCharge + 1);
    const dir = room.cx < WORLD_W / 2 ? -1 : 1;
    const kb = {
      kind: 'worker',
      x: room.cx,
      y: room.cy,
      vx: dir * (180 + rng() * 140),
      vy: -(520 + rng() * 180),
      rot: 0,
      vrot: dir * 15,
      scale: 1,
      life: 0.95,
      maxLife: 0.95
    };
    const beam = {
      x1: WORLD_W * 0.27,
      y1: WORLD_H - 70,
      x2: room.cx,
      y2: room.cy,
      color: isFever ? '#ff9f0a' : '#ffe600',
      life: 0.22,
      maxLife: 0.22
    };
    return {
      ...state,
      score: state.score + pts,
      combo,
      maxCombo,
      caught: state.caught + 1,
      superCharge,
      shakeTimer: isFever ? 0.16 : 0.1,
      flashAlpha: isFever ? 0.22 : 0.1,
      flashColor: '#ffe600',
      occupants: remaining,
      knockbacks: [...state.knockbacks, kb],
      beams: [...state.beams, beam],
      waves: [
        ...state.waves,
        { x: room.cx, y: room.cy, r: 16, maxR: 155, color: '#ffe600', life: 0.42, maxLife: 0.42 },
        ...(isFever ? [{ x: room.cx, y: room.cy, r: 8, maxR: 210, color: '#ff9f0a', life: 0.55, maxLife: 0.55 }] : [])
      ],
      particles: [
        ...state.particles,
        ...makeBurst(room.cx, room.cy, '#ffe600', isFever ? 26 : 18, rng),
        ...makeBurst(room.cx, room.cy, '#ffffff', 8, rng)
      ],
      floats: [
        ...state.floats,
        { x: room.cx, y: room.y + 18, text: isFever ? `🔥 FEVER +${pts}!` : combo >= 3 ? `💥 +${pts} x${combo}` : `💥 震飞 +${pts}`, color: isFever ? '#ff9f0a' : '#ffe600', life: 0.95 }
      ]
    };
  }

  if (occ.kind === 'cat' || occ.kind === 'auntie') {
    // Hit a good neighbor! Grandpa pops up and throws a blue slipper at camera!
    const dmg = state.earplugsTimer > 0 ? 0 : 22;
    const peace = Math.max(0, state.peace - dmg);
    const grandpaOcc = {
      uid: state.nextUid,
      roomIndex,
      kind: 'grandpa',
      ttl: 1.0,
      maxTtl: 1.0,
      age: 0,
      waveCooldown: 99
    };
    const slipper = {
      x: room.cx,
      y: room.cy,
      scale: 0.35,
      rot: 0,
      life: 0.72,
      maxLife: 0.72
    };
    const label = occ.kind === 'cat' ? '误伤橘猫！吃拖鞋！' : '误伤剁馅阿姨！';
    return {
      ...state,
      nextUid: state.nextUid + 1,
      peace,
      combo: 0,
      mistakes: state.mistakes + 1,
      shakeTimer: 0.32,
      occupants: [...remaining, grandpaOcc],
      slippers: [...state.slippers, slipper],
      particles: [...state.particles, ...makeBurst(room.cx, room.cy, '#ff3b30', 14, rng)],
      floats: [
        ...state.floats,
        { x: room.cx, y: room.y + 18, text: label, color: '#ff5c52', life: 1.05 }
      ],
      status: peace <= 0 ? 'lost' : 'playing'
    };
  }

  return state;
}

export function triggerSuperBlast(state, rng = Math.random) {
  if (state.status !== 'playing' || state.superCharge < SUPER_CHARGE_NEEDED) return state;
  const workers = state.occupants.filter(o => o.kind === 'worker');
  const remaining = state.occupants.filter(o => o.kind !== 'worker');
  let particles = [...state.particles, ...makeBurst(WORLD_W / 2, 780, '#ffe600', 36, rng)];
  let waves = [
    ...state.waves,
    { x: WORLD_W / 2, y: 800, r: 30, maxR: 460, color: '#ffe600', life: 0.65, maxLife: 0.65 },
    { x: WORLD_W / 2, y: 800, r: 10, maxR: 380, color: '#ff9f0a', life: 0.55, maxLife: 0.55 }
  ];
  let knockbacks = [...state.knockbacks];
  let beams = [...state.beams];
  let floats = [...state.floats];

  for (const w of workers) {
    const r = ROOMS[w.roomIndex];
    const dir = r.cx < WORLD_W / 2 ? -1 : 1;
    knockbacks.push({
      kind: 'worker',
      x: r.cx, y: r.cy,
      vx: dir * (220 + rng() * 140),
      vy: -(600 + rng() * 160),
      rot: 0, vrot: dir * 18, scale: 1.05, life: 1.0, maxLife: 1.0
    });
    beams.push({ x1: WORLD_W * 0.27, y1: WORLD_H - 70, x2: r.cx, y2: r.cy, color: '#ffe600', life: 0.38, maxLife: 0.38 });
    particles = [...particles, ...makeBurst(r.cx, r.cy, '#ffe600', 22, rng)];
    waves.push({ x: r.cx, y: r.cy, r: 20, maxR: 210, color: '#ffe600', life: 0.55, maxLife: 0.55 });
  }
  const gained = Math.max(1, workers.length) * 200;
  floats.push({ x: WORLD_W / 2, y: 460, text: `🔊 全楼震楼清场 +${gained}!`, color: '#ffe600', life: 1.25 });

  return {
    ...state,
    score: state.score + gained,
    caught: state.caught + workers.length,
    superCharge: 0,
    shakeTimer: 0.42,
    flashAlpha: 0.42,
    flashColor: '#ffe600',
    occupants: remaining,
    knockbacks,
    beams,
    particles,
    waves,
    floats
  };
}

export function triggerEarplugs(state) {
  if (state.status !== 'playing' || state.earplugsLeft <= 0 || state.earplugsTimer > 0) return state;
  return {
    ...state,
    earplugsLeft: state.earplugsLeft - 1,
    earplugsTimer: 5.0,
    floats: [
      ...state.floats,
      { x: WORLD_W / 2, y: 480, text: '🎧 降噪护盾 5 秒！', color: '#38bdf8', life: 1.0 }
    ]
  };
}

export function stepRenovationGame(state, dt, rng = Math.random) {
  if (state.status !== 'playing') return state;

  const timeLeft = Math.max(0, +(state.timeLeft - dt).toFixed(3));
  let peace = state.peace;
  let missedWorkers = state.missedWorkers;
  let combo = state.combo;
  let shakeTimer = Math.max(0, state.shakeTimer - dt);
  const earplugsTimer = Math.max(0, state.earplugsTimer - dt);
  const flashAlpha = Math.max(0, state.flashAlpha - dt * 1.4);

  const knockbacks = state.knockbacks
    .map(k => ({
      ...k,
      x: k.x + k.vx * dt,
      y: k.y + k.vy * dt,
      vy: k.vy + 1150 * dt,
      rot: k.rot + k.vrot * dt,
      life: k.life - dt
    }))
    .filter(k => k.life > 0);

  const beams = state.beams
    .map(b => ({ ...b, life: b.life - dt }))
    .filter(b => b.life > 0);

  let waves = state.waves
    .map(w => ({
      ...w,
      r: w.r + ((w.maxR - w.r) * Math.min(1, dt * 6)),
      life: w.life - dt
    }))
    .filter(w => w.life > 0);

  let particles = state.particles
    .map(p => ({
      ...p,
      x: p.x + p.vx * dt,
      y: p.y + p.vy * dt,
      vy: p.vy + 460 * dt,
      life: p.life - dt
    }))
    .filter(p => p.life > 0);

  let floats = state.floats
    .map(f => ({ ...f, y: f.y - 55 * dt, life: f.life - dt }))
    .filter(f => f.life > 0);

  let slippers = state.slippers
    .map(sp => ({
      ...sp,
      x: sp.x + (WORLD_W / 2 - sp.x) * Math.min(1, dt * 4.5),
      y: sp.y + (WORLD_H * 0.45 - sp.y) * Math.min(1, dt * 4.5),
      scale: sp.scale + dt * 3.4,
      rot: sp.rot + dt * 16,
      life: sp.life - dt
    }))
    .filter(sp => sp.life > 0);

  const nextOccupants = [];
  for (const occ of state.occupants) {
    const ttl = occ.ttl - dt;
    const age = occ.age + dt;
    let waveCooldown = occ.waveCooldown - dt;
    const room = ROOMS[occ.roomIndex];

    if (ttl <= 0) {
      if (occ.kind === 'worker') {
        missedWorkers += 1;
        combo = 0;
        if (earplugsTimer <= 0) {
          peace = Math.max(0, peace - 14);
          shakeTimer = 0.22;
          floats.push({ x: room.cx, y: room.y + 18, text: '吵崩了 -14', color: '#ff5c52', life: 0.9 });
        }
      }
      continue;
    }

    if (waveCooldown <= 0 && occ.kind !== 'grandpa') {
      const color = occ.kind === 'worker' ? '#ff3b30' : occ.kind === 'cat' ? '#38bdf8' : '#f59e0b';
      waves.push({
        x: room.cx,
        y: room.cy,
        r: 18,
        maxR: occ.kind === 'worker' ? 115 : 78,
        color,
        life: 0.55,
        maxLife: 0.55
      });
      waveCooldown = occ.kind === 'worker' ? 0.52 : 0.85;
    }

    nextOccupants.push({ ...occ, ttl, age, waveCooldown });
  }

  let next = {
    ...state,
    timeLeft,
    peace,
    missedWorkers,
    combo,
    shakeTimer,
    earplugsTimer,
    flashAlpha,
    occupants: nextOccupants,
    knockbacks,
    beams,
    waves,
    particles,
    floats,
    slippers
  };

  if (next.peace <= 0) {
    return { ...next, peace: 0, status: 'lost' };
  }
  if (next.timeLeft <= 0) {
    return { ...next, timeLeft: 0, status: 'won' };
  }

  const progress = 1 - timeLeft / ROUND_SEC;
  const maxConcurrent = progress > 0.65 ? 4 : progress > 0.3 ? 3 : 2;
  const spawnTimer = next.spawnTimer - dt;
  if (spawnTimer <= 0 && next.occupants.length < maxConcurrent) {
    next = spawnOccupant(next, rng);
    next = { ...next, spawnTimer: Math.max(0.42, 0.95 - progress * 0.48) };
  } else {
    next = { ...next, spawnTimer };
  }

  return next;
}

export function evaluateRenovationResult(state) {
  if (state.status === 'won') {
    if (state.mistakes === 0 && state.caught >= 14) {
      return {
        rank: '楼栋和平守护神 · S级',
        badge: '完美清静',
        summary: `精准震飞 ${state.caught} 名电钻工，0 误伤好邻居，全楼睡了个安稳觉！`
      };
    }
    return {
      rank: '老破小听声辩位王',
      badge: '成功守楼',
      summary: `共抓获 ${state.caught} 名装修真凶，最高 ${state.maxCombo} 连击，得分 ${state.score}！`
    };
  }
  return {
    rank: '被拖鞋和电钻双杀',
    badge: '邻里崩盘',
    summary: state.mistakes >= 2
      ? `误伤好邻居 ${state.mistakes} 次，被暴躁大爷用蓝拖鞋追着满楼跑！`
      : `漏掉 ${state.missedWorkers} 波清晨电钻，整栋楼彻底裂开了。`
  };
}
