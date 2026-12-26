// Pure 60fps physics engine for 《摸鱼叠高塔：赛博像素版》
// Logical world: 720 x 1280 portrait.

export const WORLD_W = 720;
export const WORLD_H = 1280;
export const DESK_Y = 1090;
export const PERFECT_TOLERANCE = 24;

export const BLOCK_TYPES = [
  { id: 'box', label: '加班快递箱', w: 210, h: 144, diff: 'normal', scoreMult: 1 },
  { id: 'keyboard', label: 'RGB机械键盘', w: 224, h: 114, diff: 'normal', scoreMult: 1 },
  { id: 'crt', label: '复古CRT屏', w: 196, h: 170, diff: 'normal', scoreMult: 1 },
  { id: 'cat', label: '霓虹墨镜黑猫', w: 168, h: 155, diff: 'normal', scoreMult: 1 },
  { id: 'wide_monitor', label: '49寸超宽带鱼屏', w: 282, h: 126, diff: 'wide', scoreMult: 1 },
  { id: 'tall_pc', label: '水冷RGB主机塔', w: 108, h: 218, diff: 'tall', scoreMult: 2 }
];

export const MILESTONES = {
  5: { title: '🚀 5 层突破 · 霓虹升空！', sub: '全楼霓虹点亮 · 赠送 🧲 磁吸支架 +1', color: '#00f5ff', rewardMagnet: 1 },
  10: { title: '⚡ 10 层突破 · 冲出云层！', sub: '巨型霓虹月升起 · 赠送 🧲 磁吸支架 +1', color: '#ff2bd6', rewardMagnet: 1 },
  15: { title: '🔥 15 层突破 · 平流层极光！', sub: '赛博流星雨降临 · 赠送 🧲 磁吸支架 +1', color: '#ffe600', rewardMagnet: 1 },
  20: { title: '👑 20 层封神 · 抵达太空站！', sub: '冲出大气层！解锁赛博星云轨道站！', color: '#ffe600', rewardMagnet: 1 }
};

export function getHeightStage(floors) {
  if (floors >= 20) return { stage: 4, name: '太空轨道站' };
  if (floors >= 15) return { stage: 3, name: '平流层极光' };
  if (floors >= 10) return { stage: 2, name: '赛博云海月' };
  if (floors >= 5) return { stage: 1, name: '霓虹高空区' };
  return { stage: 0, name: '雨夜写字楼' };
}

export function pickNextBlock(floors, lastKind, rng = Math.random) {
  // Never repeat exact same object twice in a row!
  let pool;
  if (floors < 2) {
    pool = BLOCK_TYPES.filter(b => b.diff === 'normal' && b.id !== lastKind);
  } else {
    // Weighted dynamic bag: introduces tall_pc (narrow/hard) and wide_monitor (wide/sturdy) naturally
    const roll = rng();
    const tallChance = floors >= 10 ? 0.30 : 0.22;
    const wideChance = 0.20;
    if (roll < tallChance && lastKind !== 'tall_pc') {
      return BLOCK_TYPES.find(b => b.id === 'tall_pc');
    }
    if (roll < tallChance + wideChance && lastKind !== 'wide_monitor') {
      return BLOCK_TYPES.find(b => b.id === 'wide_monitor');
    }
    pool = BLOCK_TYPES.filter(b => b.diff === 'normal' && b.id !== lastKind);
  }
  return pool[Math.floor(rng() * pool.length)] || BLOCK_TYPES[0];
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
    lastKind: null,
    magnetItems: 1,       // earnable active item count (start with 1)
    magnetActiveLeft: 0,  // remaining auto-stabilized drops when active (3 per use)
    milestoneBanner: null, // { title, sub, color, life, maxLife }
    particles: [],
    floats: [],
    waves: [],
    bolts: [],
    shakeTimer: 0,
    flashAlpha: 0,
    flashColor: '#00f5ff'
  };
}

function makeNextBlock(state, rng = Math.random) {
  const tpl = pickNextBlock(state.floors, state.lastKind, rng);
  const topY = state.tower.length === 0
    ? DESK_Y
    : state.tower[state.tower.length - 1].y;
  const craneY = topY - (tpl.diff === 'tall' ? 370 : 330);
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

export function startStackGame(rng = Math.random) {
  const s = { ...createStackGame(), status: 'playing' };
  const first = makeNextBlock(s, rng);
  return {
    ...s,
    currentBlock: first,
    lastKind: first.kind
  };
}

export function activateMagnet(state) {
  if (state.status !== 'playing' || state.magnetItems <= 0 || state.magnetActiveLeft > 0) return state;
  return {
    ...state,
    magnetItems: state.magnetItems - 1,
    magnetActiveLeft: 3,
    floats: [
      ...state.floats,
      { x: WORLD_W / 2, y: state.cameraY + 420, text: '🧲 磁吸防抖启动！下 3 块自动吸稳！', color: '#00f5ff', life: 1.3 }
    ]
  };
}

function makeBurst(x, y, color, count = 18, rng = Math.random) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.4;
    const spd = 110 + rng() * 310;
    out.push({
      x, y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 90,
      r: 5 + rng() * 7,
      color,
      life: 0.65 + rng() * 0.35,
      maxLife: 1.0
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
  const flashAlpha = Math.max(0, state.flashAlpha - dt * 1.4);
  const cameraY = state.cameraY + (state.targetCameraY - state.cameraY) * Math.min(1, dt * 6);
  const milestoneBanner = state.milestoneBanner && state.milestoneBanner.life - dt > 0
    ? { ...state.milestoneBanner, life: state.milestoneBanner.life - dt }
    : null;

  const particles = state.particles
    .map(p => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, vy: p.vy + 460 * dt, life: p.life - dt }))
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
    return { ...state, cameraY, shakeTimer, flashAlpha, milestoneBanner, particles, floats, waves, bolts, fallingBlock };
  }

  let swingPhase = state.swingPhase;
  let block = { ...state.currentBlock };

  if (!block.dropping) {
    const speedBonus = block.diff === 'tall' ? 1.15 : block.diff === 'wide' ? 0.9 : 1.0;
    swingPhase += dt * state.swingSpeed * speedBonus;
    const amp = Math.min(235, 165 + state.floors * 4.5);
    block.x = WORLD_W / 2 + Math.sin(swingPhase) * amp;
    return { ...state, swingPhase, currentBlock: block, cameraY, shakeTimer, flashAlpha, milestoneBanner, particles, floats, waves, bolts, fallingBlock };
  }

  block.vy += 2250 * dt;
  block.y += block.vy * dt;

  const prevTop = state.tower.length === 0 ? null : state.tower[state.tower.length - 1];
  const landingY = prevTop ? prevTop.y - block.h : DESK_Y - block.h;

  // If Magnet Stabilizer is active, gently pull falling block toward target center mid-air!
  const targetCenterX = prevTop ? prevTop.x : WORLD_W / 2;
  if (state.magnetActiveLeft > 0) {
    block.x += (targetCenterX - block.x) * Math.min(1, dt * 7.5);
  }

  if (block.y < landingY) {
    return { ...state, currentBlock: block, cameraY, shakeTimer, flashAlpha, milestoneBanner, particles, floats, waves, bolts, fallingBlock };
  }

  const supportFactor = block.diff === 'wide' ? 0.72 : block.diff === 'tall' ? 0.44 : 0.54;
  const baseSafeOffset = prevTop
    ? Math.max(prevTop.w * supportFactor, block.diff === 'wide' ? 145 : 58)
    : 245;
  // Magnet stabilizer massively widens safe balance zone and snaps block cleanly centered!
  const magnetUsed = state.magnetActiveLeft > 0;
  const maxSafeOffset = magnetUsed ? Math.max(baseSafeOffset * 1.9, 220) : baseSafeOffset;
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
      milestoneBanner,
      particles: [...particles, ...makeBurst(block.x, landingY + block.h, '#ff3b30', 24, rng)],
      floats: [...floats, { x: block.x, y: landingY, text: '💥 塌房了！', color: '#ff5c52', life: 1.2 }],
      waves,
      bolts
    };
  }

  const isPerfect = magnetUsed || Math.abs(dx) <= (prevTop ? PERFECT_TOLERANCE : 38);
  const snappedX = isPerfect ? targetCenterX : block.x;
  const landed = { kind: block.kind, label: block.label, x: snappedX, y: landingY, w: block.w, h: block.h, diff: block.diff };
  const nextTower = [...state.tower, landed];
  const floors = nextTower.length;
  const combo = isPerfect ? state.combo + 1 : 0;
  const maxCombo = Math.max(state.maxCombo, combo);
  const nextMagnetActive = magnetUsed ? state.magnetActiveLeft - 1 : 0;

  let magnetItems = state.magnetItems;
  // Reward +1 magnet on every 3rd consecutive PERFECT combo!
  if (isPerfect && combo > 0 && combo % 3 === 0) {
    magnetItems += 1;
  }

  const pts = Math.round((isPerfect ? 150 : 100) * block.scoreMult * (1 + Math.min(combo, 6) * 0.2));
  const nextTargetCam = Math.min(0, landingY - 760);

  let nextParticles = [...particles];
  let nextWaves = [...waves];
  let nextBolts = [...bolts];
  let nextBanner = milestoneBanner;
  let flashAlphaNext = isPerfect ? 0.16 : 0.06;
  let flashColorNext = magnetUsed ? '#00f5ff' : '#ff2bd6';
  let shakeNext = isPerfect ? 0.12 : 0.07;

  // Normal / Magnet landing burst
  nextParticles.push(...makeBurst(snappedX, landingY + block.h, magnetUsed ? '#00f5ff' : isPerfect ? '#00f5ff' : '#ff2bd6', isPerfect ? 20 : 12, rng));
  if (isPerfect) {
    nextWaves.push({ x: snappedX, y: landingY + block.h, r: 18, maxR: 210, color: '#00f5ff', life: 0.42, maxLife: 0.42 });
  }

  // MILESTONE 5 / 10 / 15 / 20 FLOOR SPECTACLE + BACKGROUND EVOLUTION!
  const ms = MILESTONES[floors];
  if (ms) {
    magnetItems += ms.rewardMagnet || 0;
    nextBanner = { title: ms.title, sub: ms.sub, color: ms.color, life: 2.8, maxLife: 2.8 };
    flashAlphaNext = floors >= 20 ? 0.5 : floors >= 10 ? 0.38 : 0.28;
    flashColorNext = ms.color;
    shakeNext = floors >= 15 ? 0.42 : 0.28;

    // Escalating milestone fireworks & lightning!
    nextParticles.push(
      ...makeBurst(WORLD_W * 0.3, landingY - 80, '#ffe600', floors >= 20 ? 32 : 20, rng),
      ...makeBurst(WORLD_W * 0.7, landingY - 80, '#ff2bd6', floors >= 20 ? 32 : 20, rng),
      ...makeBurst(WORLD_W * 0.5, landingY - 140, '#00f5ff', floors >= 20 ? 36 : 22, rng)
    );
    nextWaves.push(
      { x: snappedX, y: landingY + block.h, r: 24, maxR: 420, color: ms.color, life: 0.7, maxLife: 0.7 },
      { x: snappedX, y: landingY + block.h, r: 10, maxR: 320, color: '#ffffff', life: 0.55, maxLife: 0.55 }
    );
    if (floors >= 10) {
      nextBolts.push(
        { x: snappedX - 45, topY: nextTargetCam, botY: landingY + block.h, color: '#00f5ff', life: 0.42, maxLife: 0.42 },
        { x: snappedX + 45, topY: nextTargetCam, botY: landingY + block.h, color: '#ff2bd6', life: 0.42, maxLife: 0.42 }
      );
    }
  }

  const floatText = magnetUsed
    ? `🧲 磁吸稳住! (剩${nextMagnetActive}次) +${pts}`
    : isPerfect
      ? (combo >= 3 ? `⚡ PERFECT ×${combo}! +${pts}` : `✓ PERFECT! +${pts}`)
      : block.diff === 'tall'
        ? `🔥 水冷塔稳住 ×2! +${pts}`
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
    swingSpeed: Math.min(3.5, 1.9 + floors * 0.09),
    magnetItems,
    magnetActiveLeft: nextMagnetActive,
    milestoneBanner: nextBanner,
    shakeTimer: shakeNext,
    flashAlpha: flashAlphaNext,
    flashColor: flashColorNext,
    particles: nextParticles,
    waves: nextWaves,
    bolts: nextBolts,
    floats: [
      ...floats,
      { x: snappedX, y: landingY - 14, text: floatText, color: magnetUsed ? '#00f5ff' : isPerfect ? '#ffe600' : '#ffffff', life: 1.05 }
    ],
    fallingBlock
  };

  const nextBlock = makeNextBlock(nextStateBase, rng);
  return {
    ...nextStateBase,
    currentBlock: nextBlock,
    lastKind: nextBlock.kind
  };
}

export function evaluateStackResult(state) {
  if (state.floors >= 20) {
    return { rank: '赛博太空建筑之神 · SSS', badge: '冲出大气层', summary: `叠满 ${state.floors} 层直抵赛博太空站，总分 ${state.score}！` };
  }
  if (state.floors >= 10) {
    return { rank: '云端摸鱼建筑师 · S级', badge: '冲破云海', summary: `稳稳叠起 ${state.floors} 层冲破赛博云海，最高 ${state.maxCombo} 连击！` };
  }
  if (state.floors >= 5) {
    return { rank: '霓虹平衡达人 · A级', badge: '霓虹升空', summary: `成功突破 ${state.floors} 层，总分 ${state.score}，离太空站越来越近！` };
  }
  return { rank: '工位塌房受害者', badge: '再来一把', summary: `叠到第 ${state.floors} 层重心一歪全砸了，记得用 🧲 磁吸防抖救场！` };
}
