// Pure 60fps game engine for 《网红店 X 光透视：暗访查封》
// Logical world: 720 x 1280 (exact match to surface.jpg & truth.jpg).

export const WORLD_W = 720;
export const WORLD_H = 1280;
export const LENS_RADIUS = 124;

export const CLUES = [
  {
    id: 'five_signs',
    title: '5 店共用幽灵招牌',
    desc: '一间小作坊同时挂披萨/汉堡/拉面/奶茶/寿司 5 家外卖店！',
    x: 360,
    y: 260,
    r: 135
  },
  {
    id: 'hamster_micro',
    title: '绿光微波炉 + 仓鼠主厨',
    desc: '号称“现炒手作”，后厨全靠微波炉叮，仓鼠都在帮忙看火！',
    x: 315,
    y: 625,
    r: 130
  },
  {
    id: 'pouch_scissors',
    title: '剪刀狂剪预制料理包',
    desc: '标价 58 元精品盖饭，实拍剪刀剪开 4 块钱铝箔料理包！',
    x: 575,
    y: 645,
    r: 115
  },
  {
    id: 'spilled_boba',
    title: '满地打翻奶茶 + 囤货箱',
    desc: '柜台下面塞满三无批发箱，地板上还躺着打翻的珍珠奶茶！',
    x: 245,
    y: 1145,
    r: 120
  }
];

export function createXrayGame() {
  return {
    status: 'idle', // 'idle' | 'scanning' | 'ready_to_seal' | 'sealed'
    lensX: 360,
    lensY: 640,
    foundIds: [],
    hoveredClueId: null,
    elapsed: 0,
    stampScale: 0,
    shakeTimer: 0,
    flashAlpha: 0,
    particles: [],
    floats: [],
    revealProgress: 0 // 0 -> 1 full reveal after sealing
  };
}

export function startXrayGame() {
  return {
    ...createXrayGame(),
    status: 'scanning'
  };
}

function makeBurst(x, y, color, count = 20, rng = Math.random) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.4;
    const spd = 100 + rng() * 240;
    out.push({
      x, y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: 5 + rng() * 7,
      color,
      life: 0.65 + rng() * 0.3,
      maxLife: 0.95
    });
  }
  return out;
}

export function moveLens(state, wx, wy) {
  if (state.status !== 'scanning' && state.status !== 'ready_to_seal') return state;
  const lensX = Math.max(40, Math.min(WORLD_W - 40, wx));
  const lensY = Math.max(110, Math.min(WORLD_H - 90, wy));

  let hoveredClueId = null;
  for (const c of CLUES) {
    if (state.foundIds.includes(c.id)) continue;
    if (Math.hypot(lensX - c.x, lensY - c.y) <= c.r) {
      hoveredClueId = c.id;
      break;
    }
  }
  return { ...state, lensX, lensY, hoveredClueId };
}

export function captureClueAtLens(state, rng = Math.random) {
  if (state.status !== 'scanning') return state;
  const target = CLUES.find(
    c => !state.foundIds.includes(c.id) && Math.hypot(state.lensX - c.x, state.lensY - c.y) <= c.r
  );
  if (!target) return state;

  const foundIds = [...state.foundIds, target.id];
  const allFound = foundIds.length === CLUES.length;

  return {
    ...state,
    foundIds,
    hoveredClueId: null,
    status: allFound ? 'ready_to_seal' : 'scanning',
    flashAlpha: 0.45,
    shakeTimer: 0.16,
    particles: [...state.particles, ...makeBurst(target.x, target.y, '#38bdf8', 22, rng)],
    floats: [
      ...state.floats,
      { x: target.x, y: target.y - 30, text: `📸 铁证 ${foundIds.length}/4 · ${target.title}`, color: '#ffe600', life: 1.5 }
    ]
  };
}

export function slamSealStamp(state, rng = Math.random) {
  if (state.status !== 'ready_to_seal') return state;
  return {
    ...state,
    status: 'sealed',
    stampScale: 2.8,
    shakeTimer: 0.45,
    flashAlpha: 0.5,
    particles: [
      ...state.particles,
      ...makeBurst(WORLD_W / 2, WORLD_H * 0.48, '#ef4444', 36, rng),
      ...makeBurst(WORLD_W / 2, WORLD_H * 0.48, '#ffe600', 22, rng)
    ],
    floats: [
      ...state.floats,
      { x: WORLD_W / 2, y: WORLD_H * 0.34, text: '🔨 证据确凿，当场查封！', color: '#ffe600', life: 1.6 }
    ]
  };
}

export function stepXrayGame(state, dt) {
  const elapsed = state.status === 'scanning' ? +(state.elapsed + dt).toFixed(2) : state.elapsed;
  const shakeTimer = Math.max(0, state.shakeTimer - dt);
  const flashAlpha = Math.max(0, state.flashAlpha - dt * 1.4);
  const stampScale = state.stampScale > 1 ? Math.max(1, state.stampScale - dt * 6.5) : state.stampScale;
  const revealProgress = state.status === 'sealed'
    ? Math.min(1, state.revealProgress + dt * 1.8)
    : state.revealProgress;

  const particles = state.particles
    .map(p => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, vy: p.vy + 260 * dt, life: p.life - dt }))
    .filter(p => p.life > 0);

  const floats = state.floats
    .map(f => ({ ...f, y: f.y - 36 * dt, life: f.life - dt }))
    .filter(f => f.life > 0);

  return {
    ...state,
    elapsed,
    shakeTimer,
    flashAlpha,
    stampScale,
    revealProgress,
    particles,
    floats
  };
}
