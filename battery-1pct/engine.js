// Pure 60fps Canvas action game engine for 《最后 1% 电量：弹窗物理大作战》
// Zero DOM dependencies — 100% unit-testable, offline-safe, portrait 390x844 logical space.

export const WORLD_W = 390;
export const WORLD_H = 740;
export const BATTERY_X = WORLD_W / 2;
export const BATTERY_Y = WORLD_H - 115;
export const BATTERY_R = 46;
export const SURVIVE_GOAL_SEC = 30.0;
export const INITIAL_ENERGY = 100; // 100 -> 0 (represents the fragile last 1%)

export const ENTITY_TYPES = [
  {
    id: 'shake_ad',
    kind: 'enemy',
    label: '摇一摇广告',
    sub: '领88元',
    color: '#ff3b30',
    radius: 34,
    speed: 135,
    damage: 24,
    score: 120,
    deathReason: '被“摇一摇开屏广告”砸关机了'
  },
  {
    id: 'boss_voice',
    kind: 'enemy',
    label: '老板59"语音',
    sub: '在吗？',
    color: '#22c55e',
    radius: 32,
    speed: 155,
    damage: 20,
    score: 150,
    deathReason: '被老板半夜 59 秒语音耗干了电'
  },
  {
    id: 'os_update',
    kind: 'enemy',
    label: '强制系统更新',
    sub: '立即重启',
    color: '#f59e0b',
    radius: 36,
    speed: 115,
    damage: 32,
    score: 180,
    deathReason: '没拦住“系统强制重启更新”'
  },
  {
    id: 'fast_charge',
    kind: 'ally',
    label: '快充闪电',
    sub: '+18能量',
    color: '#38bdf8',
    radius: 28,
    speed: 145,
    heal: 18,
    score: 100,
    deathReason: ''
  }
];

export function createActionGame() {
  return {
    status: 'idle', // 'idle' | 'playing' | 'won' | 'lost'
    energy: INITIAL_ENERGY,
    survived: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    smashed: 0,
    hitsTaken: 0,
    lastHitReason: null,
    entities: [],
    particles: [],
    floats: [],
    spawnTimer: 0.6,
    nextId: 1,
    batteryHurtFlash: 0,
    batteryHappyFlash: 0,
    shakeTimer: 0
  };
}

export function startActionGame() {
  return {
    ...createActionGame(),
    status: 'playing'
  };
}

export function spawnEntity(state, rng = Math.random) {
  // 22% chance to spawn helpful fast-charge lightning if energy < 85
  const wantAlly = state.energy < 85 && rng() < 0.24;
  const pool = wantAlly
    ? ENTITY_TYPES.filter(e => e.kind === 'ally')
    : ENTITY_TYPES.filter(e => e.kind === 'enemy');
  const tpl = pool[Math.floor(rng() * pool.length)];

  const margin = 48;
  const x = margin + rng() * (WORLD_W - margin * 2);
  const y = -40;
  // Aim gently toward the battery core with slight drift
  const dx = BATTERY_X - x;
  const dy = BATTERY_Y - y;
  const dist = Math.hypot(dx, dy) || 1;
  const speedScale = 1 + (state.survived / SURVIVE_GOAL_SEC) * 0.45;
  const spd = tpl.speed * speedScale;

  const entity = {
    uid: state.nextId,
    ...tpl,
    x,
    y,
    vx: (dx / dist) * spd,
    vy: (dy / dist) * spd,
    rot: (rng() - 0.5) * 0.3,
    vrot: (rng() - 0.5) * 1.6,
    wobblePhase: rng() * Math.PI * 2
  };

  return {
    ...state,
    nextId: state.nextId + 1,
    entities: [...state.entities, entity]
  };
}

function makeBurst(x, y, color, count = 12, rng = Math.random) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.4;
    const spd = 70 + rng() * 170;
    out.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: 3 + rng() * 4.5,
      color,
      life: 0.45 + rng() * 0.25,
      maxLife: 0.7
    });
  }
  return out;
}

export function hitAtPoint(state, px, py, rng = Math.random) {
  if (state.status !== 'playing') return state;
  let hitIndex = -1;
  for (let i = state.entities.length - 1; i >= 0; i--) {
    const e = state.entities[i];
    const dist = Math.hypot(e.x - px, e.y - py);
    if (dist <= e.radius + 18) {
      hitIndex = i;
      break;
    }
  }
  if (hitIndex === -1) return state;

  const target = state.entities[hitIndex];
  const remaining = state.entities.filter((_, idx) => idx !== hitIndex);

  if (target.kind === 'ally') {
    // Tapping green/blue fast-charge instantly collects it!
    const energy = Math.min(INITIAL_ENERGY, state.energy + target.heal);
    return {
      ...state,
      energy,
      score: state.score + target.score,
      batteryHappyFlash: 0.45,
      entities: remaining,
      particles: [...state.particles, ...makeBurst(target.x, target.y, '#38bdf8', 14, rng)],
      floats: [
        ...state.floats,
        { x: target.x, y: target.y, text: `⚡ +${target.heal}% 续命!`, color: '#38bdf8', life: 0.9 }
      ]
    };
  }

  // Smashed an enemy popup!
  const combo = state.combo + 1;
  const maxCombo = Math.max(state.maxCombo, combo);
  const pts = target.score + Math.min(combo, 10) * 20;
  const energy = Math.min(INITIAL_ENERGY, state.energy + 2.5);

  return {
    ...state,
    energy,
    score: state.score + pts,
    combo,
    maxCombo,
    smashed: state.smashed + 1,
    entities: remaining,
    particles: [...state.particles, ...makeBurst(target.x, target.y, target.color, 14, rng)],
    floats: [
      ...state.floats,
      {
        x: target.x,
        y: target.y,
        text: combo >= 3 ? `💥 x${combo} 碎!` : `💥 拍碎!`,
        color: '#ffe600',
        life: 0.85
      }
    ]
  };
}

export function stepActionGame(state, dt, rng = Math.random) {
  if (state.status !== 'playing') return state;

  const survived = +(state.survived + dt).toFixed(3);
  // Passive slow drain (~2.2 energy/sec)
  let energy = Math.max(0, state.energy - dt * 2.1);
  let combo = state.combo;
  let hitsTaken = state.hitsTaken;
  let lastHitReason = state.lastHitReason;
  let batteryHurtFlash = Math.max(0, state.batteryHurtFlash - dt);
  let batteryHappyFlash = Math.max(0, state.batteryHappyFlash - dt);
  let shakeTimer = Math.max(0, state.shakeTimer - dt);

  let particles = state.particles
    .map(p => ({
      ...p,
      x: p.x + p.vx * dt,
      y: p.y + p.vy * dt,
      vy: p.vy + 240 * dt,
      life: p.life - dt
    }))
    .filter(p => p.life > 0);

  let floats = state.floats
    .map(f => ({ ...f, y: f.y - 42 * dt, life: f.life - dt }))
    .filter(f => f.life > 0);

  const nextEntities = [];
  for (const e of state.entities) {
    const wobble = Math.sin(survived * 4 + e.wobblePhase) * 24 * dt;
    const nx = e.x + e.vx * dt + wobble;
    const ny = e.y + e.vy * dt;
    const distToBattery = Math.hypot(nx - BATTERY_X, ny - BATTERY_Y);

    if (distToBattery <= BATTERY_R + e.radius - 6) {
      if (e.kind === 'ally') {
        energy = Math.min(INITIAL_ENERGY, energy + e.heal);
        batteryHappyFlash = 0.45;
        particles = [...particles, ...makeBurst(BATTERY_X, BATTERY_Y, '#38bdf8', 12, rng)];
        floats = [...floats, { x: BATTERY_X, y: BATTERY_Y - 50, text: `⚡ +${e.heal}%`, color: '#38bdf8', life: 0.9 }];
      } else {
        energy = Math.max(0, energy - e.damage);
        combo = 0;
        hitsTaken += 1;
        lastHitReason = e.deathReason;
        batteryHurtFlash = 0.45;
        shakeTimer = 0.25;
        particles = [...particles, ...makeBurst(BATTERY_X, BATTERY_Y, '#ff3b30', 16, rng)];
        floats = [...floats, { x: BATTERY_X, y: BATTERY_Y - 50, text: `-${e.damage}% 痛!`, color: '#ff5c52', life: 0.95 }];
      }
      continue;
    }

    if (ny > WORLD_H + 60) continue;
    nextEntities.push({ ...e, x: nx, y: ny, rot: e.rot + e.vrot * dt });
  }

  let nextState = {
    ...state,
    survived,
    energy: +energy.toFixed(2),
    combo,
    hitsTaken,
    lastHitReason,
    entities: nextEntities,
    particles,
    floats,
    batteryHurtFlash,
    batteryHappyFlash,
    shakeTimer
  };

  if (nextState.energy <= 0) {
    return { ...nextState, energy: 0, status: 'lost' };
  }
  if (nextState.survived >= SURVIVE_GOAL_SEC) {
    return { ...nextState, survived: SURVIVE_GOAL_SEC, status: 'won' };
  }

  // Spawn pacing: starts at ~1.15s, ramps to ~0.72s near finale
  const spawnTimer = nextState.spawnTimer - dt;
  if (spawnTimer <= 0) {
    nextState = spawnEntity(nextState, rng);
    const interval = Math.max(0.68, 1.18 - (nextState.survived / SURVIVE_GOAL_SEC) * 0.45);
    nextState = { ...nextState, spawnTimer: interval };
  } else {
    nextState = { ...nextState, spawnTimer };
  }

  return nextState;
}

export function evaluateActionResult(state) {
  if (state.status === 'won') {
    if (state.hitsTaken === 0) {
      return {
        rank: '1% 电量战神 · 无伤通关',
        badge: 'S 级',
        summary: `30 秒拍碎 ${state.smashed} 个流氓弹窗，最高 ${state.maxCombo} 连击，丝滑插上充电线！`
      };
    }
    return {
      rank: '极限保电大师',
      badge: 'A 级',
      summary: `扛住 ${state.smashed} 波弹窗轰炸，在彻底黑屏前把充电线插上了！`
    };
  }
  return {
    rank: '深夜黑屏失联人',
    badge: '已关机',
    summary: state.lastHitReason || `坚持了 ${state.survived.toFixed(1)} 秒，还是没撑到插上充电线。`
  };
}
