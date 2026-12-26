// Pure 60fps physics engine for 《摸鱼叠高塔：赛博像素版》
// Logical world: 720 x 1280 portrait.

export const WORLD_W = 720;
export const WORLD_H = 1280;
export const DESK_Y = 1090;
export const PERFECT_TOLERANCE = 22;

export const BLOCK_TYPES = [
  { id: 'box', label: '加班快递箱', w: 210, h: 144 },
  { id: 'keyboard', label: 'RGB机械键盘', w: 224, h: 114 },
  { id: 'crt', label: '赛博CRT显示器', w: 196, h: 170 },
  { id: 'cat', label: '霓虹墨镜黑猫', w: 168, h: 155 }
];

export function createStackGame() {
  return {
    status: 'idle', // 'idle' | 'playing' | 'lost'
    score: 0,
    floors: 0,
    combo: 0,
    maxCombo: 0,
    cameraY: 0,
    targetCameraY: 0,
    tower: [], // { kind, x, y, w, h }
    swingPhase: 0,
    swingSpeed: 1.9,
    currentBlock: null, // { kind, x, y, w, h, dropping, vy }
    fallingBlock: null, // toppled block { kind, x, y, w, h, vx, vy, rot, vrot }
    particles: [],
    floats: [],
    waves: [],
    shakeTimer: 0,
    flashAlpha: 0,
    nextBlockIdx: 0
  };
}

function makeNextBlock(state) {
  const tpl = BLOCK_TYPES[state.nextBlockIdx % BLOCK_TYPES.length];
  const topY = state.tower.length === 0
    ? DESK_Y
    : state.tower[state.tower.length - 1].y;
  const craneY = topY - 340;
  return {
    kind: tpl.id,
    label: tpl.label,
    w: tpl.w,
    h: tpl.h,
    x: WORLD_W / 2,
    y: craneY,
    dropping: false,
    vy: 0
  };
}

export function startStackGame() {
  const s = { ...createStackGame(), status: 'playing' };
  return {
    ...s,
    currentBlock: makeNextBlock(s),
    nextBlockIdx: 1
  };
}

function makeBurst(x, y, color, count = 18, rng = Math.random) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.4;
    const spd = 100 + rng() * 260;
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

export function dropCurrentBlock(state) {
  if (state.status !== 'playing' || !state.currentBlock || state.currentBlock.dropping) return state;
  return {
    ...state,
    currentBlock: { ...state.currentBlock, dropping: true, vy: 220 }
  };
}

export function stepStackGame(state, dt, rng = Math.random) {
  const shakeTimer = Math.max(0, state.shakeTimer - dt);
  const flashAlpha = Math.max(0, state.flashAlpha - dt * 1.5);
  const cameraY = state.cameraY + (state.targetCameraY - state.cameraY) * Math.min(1, dt * 6);

  const particles = state.particles
    .map(p => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, vy: p.vy + 460 * dt, life: p.life - dt }))
    .filter(p => p.life > 0);
  const floats = state.floats
    .map(f => ({ ...f, y: f.y - 50 * dt, life: f.life - dt }))
    .filter(f => f.life > 0);
  const waves = state.waves
    .map(w => ({ ...w, r: w.r + (w.maxR - w.r) * Math.min(1, dt * 7), life: w.life - dt }))
    .filter(w => w.life > 0);

  let fallingBlock = state.fallingBlock;
  if (fallingBlock) {
    fallingBlock = {
      ...fallingBlock,
      x: fallingBlock.x + fallingBlock.vx * dt,
      y: fallingBlock.y + fallingBlock.vy * dt,
      vy: fallingBlock.vy + 1400 * dt,
      rot: fallingBlock.rot + fallingBlock.vrot * dt
    };
  }

  if (state.status !== 'playing' || !state.currentBlock) {
    return { ...state, cameraY, shakeTimer, flashAlpha, particles, floats, waves, fallingBlock };
  }

  let swingPhase = state.swingPhase;
  let block = { ...state.currentBlock };

  if (!block.dropping) {
    swingPhase += dt * state.swingSpeed;
    const amp = Math.min(230, 165 + state.floors * 6);
    block.x = WORLD_W / 2 + Math.sin(swingPhase) * amp;
    return { ...state, swingPhase, currentBlock: block, cameraY, shakeTimer, flashAlpha, particles, floats, waves, fallingBlock };
  }

  // Dropping with gravity
  block.vy += 2200 * dt;
  block.y += block.vy * dt;

  const prevTop = state.tower.length === 0 ? null : state.tower[state.tower.length - 1];
  const landingY = prevTop ? prevTop.y - block.h : DESK_Y - block.h;

  if (block.y < landingY) {
    return { ...state, currentBlock: block, cameraY, shakeTimer, flashAlpha, particles, floats, waves, fallingBlock };
  }

  // Landed! Check balance against previous top block (or wide desk for floor 1)
  const targetCenterX = prevTop ? prevTop.x : WORLD_W / 2;
  const maxSafeOffset = prevTop ? prevTop.w * 0.52 : 240;
  const dx = block.x - targetCenterX;

  if (Math.abs(dx) > maxSafeOffset) {
    // Toppled!
    const dir = dx >= 0 ? 1 : -1;
    return {
      ...state,
      status: 'lost',
      currentBlock: null,
      fallingBlock: {
        ...block,
        y: landingY,
        vx: dir * 240,
        vy: -220,
        rot: 0,
        vrot: dir * 8
      },
      cameraY,
      shakeTimer: 0.4,
      flashAlpha: 0.35,
      particles: [...particles, ...makeBurst(block.x, landingY + block.h, '#ff3b30', 22, rng)],
      floats: [...floats, { x: block.x, y: landingY, text: '💥 塌房了！', color: '#ff5c52', life: 1.2 }],
      waves
    };
  }

  const isPerfect = prevTop ? Math.abs(dx) <= PERFECT_TOLERANCE : Math.abs(dx) <= 36;
  const snappedX = isPerfect ? targetCenterX : block.x;
  const landed = { kind: block.kind, x: snappedX, y: landingY, w: block.w, h: block.h };
  const nextTower = [...state.tower, landed];
  const floors = nextTower.length;
  const combo = isPerfect ? state.combo + 1 : 0;
  const maxCombo = Math.max(state.maxCombo, combo);
  const pts = isPerfect ? 150 + combo * 50 : 100;
  const nextTargetCam = Math.min(0, landingY - 760);

  const nextStateBase = {
    ...state,
    score: state.score + pts,
    floors,
    combo,
    maxCombo,
    tower: nextTower,
    targetCameraY: nextTargetCam,
    cameraY,
    swingSpeed: Math.min(3.5, 1.9 + floors * 0.11),
    shakeTimer: isPerfect ? 0.16 : 0.08,
    flashAlpha: isPerfect ? 0.22 : 0.06,
    particles: [
      ...particles,
      ...makeBurst(snappedX, landingY + block.h, isPerfect ? '#00f5ff' : '#ff2bd6', isPerfect ? 26 : 12, rng)
    ],
    waves: isPerfect
      ? [...waves, { x: snappedX, y: landingY + block.h, r: 20, maxR: 220, color: '#00f5ff', life: 0.45, maxLife: 0.45 }]
      : waves,
    floats: [
      ...floats,
      {
        x: snappedX,
        y: landingY - 12,
        text: isPerfect ? `⚡ PERFECT ×${combo}! +${pts}` : `✓ +${pts}`,
        color: isPerfect ? '#00f5ff' : '#ffe600',
        life: 0.95
      }
    ],
    fallingBlock
  };

  return {
    ...nextStateBase,
    currentBlock: makeNextBlock(nextStateBase),
    nextBlockIdx: state.nextBlockIdx + 1
  };
}

export function evaluateStackResult(state) {
  if (state.floors >= 12) {
    return { rank: '赛博摸鱼建筑师 · S级', badge: '直冲云霄', summary: `硬核叠起 ${state.floors} 层赛博工位塔，最高 ${state.maxCombo} 连 PERFECT！` };
  }
  if (state.floors >= 6) {
    return { rank: '深夜加班平衡王', badge: 'A 级', summary: `稳稳叠到 ${state.floors} 层，总分 ${state.score}，离老板破防只差一步！` };
  }
  return { rank: '工位塌房受害者', badge: '重新摸鱼', summary: `叠到第 ${state.floors} 层重心一歪全砸了，再来一把稳住！` };
}
