// Pure game engine for 《最后 1% 电量求生》
// Zero DOM dependencies — 100% unit-testable and offline-safe.

export const INITIAL_TIME_SEC = 45.0;

export const MISSIONS = [
  {
    id: 'metro_qr',
    step: 1,
    title: '亮出乘车码出站',
    shortTitle: '出站乘车码',
    rewardSec: 5.0,
    hint: '长按下方二维码过闸机（1.2秒）'
  },
  {
    id: 'ride_location',
    step: 2,
    title: '给司机发准确出口',
    shortTitle: '发定位上车',
    rewardSec: 5.0,
    correctExit: 'B2口 · 24h便利店门口',
    exits: [
      'A1口 · 施工围挡（封路）',
      'B2口 · 24h便利店门口',
      'C3口 · 地下停车场（没信号）'
    ],
    hint: '司机在地面便利店等你，别选错口！'
  },
  {
    id: 'plate_confirm',
    step: 3,
    title: '核对车牌尾号上车',
    shortTitle: '核对车牌号',
    rewardSec: 0,
    hint: '记住刚才闪过的车牌后 3 位数字并输入'
  }
];

export const POPUP_TYPES = [
  {
    id: 'shake_ad',
    badge: '广告',
    title: '摇一摇领取 88 元出行神券',
    body: '点击即可跳转第三方商城（极度耗电）',
    trapLabel: '立即领取 88 元',
    safeLabel: '跳过 ×',
    trapPenaltySec: 8.0,
    safeBonusSec: 1.5,
    deathReason: '被“摇一摇开屏广告”直接带走'
  },
  {
    id: 'os_update',
    badge: '系统提示',
    title: '系统更新已准备就绪',
    body: '是否立即重启安装新版系统？',
    trapLabel: '立即重启安装',
    safeLabel: '稍后',
    trapPenaltySec: 15.0,
    safeBonusSec: 1.0,
    deathReason: '手滑点了“立即重启系统更新”'
  },
  {
    id: 'boss_voice',
    badge: '工作消息',
    title: '王总发来 59" 语音',
    body: '“还没睡吧？明早那个方案你再顺手改三版…”',
    trapLabel: '外放收听 59"',
    safeLabel: '装死划掉 ×',
    trapPenaltySec: 6.5,
    safeBonusSec: 1.5,
    deathReason: '死在老板半夜 59 秒语音里'
  },
  {
    id: 'bargain_popup',
    badge: '好友助力',
    title: '就差 0.01% 提现 500 元！',
    body: '帮好友点一下，马上就能领现金',
    trapLabel: '帮 TA 砍一刀',
    safeLabel: '残忍拒绝 ×',
    trapPenaltySec: 7.5,
    safeBonusSec: 1.5,
    deathReason: '帮人砍一刀砍光了最后 1% 电'
  }
];

export function generatePlate(rng = Math.random) {
  const prefixes = ['沪A·D', '京B·F', '粤B·D', '浙A·D', '川A·D'];
  const prefix = prefixes[Math.floor(rng() * prefixes.length)];
  const d1 = Math.floor(rng() * 10);
  const d2 = Math.floor(rng() * 10);
  const d3 = Math.floor(rng() * 10);
  const tail3 = `${d1}${d2}${d3}`;
  const mid = Math.floor(rng() * 90 + 10);
  return {
    full: `${prefix}${mid}${tail3}`,
    tail3
  };
}

export function createBatteryGame(rng = Math.random) {
  const plate = generatePlate(rng);
  return {
    status: 'idle', // 'idle' | 'playing' | 'won' | 'lost'
    timeLeft: INITIAL_TIME_SEC,
    elapsed: 0,
    missionIndex: 0, // 0, 1, 2
    completedMissions: 0,
    activePopup: null,
    popupsDodged: 0,
    trapHits: 0,
    lastTrapReason: null,
    plate,
    plateInput: '',
    wrongExitCount: 0,
    nextPopupIn: 7.5,
    popupSeq: 0,
    maxPopups: 3
  };
}

export function startGame(state) {
  return {
    ...state,
    status: 'playing'
  };
}

export function tickGame(state, dtSec, rng = Math.random) {
  if (state.status !== 'playing') return state;
  const nextTime = Math.max(0, +(state.timeLeft - dtSec).toFixed(2));
  const nextElapsed = +(state.elapsed + dtSec).toFixed(2);

  if (nextTime <= 0) {
    return {
      ...state,
      timeLeft: 0,
      elapsed: nextElapsed,
      status: 'lost',
      activePopup: null
    };
  }

  let activePopup = state.activePopup;
  let nextPopupIn = state.nextPopupIn - dtSec;
  let popupSeq = state.popupSeq;

  if (!activePopup && nextPopupIn <= 0 && popupSeq < (state.maxPopups ?? 3)) {
    const template = POPUP_TYPES[popupSeq % POPUP_TYPES.length];
    const corner = Math.floor(rng() * 4); // 0: TL, 1: TR, 2: BL, 3: BR
    activePopup = { ...template, corner };
    popupSeq += 1;
    nextPopupIn = 11.5 + rng() * 3.0;
  }

  return {
    ...state,
    timeLeft: nextTime,
    elapsed: nextElapsed,
    activePopup,
    nextPopupIn,
    popupSeq
  };
}

export function resolvePopup(state, choice) {
  if (state.status !== 'playing' || !state.activePopup) return state;
  const popup = state.activePopup;
  if (choice === 'safe') {
    const timeLeft = Math.min(INITIAL_TIME_SEC, +(state.timeLeft + popup.safeBonusSec).toFixed(2));
    return {
      ...state,
      timeLeft,
      activePopup: null,
      popupsDodged: state.popupsDodged + 1
    };
  }
  // choice === 'trap'
  const timeLeft = Math.max(0, +(state.timeLeft - popup.trapPenaltySec).toFixed(2));
  const lost = timeLeft <= 0;
  return {
    ...state,
    timeLeft,
    activePopup: null,
    trapHits: state.trapHits + 1,
    lastTrapReason: popup.deathReason,
    status: lost ? 'lost' : 'playing'
  };
}

export function completeMetroMission(state) {
  if (state.status !== 'playing' || state.missionIndex !== 0 || state.activePopup) return state;
  return {
    ...state,
    missionIndex: 1,
    completedMissions: 1,
    timeLeft: Math.min(INITIAL_TIME_SEC, +(state.timeLeft + MISSIONS[0].rewardSec).toFixed(2))
  };
}

export function chooseRideExit(state, exitLabel) {
  if (state.status !== 'playing' || state.missionIndex !== 1 || state.activePopup) return state;
  if (exitLabel === MISSIONS[1].correctExit) {
    return {
      ...state,
      missionIndex: 2,
      completedMissions: 2,
      timeLeft: Math.min(INITIAL_TIME_SEC, +(state.timeLeft + MISSIONS[1].rewardSec).toFixed(2))
    };
  }
  const timeLeft = Math.max(0, +(state.timeLeft - 4.0).toFixed(2));
  return {
    ...state,
    timeLeft,
    wrongExitCount: state.wrongExitCount + 1,
    lastTrapReason: '走错地铁出口绕路耗光了电',
    status: timeLeft <= 0 ? 'lost' : 'playing'
  };
}

export function inputPlateDigit(state, digit) {
  if (state.status !== 'playing' || state.missionIndex !== 2 || state.activePopup) return state;
  if (digit === 'BACK') {
    return { ...state, plateInput: state.plateInput.slice(0, -1) };
  }
  if (state.plateInput.length >= 3) return state;
  const nextInput = state.plateInput + String(digit);
  if (nextInput.length < 3) {
    return { ...state, plateInput: nextInput };
  }
  if (nextInput === state.plate.tail3) {
    return {
      ...state,
      plateInput: nextInput,
      completedMissions: 3,
      status: 'won'
    };
  }
  const timeLeft = Math.max(0, +(state.timeLeft - 3.5).toFixed(2));
  return {
    ...state,
    plateInput: '',
    timeLeft,
    lastTrapReason: '车牌输错两次，手机当场黑屏',
    status: timeLeft <= 0 ? 'lost' : 'playing'
  };
}

export function evaluateBatteryResult(state) {
  if (state.status === 'won') {
    if (state.trapHits === 0 && state.timeLeft >= 18) {
      return {
        rank: '1% 电量战神',
        badge: 'S 级逃生',
        summary: `还剩 ${state.timeLeft.toFixed(1)} 秒丝滑上车，一个广告没点错！`
      };
    }
    if (state.timeLeft <= 6) {
      return {
        rank: '极限压哨人',
        badge: 'A+ 惊险',
        summary: `只剩 ${state.timeLeft.toFixed(1)} 秒踩线关车门，差一眨眼就失联。`
      };
    }
    return {
      rank: '反广告老手',
      badge: 'A 级逃生',
      summary: `躲掉 ${state.popupsDodged} 个流氓弹窗，顺利坐上网约车。`
    };
  }
  return {
    rank: '深夜失联人',
    badge: '已关机',
    summary: state.lastTrapReason || '在地铁口看着 1% 彻底黑屏，只能找便利店借充电宝。'
  };
}
