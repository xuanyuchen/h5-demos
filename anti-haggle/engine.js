// Pure game engine for 《二手出闲置：防砍价实战》
// Zero DOM dependencies — 100% unit-testable and offline-safe.

export const INITIAL_BP = 85;
export const MAX_BP = 180;

export const ITEMS = [
  {
    id: 'handheld',
    name: '九成新 OLED 掌机（箱说全）',
    listPrice: 1500,
    floorPrice: 1350,
    tag: '数码闲置'
  },
  {
    id: 'headphone',
    name: '几乎全新头戴降噪耳机',
    listPrice: 999,
    floorPrice: 880,
    tag: '影音数码'
  },
  {
    id: 'figure',
    name: '绝版隐藏款潮玩手办',
    listPrice: 680,
    floorPrice: 600,
    tag: '潮玩收藏'
  }
];

export function buildBuyers(item) {
  const low1 = Math.round(item.listPrice * 0.15);
  const low2 = Math.round(item.listPrice * 0.3);
  const low3 = Math.round(item.listPrice * 0.55);
  const fair = Math.round(item.listPrice * 0.94);

  return [
    {
      id: 'student_lowball',
      name: '热心大学生小王',
      avatar: '🎓',
      isRealBuyer: false,
      opening: `哥，我是大学生，生活费紧，${item.listPrice} 的东西 ${low1} 包邮卖我呗，我诚心要。`,
      initialOffer: low1,
      choices: [
        {
          id: 'polite',
          label: '礼貌拒绝：不好意思最低不刀',
          replyText: '不好意思同学，标价已经是最低了，不接大刀哈。',
          buyerFollowup: `切，真小气，你不卖给大学生以后肯定卖不出去！${low1 + 20} 最后一次机会！`,
          bpDelta: 35,
          outcome: 'next',
          blocked: false
        },
        {
          id: 'sarcastic',
          label: '阴阳反杀：那你把生活费转我',
          replyText: `巧了，我也是大学生，你转我 ${low1} 我把链接发你看看行不行？`,
          buyerFollowup: '你这人怎么这样说话呢！已拉黑！（对方气跑了）',
          bpDelta: -10,
          outcome: 'next',
          blocked: true
        },
        {
          id: 'nonsense',
          label: '已读乱回：收到，明天去爬山',
          replyText: '收到，不过明天预报有雨，建议带把伞。',
          buyerFollowup: '？？你有病吧（对方沉默退出聊天）',
          bpDelta: -5,
          outcome: 'next',
          blocked: true
        },
        {
          id: 'raise',
          label: '反手加价：大学生专享 2800',
          replyText: `看你是学生，给你走个校园专享价 ${item.listPrice + 800}，运费到付。`,
          buyerFollowup: '神经病吧，举报了！（对方秒退）',
          bpDelta: -8,
          outcome: 'next',
          blocked: true
        }
      ]
    },
    {
      id: 'guilt_trip',
      name: '省钱宝妈圆圆',
      avatar: '🍼',
      isRealBuyer: false,
      opening: `刚交完房租手头紧，我家孩子考了满分特别想要这个，${low2} 顺丰包邮今天发吧，就当做好事了。`,
      initialOffer: low2,
      choices: [
        {
          id: 'polite',
          label: '礼貌解释：实在亏太多出不了',
          replyText: '抱歉哈，这个价连原价三折都不到，真的出不了。',
          buyerFollowup: '做人别这么计较，孩子都等着呢，我加 10 块你发了吧！（狂发 10 条语音）',
          bpDelta: 40,
          outcome: 'next',
          blocked: false
        },
        {
          id: 'sarcastic',
          label: '魔法对轰：我娃也想买新的',
          replyText: `真巧，我卖它也是为了给我家娃交学费，您加 500 资助一下呗？`,
          buyerFollowup: '没素质！不买了！（对方火速撤退）',
          bpDelta: -12,
          outcome: 'next',
          blocked: true
        },
        {
          id: 'nonsense',
          label: '已读乱回：恭喜满分，再考一次',
          replyText: '恭喜孩子考满分，建议趁热打铁再做两套卷子。',
          buyerFollowup: '……（对方已关闭会话）',
          bpDelta: -8,
          outcome: 'next',
          blocked: true
        },
        {
          id: 'block',
          label: '懒得废话：直接拉黑下一位',
          replyText: '（已将对方加入黑名单，世界清静了）',
          buyerFollowup: '对方无法再给你发消息。',
          bpDelta: -5,
          outcome: 'next',
          blocked: true
        }
      ]
    },
    {
      id: 'fake_expert',
      name: '懂王回收老张',
      avatar: '🕶️',
      isRealBuyer: false,
      opening: `我看你这成色也就战损版，全新才卖 ${item.listPrice + 50}。这样，${low3} 我拍了，到手有划痕你再退我 200 运费。`,
      initialOffer: low3,
      choices: [
        {
          id: 'polite',
          label: '认真自证：我这是九五新箱说全',
          replyText: '我买了才两个月一直戴壳，发票和包装盒都在，真不是战损版。',
          buyerFollowup: '行吧那你先发顺丰到付，我收到满意再确认收货，不满意你包来回运费。',
          bpDelta: 45,
          outcome: 'next',
          blocked: false
        },
        {
          id: 'sarcastic',
          label: '精准拆穿：你卖我 10 个全新的',
          replyText: `全新才 ${item.listPrice + 50}？你发链接我直接找你进货 10 台！`,
          buyerFollowup: '爱卖不卖，等着砸手里吧！（对方灰溜溜跑了）',
          bpDelta: -10,
          outcome: 'next',
          blocked: true
        },
        {
          id: 'nonsense',
          label: '已读乱回：确实，刚从叙利亚寄回',
          replyText: '眼光真毒，这是刚从叙利亚防空洞挖出来的，加价 300 附赠泥土。',
          buyerFollowup: '？（对方退出聊天）',
          bpDelta: -8,
          outcome: 'next',
          blocked: true
        },
        {
          id: 'block',
          label: '防到手刀：秒拉黑保平安',
          replyText: '（识别到高危“到手刀”特征，已秒拉黑）',
          buyerFollowup: '成功规避一场 7 天无理由纠纷。',
          bpDelta: -6,
          outcome: 'next',
          blocked: true
        }
      ]
    },
    {
      id: 'real_buyer',
      name: '实诚买家陈先生',
      avatar: '🙂',
      isRealBuyer: true,
      opening: `你好，看实拍图成色保存得挺好的。请问功能都正常、无拆修吧？如果 ${fair} 顺丰到付可以的话，我现在直接拍下。`,
      initialOffer: fair,
      choices: [
        {
          id: 'accept_polite',
          label: '爽快成交：无拆修，改价您拍',
          replyText: `功能全正常无拆修，箱说全。${fair} 顺丰到付可以，我改价了您拍吧，今天发！`,
          buyerFollowup: `已拍下付款 ¥${fair}！谢谢，包装麻烦多裹点泡泡纸~`,
          bpDelta: -20,
          outcome: 'sold',
          soldPrice: fair,
          blocked: false
        },
        {
          id: 'sarcastic',
          label: '杀红眼误伤：怎么你也来砍价？',
          replyText: '又来砍价的？差这几十块去买新的行不行，别来烦我！',
          buyerFollowup: '不好意思打扰了，我就正常问一句…那我看看别家吧。',
          bpDelta: 25,
          outcome: 'scared_real',
          blocked: false
        },
        {
          id: 'nonsense',
          label: '惯性已读乱回：天气不错吃了吗',
          replyText: '今天天气不错，中午打算吃黄焖鸡米饭。',
          buyerFollowup: '……卖家是不是机器人啊，算了不买了。',
          bpDelta: 15,
          outcome: 'scared_real',
          blocked: false
        },
        {
          id: 'raise',
          label: '反手加价：刚涨价了 2000 不刀',
          replyText: `抱歉刚决定涨价到 ${item.listPrice + 500}，爱买不买。`,
          buyerFollowup: '行吧，祝早出。（唯一真买家走了）',
          bpDelta: 20,
          outcome: 'scared_real',
          blocked: false
        }
      ]
    }
  ];
}

export function createHaggleGame(itemId = 'handheld') {
  const item = ITEMS.find(i => i.id === itemId) || ITEMS[0];
  const buyers = buildBuyers(item);
  return {
    status: 'playing', // 'playing' | 'won' | 'lost_bp' | 'lost_scared'
    item,
    buyers,
    buyerIndex: 0,
    bp: INITIAL_BP,
    peakBp: INITIAL_BP,
    weirdosHandled: 0,
    soldPrice: 0,
    chatLog: [
      {
        side: 'buyer',
        sender: buyers[0].name,
        avatar: buyers[0].avatar,
        text: buyers[0].opening
      }
    ],
    awaitingNext: false
  };
}

export function pickReply(state, choiceId) {
  if (state.status !== 'playing' || state.awaitingNext) return state;
  const buyer = state.buyers[state.buyerIndex];
  const choice = buyer.choices.find(c => c.id === choiceId);
  if (!choice) return state;

  const nextBp = Math.max(65, Math.min(MAX_BP, state.bp + choice.bpDelta));
  const peakBp = Math.max(state.peakBp, nextBp);
  const weirdosHandled = state.weirdosHandled + (!buyer.isRealBuyer && choice.blocked ? 1 : 0);

  const nextLog = [
    ...state.chatLog,
    { side: 'me', sender: '我（卖家）', text: choice.replyText },
    { side: 'buyer', sender: buyer.name, avatar: buyer.avatar, text: choice.buyerFollowup }
  ];

  if (nextBp >= MAX_BP) {
    return {
      ...state,
      bp: MAX_BP,
      peakBp: MAX_BP,
      weirdosHandled,
      chatLog: nextLog,
      status: 'lost_bp',
      awaitingNext: false
    };
  }

  if (choice.outcome === 'sold') {
    return {
      ...state,
      bp: nextBp,
      peakBp,
      weirdosHandled,
      soldPrice: choice.soldPrice,
      chatLog: nextLog,
      status: 'won',
      awaitingNext: false
    };
  }

  if (choice.outcome === 'scared_real') {
    return {
      ...state,
      bp: nextBp,
      peakBp,
      weirdosHandled,
      chatLog: nextLog,
      status: 'lost_scared',
      awaitingNext: false
    };
  }

  return {
    ...state,
    bp: nextBp,
    peakBp,
    weirdosHandled,
    chatLog: nextLog,
    awaitingNext: true
  };
}

export function advanceToNextBuyer(state) {
  if (state.status !== 'playing' || !state.awaitingNext) return state;
  const nextIndex = state.buyerIndex + 1;
  if (nextIndex >= state.buyers.length) return state;
  const nextBuyer = state.buyers[nextIndex];
  return {
    ...state,
    buyerIndex: nextIndex,
    awaitingNext: false,
    chatLog: [
      {
        side: 'buyer',
        sender: nextBuyer.name,
        avatar: nextBuyer.avatar,
        text: nextBuyer.opening
      }
    ]
  };
}

export function evaluateHaggleResult(state) {
  if (state.status === 'won') {
    if (state.weirdosHandled === 3 && state.peakBp <= 105) {
      return {
        rank: '出物老狐狸 · S 级',
        badge: '完美成交',
        summary: `击退全部 3 位奇葩买家且血压稳如老狗，最终 ¥${state.soldPrice} 顺利出手！`
      };
    }
    return {
      rank: '赛博活佛 · A 级',
      badge: '成功出手',
      summary: `顶住奇葩轰炸，最终以 ¥${state.soldPrice} 卖给正常人，最高血压 ${state.peakBp} mmHg。`
    };
  }
  if (state.status === 'lost_bp') {
    return {
      rank: '血压爆表受害者',
      badge: '已被气晕',
      summary: `对奇葩太客气导致血压飙到 ${MAX_BP} mmHg，东西没卖出去先气进了医院。`
    };
  }
  return {
    rank: '杀红眼误伤惨案',
    badge: '痛失真买家',
    summary: '前面被奇葩气出应激反应，把最后唯一一个正常出价的真买家给怼跑了！'
  };
}
