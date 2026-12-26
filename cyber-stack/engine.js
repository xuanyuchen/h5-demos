// Pure 60fps V4 Psychological 100-Floor Engine for 《摸鱼叠高塔：赛博像素版》
// Logical world: 720 x 1280 portrait. Pure 0-floor arcade restarts (no checkpoints).

export const WORLD_W = 720;
export const WORLD_H = 1280;
export const DESK_Y = 1095;
export const PERFECT_TOLERANCE = 24;

export const BLOCK_TYPES = [
  { id: 'keyboard', label: 'RGB办公键盘', w: 224, h: 114, diff: 'normal', scoreMult: 1, slippery: false },
  { id: 'crt', label: '办公显示器', w: 196, h: 170, diff: 'normal', scoreMult: 1, slippery: false },
  { id: 'folder_stack', label: '三色文件夹堆', w: 214, h: 128, diff: 'normal', scoreMult: 1, slippery: false },
  { id: 'desk_fan', label: '工位小风扇', w: 164, h: 178, diff: 'normal', scoreMult: 1, slippery: false },
  { id: 'coffee', label: '续命热咖啡', w: 162, h: 148, diff: 'normal', scoreMult: 1, slippery: false },
  { id: 'snack_box', label: '摸鱼零食盒', w: 204, h: 168, diff: 'normal', scoreMult: 1, slippery: false },
  { id: 'nap_pillow', label: '午休小抱枕', w: 216, h: 148, diff: 'normal', scoreMult: 1, slippery: false },
  { id: 'succulent', label: '多肉小盆栽', w: 152, h: 192, diff: 'normal', scoreMult: 1, slippery: false },
  { id: 'tablet', label: '追剧小平板', w: 214, h: 172, diff: 'normal', scoreMult: 1, slippery: false },
  { id: 'lunch_box', label: '双层便当盒', w: 196, h: 162, diff: 'normal', scoreMult: 1, slippery: false },
  { id: 'tea_tray', label: '下午茶托盘', w: 268, h: 118, diff: 'slippery', scoreMult: 1.5, slippery: true },
  { id: 'tall_boba', label: '巨无霸珍奶', w: 106, h: 222, diff: 'tall', scoreMult: 2, slippery: false }
];

// Gentle Arithmetic-Increment 100-Floor Ladder (+5, +6, +7, +8, +9, +10, +11, +12, +14, +18)
export const MILESTONE_LIST = [
  { floor: 5, stage: 1, name: '霓虹高空区', title: '🚀 5 层突破 · 霓虹升空！', sub: '解锁新挑战：打滑下午茶托盘 · 赠 🧲 磁吸 +1', color: '#00f5ff' },
  { floor: 11, stage: 2, name: '赛博云海月', title: '⚡ 11 层突破 · 冲出云海！', sub: '蒸汽波巨月升起 · 解锁巨无霸珍奶 · 赠 🧲 +1', color: '#ff2bd6' },
  { floor: 18, stage: 3, name: '平流层风廊', title: '🌬️ 18 层突破 · 平流层风廊！', sub: '解锁高空赛博侧风 · 赠 🧲 +1', color: '#38bdf8' },
  { floor: 26, stage: 4, name: '极光流星带', title: '🌌 26 层突破 · 极光流星雨！', sub: '解锁变速霓虹爪 · 赠 🧲 +1', color: '#a855f7' },
  { floor: 35, stage: 5, name: '近地轨道站', title: '🛰️ 35 层突破 · 近地轨道站！', sub: '解锁低重力缓降 · 赠 🧲 +1', color: '#00f5ff' },
  { floor: 45, stage: 6, name: '赛博土星环', title: '🪐 45 层突破 · 赛博土星环！', sub: '行星光环点亮 · 赠 🧲 +1', color: '#f59e0b' },
  { floor: 56, stage: 7, name: '霓虹陨石带', title: '☄️ 56 层突破 · 霓虹陨石带！', sub: '星尘狂飙 · 赠 🧲 +1', color: '#ff2bd6' },
  { floor: 68, stage: 8, name: '量子虫洞门', title: '🌀 68 层突破 · 量子虫洞！', sub: '时空漩涡开启 · 赠 🧲 +1', color: '#38bdf8' },
  { floor: 82, stage: 9, name: '赛博星云海', title: '🌠 82 层突破 · 赛博星云海！', sub: '全彩深空冲刺 · 赠 🧲 +1', color: '#ffe600' },
  { floor: 100, stage: 10, name: '百层矩阵核心', title: '👑 100 层飞升 · 赛博封神！', sub: '解锁永久百层封神称号 · 进入无尽冲榜！', color: '#ffe600' }
];

export const MILESTONES = Object.fromEntries(MILESTONE_LIST.map(m => [m.floor, m]));

export const CAREER_RANKS = [
  { minTotal: 0, title: 'Lv.1 工位实习生' },
  { minTotal: 15, title: 'Lv.2 摸鱼专员' },
  { minTotal: 45, title: 'Lv.3 摸鱼组长' },
  { minTotal: 100, title: 'Lv.4 摸鱼经理' },
  { minTotal: 200, title: 'Lv.5 赛博总监' },
  { minTotal: 400, title: 'Lv.6 太空摸鱼CEO' }
];

export function getHeightStage(floors) {
  let current = { stage: 0, name: '霓虹夜景工位', nextFloor: 5 };
  for (let i = 0; i < MILESTONE_LIST.length; i++) {
    const m = MILESTONE_LIST[i];
    if (floors >= m.floor) {
      const next = MILESTONE_LIST[i + 1];
      current = {
        stage: m.stage,
        name: m.name,
        nextFloor: next ? next.floor : m.floor + 20
      };
    } else {
      break;
    }
  }
  return current;
}

export function getCareerRank(totalFloors) {
  let idx = 0;
  for (let i = 0; i < CAREER_RANKS.length; i++) {
    if (totalFloors >= CAREER_RANKS[i].minTotal) idx = i;
  }
  const cur = CAREER_RANKS[idx];
  const next = CAREER_RANKS[idx + 1] || null;
  const pct = next
    ? Math.min(100, Math.round(((totalFloors - cur.minTotal) / (next.minTotal - cur.minTotal)) * 100))
    : 100;
  return {
    title: cur.title,
    nextTitle: next ? next.title : null,
    neededForNext: next ? Math.max(0, next.minTotal - totalFloors) : 0,
    pct
  };
}

export function buildNearMissHint(floors, prevBest) {
  if (prevBest > 0 && floors > prevBest) {
    return `🎉 刷新个人纪录！新纪录 ${floors} 层！`;
  }
  if (prevBest > 0 && prevBest - floors > 0 && prevBest - floors <= 3) {
    return `🔥 就差 ${prevBest - floors} 层打破历史纪录（${prevBest}层）！`;
  }
  const stage = getHeightStage(floors);
  const toNext = stage.nextFloor - floors;
  if (toNext > 0 && toNext <= 3) {
    const nextMs = MILESTONES[stage.nextFloor];
    return `⚡ 就差 ${toNext} 层解锁【${nextMs ? nextMs.name : stage.nextFloor + '层'}】！`;
  }
  return `下一目标：冲上 ${stage.nextFloor} 层解锁新空域！`;
}

// Sawtooth Difficulty Scheduler:
// - Floors 0-4: 100% calm normal confidence zone
// - Breather valley (breatherLeft > 0): guaranteed calm normal block, no wind!
// - Otherwise: low-frequency (15-18% each) unlocked tricky items + occasional wind/speed/low-g
export function pickNextBlockSpec(floors, lastKind, breatherLeft, rng = Math.random) {
  const normals = BLOCK_TYPES.filter(b => b.diff === 'normal' && b.id !== lastKind);
  const pickNormal = () => normals[Math.floor(rng() * normals.length)] || BLOCK_TYPES[0];

  if (floors < 5 || breatherLeft > 0) {
    return {
      tpl: pickNormal(),
      windDir: 0,
      variableSpeed: false,
      lowGravity: false,
      triggersBreather: false
    };
  }

  const roll = rng();
  // 5F+: Slippery Afternoon Tea Tray (~17% chance)
  if (roll < 0.17 && lastKind !== 'tea_tray') {
    return {
      tpl: BLOCK_TYPES.find(b => b.id === 'tea_tray'),
      windDir: 0,
      variableSpeed: false,
      lowGravity: false,
      triggersBreather: true
    };
  }
  // 11F+: Tall Narrow Giant Boba Cup (~17% chance)
  if (floors >= 11 && roll >= 0.17 && roll < 0.34 && lastKind !== 'tall_boba') {
    return {
      tpl: BLOCK_TYPES.find(b => b.id === 'tall_boba'),
      windDir: 0,
      variableSpeed: false,
      lowGravity: false,
      triggersBreather: true
    };
  }

  // Normal block with optional high-altitude environmental modifier (low frequency!)
  const modRoll = rng();
  const windDir = floors >= 18 && modRoll < 0.18 ? (rng() < 0.5 ? -1 : 1) : 0;
  const variableSpeed = !windDir && floors >= 26 && modRoll >= 0.18 && modRoll < 0.33;
  const lowGravity = !windDir && !variableSpeed && floors >= 35 && modRoll >= 0.33 && modRoll < 0.48;

  return {
    tpl: pickNormal(),
    windDir,
    variableSpeed,
    lowGravity,
    triggersBreather: Boolean(windDir || variableSpeed || lowGravity)
  };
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
    tower: [],
    swingPhase: 0,
    swingSpeed: 1.85,
    currentBlock: null,
    fallingBlock: null,
    lastKind: null,
    breatherLeft: 0,
    magnetItems: 1,
    magnetActiveLeft: 0,
    milestoneBanner: null,
    unlockedKindsThisRun: [],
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
  const spec = pickNextBlockSpec(state.floors, state.lastKind, state.breatherLeft, rng);
  const topY = state.tower.length === 0 ? DESK_Y : state.tower[state.tower.length - 1].y;
  const craneY = topY - (spec.tpl.diff === 'tall' ? 370 : 330);
  return {
    block: {
      kind: spec.tpl.id,
      label: spec.tpl.label,
      w: spec.tpl.w,
      h: spec.tpl.h,
      diff: spec.tpl.diff,
      slippery: spec.tpl.slippery,
      scoreMult: spec.tpl.scoreMult,
      windDir: spec.windDir,
      variableSpeed: spec.variableSpeed,
      lowGravity: spec.lowGravity,
      x: WORLD_W / 2,
      y: craneY,
      dropping: false,
      vy: 0
    },
    nextBreather: spec.triggersBreather ? 2 : Math.max(0, state.breatherLeft - 1)
  };
}

export function startStackGame(rng = Math.random) {
  const s = { ...createStackGame(), status: 'playing' };
  const { block, nextBreather } = makeNextBlock(s, rng);
  return {
    ...s,
    currentBlock: block,
    lastKind: block.kind,
    breatherLeft: nextBreather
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
    currentBlock: { ...state.currentBlock, dropping: true, vy: state.currentBlock.lowGravity ? 110 : 240 }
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
    const varMod = block.variableSpeed ? (1 + Math.sin(swingPhase * 2.1) * 0.45) : 1.0;
    const diffMod = block.diff === 'tall' ? 1.12 : block.slippery ? 1.08 : 1.0;
    swingPhase += dt * state.swingSpeed * diffMod * varMod;
    const amp = Math.min(235, 160 + state.floors * 2.2);
    block.x = WORLD_W / 2 + Math.sin(swingPhase) * amp;
    return { ...state, swingPhase, currentBlock: block, cameraY, shakeTimer, flashAlpha, milestoneBanner, particles, floats, waves, bolts, fallingBlock };
  }

  const grav = block.lowGravity ? 980 : 2250;
  block.vy += grav * dt;
  block.y += block.vy * dt;

  const prevTop = state.tower.length === 0 ? null : state.tower[state.tower.length - 1];
  const landingY = prevTop ? prevTop.y - block.h : DESK_Y - block.h;
  const targetCenterX = prevTop ? prevTop.x : WORLD_W / 2;

  // Apply high-altitude side wind OR magnet auto-centering mid-air
  if (state.magnetActiveLeft > 0) {
    block.x += (targetCenterX - block.x) * Math.min(1, dt * 8.0);
  } else if (block.windDir !== 0) {
    block.x += block.windDir * 95 * dt;
  }

  if (block.y < landingY) {
    return { ...state, currentBlock: block, cameraY, shakeTimer, flashAlpha, milestoneBanner, particles, floats, waves, bolts, fallingBlock };
  }

  const magnetUsed = state.magnetActiveLeft > 0;
  let dx = block.x - targetCenterX;

  // Slippery Ultrawide Monitor mechanic: if landed off-center without magnet, it slides outward!
  if (block.slippery && !magnetUsed && Math.abs(dx) > PERFECT_TOLERANCE) {
    dx = dx * 1.48;
  }

  const supportFactor = block.diff === 'tall' ? 0.44 : block.slippery ? 0.42 : 0.55;
  const baseSafeOffset = prevTop
    ? Math.max(prevTop.w * supportFactor, 58)
    : 245;
  const maxSafeOffset = magnetUsed ? Math.max(baseSafeOffset * 1.9, 220) : baseSafeOffset;

  if (Math.abs(dx) > maxSafeOffset) {
    const dir = dx >= 0 ? 1 : -1;
    const reasonText = block.slippery ? '💥 下午茶托盘打滑翻车！' : '💥 重心歪了塌房！';
    return {
      ...state,
      status: 'lost',
      currentBlock: null,
      fallingBlock: {
        ...block,
        x: targetCenterX + dx,
        y: landingY,
        vx: dir * (block.slippery ? 320 : 230),
        vy: -200,
        rot: 0,
        vrot: dir * 8.5
      },
      cameraY,
      shakeTimer: 0.42,
      flashAlpha: 0.35,
      flashColor: '#ff3b30',
      milestoneBanner,
      particles: [...particles, ...makeBurst(block.x, landingY + block.h, '#ff3b30', 24, rng)],
      floats: [...floats, { x: block.x, y: landingY, text: reasonText, color: '#ff5c52', life: 1.25 }],
      waves,
      bolts
    };
  }

  const isPerfect = magnetUsed || Math.abs(dx) <= (prevTop ? PERFECT_TOLERANCE : 38);
  const snappedX = isPerfect ? targetCenterX : targetCenterX + dx;
  const landed = { kind: block.kind, label: block.label, x: snappedX, y: landingY, w: block.w, h: block.h, diff: block.diff };
  const nextTower = [...state.tower, landed];
  const floors = nextTower.length;
  const combo = isPerfect ? state.combo + 1 : 0;
  const maxCombo = Math.max(state.maxCombo, combo);
  const nextMagnetActive = magnetUsed ? state.magnetActiveLeft - 1 : 0;

  let magnetItems = state.magnetItems;
  if (isPerfect && combo > 0 && combo % 3 === 0) {
    magnetItems += 1;
  }

  const unlockedKindsThisRun = state.unlockedKindsThisRun.includes(block.kind)
    ? state.unlockedKindsThisRun
    : [...state.unlockedKindsThisRun, block.kind];

  const pts = Math.round((isPerfect ? 150 : 100) * block.scoreMult * (1 + Math.min(combo, 8) * 0.2));
  const nextTargetCam = Math.min(0, landingY - 760);

  let nextParticles = [...particles];
  let nextWaves = [...waves];
  let nextBolts = [...bolts];
  let nextBanner = milestoneBanner;
  let flashAlphaNext = isPerfect ? 0.16 : 0.06;
  let flashColorNext = magnetUsed ? '#00f5ff' : '#ff2bd6';
  let shakeNext = isPerfect ? 0.12 : 0.07;

  nextParticles.push(...makeBurst(snappedX, landingY + block.h, magnetUsed ? '#00f5ff' : isPerfect ? '#00f5ff' : '#ff2bd6', isPerfect ? 20 : 12, rng));
  if (isPerfect) {
    nextWaves.push({ x: snappedX, y: landingY + block.h, r: 18, maxR: 215, color: '#00f5ff', life: 0.42, maxLife: 0.42 });
  }

  // MILESTONE 5 / 11 / 18 / 26 / 35 / 45 / 56 / 68 / 82 / 100 SPECTACLE!
  const ms = MILESTONES[floors];
  if (ms) {
    magnetItems += 1;
    nextBanner = { title: ms.title, sub: ms.sub, color: ms.color, life: 3.0, maxLife: 3.0 };
    flashAlphaNext = floors >= 35 ? 0.48 : floors >= 11 ? 0.36 : 0.26;
    flashColorNext = ms.color;
    shakeNext = floors >= 18 ? 0.42 : 0.28;

    nextParticles.push(
      ...makeBurst(WORLD_W * 0.28, landingY - 80, '#ffe600', floors >= 35 ? 32 : 20, rng),
      ...makeBurst(WORLD_W * 0.72, landingY - 80, '#ff2bd6', floors >= 35 ? 32 : 20, rng),
      ...makeBurst(WORLD_W * 0.5, landingY - 140, '#00f5ff', floors >= 35 ? 36 : 22, rng)
    );
    nextWaves.push(
      { x: snappedX, y: landingY + block.h, r: 24, maxR: 440, color: ms.color, life: 0.72, maxLife: 0.72 },
      { x: snappedX, y: landingY + block.h, r: 10, maxR: 320, color: '#ffffff', life: 0.55, maxLife: 0.55 }
    );
    if (floors >= 11) {
      nextBolts.push(
        { x: snappedX - 48, topY: nextTargetCam, botY: landingY + block.h, color: '#00f5ff', life: 0.45, maxLife: 0.45 },
        { x: snappedX + 48, topY: nextTargetCam, botY: landingY + block.h, color: '#ff2bd6', life: 0.45, maxLife: 0.45 }
      );
    }
  }

  const floatText = magnetUsed
    ? `🧲 磁吸稳住! (剩${nextMagnetActive}次) +${pts}`
    : isPerfect
      ? (combo >= 3 ? `⚡ PERFECT ×${combo}! +${pts}` : `✓ PERFECT! +${pts}`)
      : block.slippery
        ? `🧁 托盘端稳了! +${pts}`
        : block.diff === 'tall'
          ? `🧋 巨无霸珍奶稳住 ×2! +${pts}`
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
    // Gentle speed ramp capped so 100F stays skill-playable!
    swingSpeed: Math.min(3.45, 1.85 + Math.sqrt(floors) * 0.16),
    magnetItems,
    magnetActiveLeft: nextMagnetActive,
    milestoneBanner: nextBanner,
    unlockedKindsThisRun,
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

  const { block: nextBlock, nextBreather } = makeNextBlock(nextStateBase, rng);
  return {
    ...nextStateBase,
    currentBlock: nextBlock,
    lastKind: nextBlock.kind,
    breatherLeft: nextBreather
  };
}
