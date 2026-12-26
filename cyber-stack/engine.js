// Pure 60fps physics engine for 《摸鱼叠高塔：赛博像素版》
// Logical world: 720 x 1280 portrait.

export const WORLD_W = 720;
export const WORLD_H = 1280;
export const DESK_Y = 1090;
export const PERFECT_TOLERANCE = 24;

export const BLOCK_TYPES = [
  { id: 'box', label: '加班快递箱', w: 210, h: 144, diff: 'normal', scoreMult: 1 },
  { id: 'keyboard', label: 'RGB机械键盘', w: 224, h: 114, diff: 'normal', scoreMult: 1 },
  { id: 'crt', label: '赛博CRT显示器', w: 196, h: 170, diff: 'normal', scoreMult: 1 },
  { id: 'cat', label: '霓虹墨镜黑猫', w: 168, h: 155, diff: 'normal', scoreMult: 1 },
  { id: 'tall_cup', label: '细长超大冰美式', w: 108, h: 204, diff: 'hard', scoreMult: 2 },
  { id: 'wide_pad', label: '超宽RGB稳盘板', w: 284, h: 72, diff: 'easy', scoreMult: 1 }
];

export function getComboTier(combo) {
  if (combo >= 5) {
    return {
      tier: 4,
      name: '赛博封神',
      badge: `👑 赛博封神 ×${combo}`,
      mult: 3,
      color: '#ffe600',
      subColor: '#ff2bd6'
    };
  }
  if (combo >= 3) {
    return {
      tier: 3,
      name: '霓虹超频',
      badge: `⚡ 霓虹超频 ×${combo}`,
      mult: 2,
      color: '#ff2bd6',
      subColor: '#00f5ff'
    };
  }
  if (combo === 2) {
    return {
      tier: 2,
      name: '双连完美',
      badge: '🔥 双连 PERFECT ×2',
      mult: 1.5,
      color: '#00f5ff',
      subColor: '#ff2bd6'
    };
  }
  if (combo === 1) {
    return {
      tier: 1,
      name: '完美对齐',
      badge: '✓ PERFECT!',
      mult: 1,
      color: '#00f5ff',
      subColor: '#ffffff'
    };
  }
  return { tier: 0, name: '', badge: '', mult: 1, color: '#ffe600', subColor: '#ffffff' };
}

export function selectBlockTemplate(floors, nextBlockIdx) {
  // Strategic pacing:
  // Floors 0-2: classic normal blocks to learn rhythm
  // Floor 3, 7, 11... (every 4th after 3): TALL NARROW high-difficulty challenge block (2x score!)
  // Floor 4, 8, 12... (right after tall block!): WIDE EASY stabilizer rescue plate!
  if (floors >= 3 && floors % 4 === 3) {
    return BLOCK_TYPES.find(b => b.id === 'tall_cup');
  }
  if (floors >= 4 && floors % 4 === 0) {
    return BLOCK_TYPES.find(b => b.id === 'wide_pad');
  }
  const normals = BLOCK_TYPES.filter(b => b.diff === 'normal');
  return normals[nextBlockIdx % normals.length];
}

export function createStackGame() {
  return {
    status: 'idle', // 'idle' | 'playing' | 'lost'
    score: 0,
    floors: 0,
    combo: 0,
    maxCombo: 0,
    cameraY: 0,
    targetCameraY: 0,
    tower: [], // { kind, label, x, y, w, h, diff }
    swingPhase: 0,
    swingSpeed: 1.9,
    currentBlock: null,
    fallingBlock: null,
    particles: [],
    floats: [],
    waves: [],
    bolts: [], // vertical lightning strike bolts on combo >= 3
    shakeTimer: 0,
    flashAlpha: 0,
    flashColor: '#00f5ff',
    nextBlockIdx: 0
  };
}

function makeNextBlock(state) {
  const tpl = selectBlockTemplate(state.floors, state.nextBlockIdx);
  const topY = state.tower.length === 0
    ? DESK_Y
    : state.tower[state.tower.length - 1].y;
  const craneY = topY - (tpl.diff === 'hard' ? 360 : 330);
  return {
    kind: tpl.id,
    label: tpl.label,
    w: tpl.w,
    h: tpl.h,
    diff: tpl.diff,
    scoreMult: tpl.scoreMult,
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
    const spd = 110 + rng() * 300;
    out.push({
      x, y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 90,
      r: 5 + rng() * 7,
      color,
      life: 0.6 + rng() * 0.3,
      maxLife: 0.9
    });
  }
  return out;
}

export function dropCurrentBlock(state) {
  if (state.status !== 'playing' || !state.currentBlock || state.currentBlock.dropping) return state;
  return {
    ...state,
    currentBlock: { ...state.currentBlock, dropping: true, vy: 240 }
  };
}

export function stepStackGame(state, dt, rng = Math.random) {
  const shakeTimer = Math.max(0, state.shakeTimer - dt);
  const flashAlpha = Math.max(0, state.flashAlpha - dt * 1.45);
  const cameraY = state.cameraY + (state.targetCameraY - state.cameraY) * Math.min(1, dt * 6);

  const particles = state.particles
    .map(p => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, vy: p.vy + 480 * dt, life: p.life - dt }))
    .filter(p => p.life > 0);
  const floats = state.floats
    .map(f => ({ ...f, y: f.y - 54 * dt, life: f.life - dt }))
    .filter(f => f.life > 0);
  const waves = state.waves
    .map(w => ({ ...w, r: w.r + (w.maxR - w.r) * Math.min(1, dt * 7), life: w.life - dt }))
    .filter(w => w.life > 0);
  const bolts = state.bolts
    .map(b => ({ ...b, life: b.life - dt }))
    .filter(b => b.life > 0);

  let fallingBlock = state.fallingBlock;
  if (fallingBlock) {
    fallingBlock = {
      ...fallingBlock,
      x: fallingBlock.x + fallingBlock.vx * dt,
      y: fallingBlock.y + fallingBlock.vy * dt,
      vy: fallingBlock.vy + 1450 * dt,
      rot: fallingBlock.rot + fallingBlock.vrot * dt
    };
  }

  if (state.status !== 'playing' || !state.currentBlock) {
    return { ...state, cameraY, shakeTimer, flashAlpha, particles, floats, waves, bolts, fallingBlock };
  }

  let swingPhase = state.swingPhase;
  let block = { ...state.currentBlock };

  if (!block.dropping) {
    const speedBonus = block.diff === 'hard' ? 1.18 : block.diff === 'easy' ? 0.85 : 1.0;
    swingPhase += dt * state.swingSpeed * speedBonus;
    const amp = Math.min(235, 165 + state.floors * 5);
    block.x = WORLD_W / 2 + Math.sin(swingPhase) * amp;
    return { ...state, swingPhase, currentBlock: block, cameraY, shakeTimer, flashAlpha, particles, floats, waves, bolts, fallingBlock };
  }

  block.vy += 2250 * dt;
  block.y += block.vy * dt;

  const prevTop = state.tower.length === 0 ? null : state.tower[state.tower.length - 1];
  const landingY = prevTop ? prevTop.y - block.h : DESK_Y - block.h;

  if (block.y < landingY) {
    return { ...state, currentBlock: block, cameraY, shakeTimer, flashAlpha, particles, floats, waves, bolts, fallingBlock };
  }

  const targetCenterX = prevTop ? prevTop.x : WORLD_W / 2;
  // Support width depends on BOTH the block below AND current block width (easy wide pad is very forgiving; tall narrow cup demands precision!)
  const supportFactor = block.diff === 'easy' ? 0.72 : block.diff === 'hard' ? 0.44 : 0.54;
  const maxSafeOffset = prevTop
    ? Math.max(prevTop.w * supportFactor, block.diff === 'easy' ? 145 : 58)
    : 245;
  const dx = block.x - targetCenterX;

  if (Math.abs(dx) > maxSafeOffset) {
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
      shakeTimer: 0.42,
      flashAlpha: 0.35,
      flashColor: '#ff3b30',
      particles: [...particles, ...makeBurst(block.x, landingY + block.h, '#ff3b30', 24, rng)],
      floats: [...floats, { x: block.x, y: landingY, text: '💥 塌房了！', color: '#ff5c52', life: 1.2 }],
      waves,
      bolts
    };
  }

  // Slight magnetic tolerance reward if player is already in high combo!
  const perfectTol = (prevTop ? PERFECT_TOLERANCE : 38) + (state.combo >= 3 ? 6 : 0);
  const isPerfect = Math.abs(dx) <= perfectTol;
  const snappedX = isPerfect ? targetCenterX : block.x;
  const landed = { kind: block.kind, label: block.label, x: snappedX, y: landingY, w: block.w, h: block.h, diff: block.diff };
  const nextTower = [...state.tower, landed];
  const floors = nextTower.length;
  const combo = isPerfect ? state.combo + 1 : 0;
  const maxCombo = Math.max(state.maxCombo, combo);
  const tierInfo = getComboTier(combo);

  const basePts = (isPerfect ? 150 : 100) * block.scoreMult;
  const pts = Math.round(basePts * tierInfo.mult);
  const nextTargetCam = Math.min(0, landingY - 760);

  // Escalating VFX by combo tier!
  let nextParticles = [...particles];
  let nextWaves = [...waves];
  let nextBolts = [...bolts];
  let flashAlphaNext = 0.06;
  let flashColorNext = '#00f5ff';
  let shakeNext = 0.08;

  if (isPerfect) {
    if (tierInfo.tier >= 4) {
      // GOD MODE: 3 rainbow rings + 44 confetti particles + double lightning bolt + strong flash
      nextParticles.push(
        ...makeBurst(snappedX, landingY + block.h, '#ffe600', 22, rng),
        ...makeBurst(snappedX, landingY + block.h, '#ff2bd6', 16, rng),
        ...makeBurst(snappedX, landingY + block.h, '#00f5ff', 16, rng)
      );
      nextWaves.push(
        { x: snappedX, y: landingY + block.h, r: 20, maxR: 340, color: '#ffe600', life: 0.6, maxLife: 0.6 },
        { x: snappedX, y: landingY + block.h, r: 10, maxR: 260, color: '#ff2bd6', life: 0.5, maxLife: 0.5 },
        { x: snappedX, y: landingY + block.h, r: 5, maxR: 180, color: '#00f5ff', life: 0.4, maxLife: 0.4 }
      );
      nextBolts.push(
        { x: snappedX - 24, topY: nextTargetCam, botY: landingY + block.h, color: '#ffe600', life: 0.36, maxLife: 0.36 },
        { x: snappedX + 24, topY: nextTargetCam, botY: landingY + block.h, color: '#ff2bd6', life: 0.36, maxLife: 0.36 }
      );
      flashAlphaNext = 0.38;
      flashColorNext = '#ffe600';
      shakeNext = 0.28;
    } else if (tierInfo.tier === 3) {
      // OVERDRIVE: dual rings + neon lightning bolt
      nextParticles.push(
        ...makeBurst(snappedX, landingY + block.h, '#ff2bd6', 20, rng),
        ...makeBurst(snappedX, landingY + block.h, '#00f5ff', 14, rng)
      );
      nextWaves.push(
        { x: snappedX, y: landingY + block.h, r: 20, maxR: 280, color: '#ff2bd6', life: 0.52, maxLife: 0.52 },
        { x: snappedX, y: landingY + block.h, r: 10, maxR: 200, color: '#00f5ff', life: 0.42, maxLife: 0.42 }
      );
      nextBolts.push({ x: snappedX, topY: nextTargetCam, botY: landingY + block.h, color: '#00f5ff', life: 0.28, maxLife: 0.28 });
      flashAlphaNext = 0.28;
      flashColorNext = '#ff2bd6';
      shakeNext = 0.2;
    } else if (tierInfo.tier === 2) {
      nextParticles.push(...makeBurst(snappedX, landingY + block.h, '#00f5ff', 22, rng));
      nextWaves.push(
        { x: snappedX, y: landingY + block.h, r: 18, maxR: 230, color: '#00f5ff', life: 0.45, maxLife: 0.45 },
        { x: snappedX, y: landingY + block.h, r: 8, maxR: 160, color: '#ff2bd6', life: 0.38, maxLife: 0.38 }
      );
      flashAlphaNext = 0.2;
      shakeNext = 0.14;
    } else {
      nextParticles.push(...makeBurst(snappedX, landingY + block.h, '#00f5ff', 16, rng));
      nextWaves.push({ x: snappedX, y: landingY + block.h, r: 18, maxR: 190, color: '#00f5ff', life: 0.4, maxLife: 0.4 });
      flashAlphaNext = 0.14;
      shakeNext = 0.1;
    }
  } else {
    nextParticles.push(...makeBurst(snappedX, landingY + block.h, block.diff === 'easy' ? '#30d158' : '#ff2bd6', 12, rng));
  }

  const floatText = isPerfect
    ? `${tierInfo.badge} +${pts}`
    : block.diff === 'hard'
      ? `🔥 高难稳住 ×2! +${pts}`
      : block.diff === 'easy'
        ? `🟩 稳盘救场! +${pts}`
        : `✓ +${pts}`;

  const nextStateBase = {
    ...state,
    score: state.score + pts,
    floors,
    combo,
    maxCombo,
    tower: nextTower,
    targetCameraY: nextTargetCam,
    cameraY,
    swingSpeed: Math.min(3.5, 1.9 + floors * 0.1),
    shakeTimer: shakeNext,
    flashAlpha: flashAlphaNext,
    flashColor: flashColorNext,
    particles: nextParticles,
    waves: nextWaves,
    bolts: nextBolts,
    floats: [
      ...floats,
      {
        x: snappedX,
        y: landingY - 14,
        text: floatText,
        color: isPerfect ? tierInfo.color : block.diff === 'easy' ? '#30d158' : '#ffe600',
        life: 1.05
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
