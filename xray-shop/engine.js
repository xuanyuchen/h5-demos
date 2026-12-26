// Pure 60fps V2 Replayable Engine for 《网红店 X 光透视：暗访查封》
// Supports: Black Shop vs Good Shop verdicts, 9 randomized transparent prop patches,
// scurrying hamster target on Shop #3+, 25s raid timer, streaks & inspector career rank.

export const WORLD_W = 720;
export const WORLD_H = 1280;
export const LENS_RADIUS = 126;
export const RAID_TIME_SEC = 25.0;

export const SHOP_NAMES = [
  '森系手作轻食馆',
  '初见·慢炖鲜汤屋',
  '云朵法式早午餐',
  '匠心古法私房面',
  '街角元气茶饮社',
  '深夜治愈食堂',
  '原木风精品咖啡馆',
  '网红现熬糖水铺'
];

export const BAD_PROPS = [
  { id: 'pouch', title: '剪刀剪料理包', zone: 'counter', w: 122, h: 122 },
  { id: 'signboard', title: '4店共用幽灵牌', zone: 'wall', w: 126, h: 146 },
  { id: 'hamster', title: '仓鼠主厨偷吃', zone: 'counter', w: 112, h: 138, mobile: true },
  { id: 'boba', title: '打翻珍珠奶茶', zone: 'floor', w: 138, h: 96 },
  { id: 'cardboard', title: '三无批发纸箱', zone: 'floor', w: 142, h: 122 },
  { id: 'powder', title: '神秘工业白粉桶', zone: 'counter', w: 112, h: 136 }
];

export const GOOD_PROPS = [
  { id: 'veggies', title: '新鲜有机蔬果篮', zone: 'counter', w: 132, h: 122 },
  { id: 'souppot', title: '现熬真材高汤锅', zone: 'counter', w: 136, h: 132 },
  { id: 'sanitizer', title: '闪亮洁净消毒柜', zone: 'floor', w: 138, h: 138 }
];

// Realistic anchor slots matching trendy_cafe_top_layer layout (720 x 1280)
export const ANCHORS = {
  wall: [
    { x: 205, y: 265 },
    { x: 360, y: 255 },
    { x: 525, y: 268 }
  ],
  counter: [
    { x: 165, y: 615 },
    { x: 360, y: 635 },
    { x: 555, y: 620 }
  ],
  floor: [
    { x: 180, y: 1035 },
    { x: 365, y: 1050 },
    { x: 550, y: 1030 }
  ]
};

export const INSPECTOR_RANKS = [
  { minShops: 0, title: 'Lv.1 实习探店员' },
  { minShops: 3, title: 'Lv.2 暗访专员' },
  { minShops: 8, title: 'Lv.3 铁面督察' },
  { minShops: 15, title: 'Lv.4 全城食安战神' }
];

export function getInspectorRank(clearedShops) {
  let idx = 0;
  for (let i = 0; i < INSPECTOR_RANKS.length; i++) {
    if (clearedShops >= INSPECTOR_RANKS[i].minShops) idx = i;
  }
  const cur = INSPECTOR_RANKS[idx];
  const next = INSPECTOR_RANKS[idx + 1] || null;
  const pct = next
    ? Math.min(100, Math.round(((clearedShops - cur.minShops) / (next.minShops - cur.minShops)) * 100))
    : 100;
  return {
    title: cur.title,
    nextTitle: next ? next.title : null,
    needed: next ? Math.max(0, next.minShops - clearedShops) : 0,
    pct
  };
}

function shuffle(arr, rng = Math.random) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateShopRound(roundNum = 1, rng = Math.random) {
  // Round 1 is always a Black Shop for immediate confidence; Round 2+ has ~32% Good Shop twist!
  const isGoodShop = roundNum >= 2 && rng() < 0.32;
  const shopName = SHOP_NAMES[(roundNum - 1 + Math.floor(rng() * SHOP_NAMES.length)) % SHOP_NAMES.length];

  const usedSlots = { wall: 0, counter: 0, floor: 0 };
  const shuffledAnchors = {
    wall: shuffle(ANCHORS.wall, rng),
    counter: shuffle(ANCHORS.counter, rng),
    floor: shuffle(ANCHORS.floor, rng)
  };

  let chosenDefs;
  if (isGoodShop) {
    chosenDefs = [...GOOD_PROPS];
  } else {
    const count = roundNum >= 4 ? 4 : 3;
    chosenDefs = shuffle(BAD_PROPS, rng).slice(0, count);
  }

  const items = chosenDefs.map(def => {
    const zoneList = shuffledAnchors[def.zone];
    const slot = zoneList[usedSlots[def.zone] % zoneList.length];
    usedSlots[def.zone] += 1;
    const canMove = Boolean(def.mobile && roundNum >= 3);
    return {
      ...def,
      isBad: !isGoodShop,
      x: slot.x,
      y: slot.y,
      baseX: slot.x,
      vx: canMove ? 115 : 0,
      captured: false
    };
  });

  return {
    status: 'playing', // 'idle' | 'playing' | 'resolved'
    roundNum,
    shopName,
    isGoodShop,
    items,
    lensX: 360,
    lensY: 635,
    hoveredId: null,
    timeLeft: RAID_TIME_SEC,
    verdict: null, // 'seal' | 'medal' | 'timeout'
    verdictCorrect: false,
    verdictGrade: '',
    verdictHeadline: '',
    stampText: '',
    stampColor: '#dc2626',
    stampScale: 0,
    revealProgress: 0,
    shakeTimer: 0,
    flashAlpha: 0,
    particles: [],
    floats: []
  };
}

export function createIdleXray() {
  return {
    ...generateShopRound(1),
    status: 'idle'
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
  if (state.status !== 'playing') return state;
  const lensX = Math.max(40, Math.min(WORLD_W - 40, wx));
  const lensY = Math.max(110, Math.min(WORLD_H - 110, wy));

  let hoveredId = null;
  for (const item of state.items) {
    if (item.captured) continue;
    if (Math.hypot(lensX - item.x, lensY - item.y) <= 95) {
      hoveredId = item.id;
      break;
    }
  }
  return { ...state, lensX, lensY, hoveredId };
}

export function captureAtLens(state, rng = Math.random) {
  if (state.status !== 'playing') return state;
  const target = state.items.find(
    it => !it.captured && Math.hypot(state.lensX - it.x, state.lensY - it.y) <= 95
  );
  if (!target) return state;

  const items = state.items.map(it => it.id === target.id ? { ...it, captured: true, vx: 0 } : it);
  const capturedCount = items.filter(it => it.captured).length;
  const tag = target.isBad ? `📸 抓拍黑料 (${capturedCount}/${items.length})` : `✨ 核实真材实料 (${capturedCount}/${items.length})`;
  const color = target.isBad ? '#ffe600' : '#30d158';

  return {
    ...state,
    items,
    hoveredId: null,
    flashAlpha: 0.38,
    shakeTimer: 0.14,
    particles: [...state.particles, ...makeBurst(target.x, target.y, color, 20, rng)],
    floats: [...state.floats, { x: target.x, y: target.y - 36, text: `${tag} · ${target.title}`, color, life: 1.4 }]
  };
}

export function submitVerdict(state, choice, rng = Math.random) {
  // choice: 'seal' | 'medal'
  if (state.status !== 'playing') return state;
  const capturedCount = state.items.filter(it => it.captured).length;

  let correct = false;
  let headline = '';
  let stampText = '';
  let stampColor = '#dc2626';

  if (choice === 'seal') {
    if (!state.isGoodShop && capturedCount >= 2) {
      correct = true;
      headline = `铁证如山！成功查封黑心店「${state.shopName}」！`;
      stampText = '依法查封';
      stampColor = '#dc2626';
    } else if (!state.isGoodShop && capturedCount < 2) {
      correct = false;
      headline = `证据不足（仅拍到 ${capturedCount} 处）就被商家反诉，下次先多拍几处铁证！`;
      stampText = '证据不足';
      stampColor = '#f59e0b';
    } else {
      correct = false;
      headline = `大乌龙！误封良心好店「${state.shopName}」，网友骂上热搜！`;
      stampText = '误封好店';
      stampColor = '#ef4444';
    }
  } else {
    // choice === 'medal'
    if (state.isGoodShop && capturedCount >= 2) {
      correct = true;
      headline = `慧眼识珠！为真材实料好店「${state.shopName}」颁发良心金牌！`;
      stampText = '良心好店';
      stampColor = '#16a34a';
    } else if (state.isGoodShop && capturedCount < 2) {
      correct = false;
      headline = `还没仔细查验后厨（仅查 ${capturedCount} 处）就乱发金牌，被质疑收广告费！`;
      stampText = '查验草率';
      stampColor = '#f59e0b';
    } else {
      correct = false;
      headline = `翻车啦！把黑心料理包店评成金牌店，全网群嘲！`;
      stampText = '暗访翻车';
      stampColor = '#ef4444';
    }
  }

  const grade = !correct ? 'C' : state.timeLeft >= 13 && capturedCount === state.items.length ? 'S' : 'A';

  return {
    ...state,
    status: 'resolved',
    verdict: choice,
    verdictCorrect: correct,
    verdictGrade: grade,
    verdictHeadline: headline,
    stampText,
    stampColor,
    stampScale: 2.6,
    shakeTimer: 0.4,
    flashAlpha: 0.45,
    particles: [
      ...state.particles,
      ...makeBurst(WORLD_W / 2, WORLD_H * 0.46, stampColor, 34, rng),
      ...makeBurst(WORLD_W / 2, WORLD_H * 0.46, '#ffe600', 22, rng)
    ]
  };
}

export function stepXrayGame(state, dt) {
  const shakeTimer = Math.max(0, state.shakeTimer - dt);
  const flashAlpha = Math.max(0, state.flashAlpha - dt * 1.4);
  const stampScale = state.stampScale > 1 ? Math.max(1, state.stampScale - dt * 6.5) : state.stampScale;
  const revealProgress = state.status === 'resolved'
    ? Math.min(1, state.revealProgress + dt * 2.0)
    : state.revealProgress;

  const particles = state.particles
    .map(p => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, vy: p.vy + 260 * dt, life: p.life - dt }))
    .filter(p => p.life > 0);
  const floats = state.floats
    .map(f => ({ ...f, y: f.y - 36 * dt, life: f.life - dt }))
    .filter(f => f.life > 0);

  if (state.status !== 'playing') {
    return { ...state, shakeTimer, flashAlpha, stampScale, revealProgress, particles, floats };
  }

  const timeLeft = Math.max(0, +(state.timeLeft - dt).toFixed(2));
  if (timeLeft <= 0) {
    return {
      ...state,
      timeLeft: 0,
      status: 'resolved',
      verdict: 'timeout',
      verdictCorrect: false,
      verdictGrade: 'C',
      verdictHeadline: '暗访超时！老板警觉拉下卷帘门跑路了！',
      stampText: '暗访超时',
      stampColor: '#f59e0b',
      stampScale: 2.4,
      shakeTimer: 0.35,
      flashAlpha: 0.35,
      revealProgress,
      particles,
      floats
    };
  }

  // Move scurrying hamster back & forth across counter on Round 3+!
  const items = state.items.map(it => {
    if (!it.vx || it.captured) return it;
    let nx = it.x + it.vx * dt;
    let vx = it.vx;
    if (nx > WORLD_W - 110) { nx = WORLD_W - 110; vx = -Math.abs(vx); }
    if (nx < 110) { nx = 110; vx = Math.abs(vx); }
    return { ...it, x: nx, vx };
  });

  return { ...state, timeLeft, items, shakeTimer, flashAlpha, stampScale, revealProgress, particles, floats };
}
