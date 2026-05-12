import { createBaseMemory, interpretPrompt } from './promptInterpreter';
import type {
  PlotCard,
  StoryChapter,
  StoryEngine,
  StoryMemory,
  StorySession,
  StoryTurn
} from './types';

const delay = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const settingFragments = [
  '夜色压得很低，所有人都以为这会是一场按剧本结束的局。',
  '空气里漂着昂贵香水和未说出口的恶意，谁也没准备给谁留退路。',
  '她原本只想活着离场，可命运偏偏把最危险的人推到了她面前。'
];

function selectOpening(card: PlotCard, revision: number) {
  return settingFragments[(revision + card.title.length) % settingFragments.length];
}

function intensityLabel(memory: StoryMemory) {
  if (memory.relationshipIntensity >= 75) {
    return '近乎掠夺的吸引';
  }
  if (memory.relationshipIntensity >= 60) {
    return '刀锋贴面的拉扯';
  }
  return '克制但持续升温的靠近';
}

function toxicityLabel(memory: StoryMemory) {
  if (memory.toxicityBoundary >= 72) {
    return '危险边界被明显抬高';
  }
  if (memory.toxicityBoundary >= 48) {
    return '危险感被控制在可上瘾的区间';
  }
  return '整体更偏清醒克制，危险感不再越界';
}

function agencyLabel(memory: StoryMemory) {
  if (memory.femaleLeadAgency >= 78) {
    return '她几乎掌握每一次对话的主动权';
  }
  if (memory.femaleLeadAgency >= 60) {
    return '她会在关键时刻反手改写局势';
  }
  return '她还在观察局势，但不会完全被推着走';
}

function revengeLabel(memory: StoryMemory) {
  if (memory.revengeLevel >= 72) {
    return '她的每一步都带着明确复仇意图';
  }
  if (memory.revengeLevel >= 54) {
    return '她开始把情感和翻案目标绑在一起';
  }
  return '她先求自保，复仇只是潜伏在底下的火种';
}

function pacingLabel(memory: StoryMemory) {
  if (memory.romancePacing >= 68) {
    return '暧昧推进非常快，第二场就会有明显站队和偏爱';
  }
  if (memory.romancePacing >= 48) {
    return '情感推进与剧情推进并线，甜刀会交替出现';
  }
  return '感情依然走慢火线，任何靠近都带着代价';
}

function reserveLabel(memory: StoryMemory) {
  if (memory.emotionalReserve >= 72) {
    return '人物表达更冷，真正失控会被压到后面再炸开';
  }
  if (memory.emotionalReserve >= 52) {
    return '嘴上收着，眼神和动作先泄露情绪';
  }
  return '人物会更早露出心软和不忍';
}

function selectWorldLine(card: PlotCard) {
  if (card.genre.includes('古言')) {
    return `宫灯、雪色和权力的阴影覆盖着${card.worldSetting}，连一句低声试探都像在赌命。`;
  }

  if (card.genre.includes('校园')) {
    return `海风吹过教学楼的长廊，${card.worldSetting}把所有细微失控都衬得更加明显。`;
  }

  return `${card.worldSetting}把每一次眼神停顿都放大成筹码，任何心软都会被看成价格。`;
}

function buildChapter(
  card: PlotCard,
  memory: StoryMemory,
  revision: number,
  mode: 'start' | 'customize' | 'regenerate' | 'continue'
): StoryChapter {
  const version = revision === 1 ? '首版试读' : `偏好重构 V${revision}`;
  const opener = selectOpening(card, revision);
  const worldLine = selectWorldLine(card);
  const chemistry = intensityLabel(memory);
  const danger = toxicityLabel(memory);
  const agency = agencyLabel(memory);
  const revenge = revengeLabel(memory);
  const pacing = pacingLabel(memory);
  const reserve = reserveLabel(memory);

  const paragraphs = [
    `${opener}《${card.title}》的第一场冲突就落在${card.conflict}。${worldLine}`,
    `女主被写成${card.femaleLeadArchetype}。${agency}。她很清楚自己想要的不是廉价心疼，而是先活下来、再把输掉的局一点点拿回去。`,
    `男主这版更偏向${card.maleLeadArchetype}，两人的相处核心是“${chemistry}”。${danger}，所以每一次伸手、靠近、护短都像带着条件的投降。`,
    `${revenge}。与此同时，${pacing}。${reserve}，于是试读会把甜感压在高压氛围里，让读者一直等下一次真正失控。`
  ];

  if (mode === 'continue') {
    paragraphs.push(
      `新推进的一场戏会直接兑现这版偏好：她在公开场合先出手试探，他在众目睽睽下偏袒到底，让关系从暗流正式推到台前。`
    );
  }

  const outline = [
    `开场钩子：${card.hook}`,
    `中段发力：${card.relationship}被重写成${chemistry}`,
    `后续承接：${card.expansionDirection}`
  ];

  const scenePulse = [card.genre, card.coreTrope, chemistry, revenge];

  return {
    title: `${card.title} · Chapter 1 Trial`,
    subtitle: `${card.genre} / ${card.tone}`,
    paragraphs,
    outline,
    scenePulse,
    teaser: `如果继续写，下一场会把“${card.relationship}”往更高张力的公开对峙上推。`,
    revisionLabel: version
  };
}

function buildNextBeat(card: PlotCard, memory: StoryMemory) {
  const revenge = memory.revengeLevel >= 65 ? '把复仇线提前抬到台面' : '继续埋住反击底牌';
  const romance =
    memory.romancePacing >= 60 ? '让站队和偏爱更早落地' : '先维持互相试探的慢火节奏';
  const boundary =
    memory.toxicityBoundary >= 65 ? '保留危险压迫感' : '让危险感维持在可上头但不过界的区间';

  return `下一段建议：${revenge}，${romance}，同时${boundary}，让“${card.coreTrope}”既有爽点也有持续追更欲。`;
}

function buildStartMessage(card: PlotCard, chapter: StoryChapter) {
  return `已根据「${card.title}」生成试读。当前版本主打 ${chapter.scenePulse.join(' / ')}，你现在可以直接要求“更疯一点”“女主更冷”“加快恋爱”这类 steering 指令。`;
}

function buildCustomizeMessage(appliedSignals: string[], session: StorySession) {
  return `偏好已入库：${appliedSignals.join('；')}。我把试读重写成“${session.chapter.scenePulse[2]} + ${session.chapter.scenePulse[3]}”版本，并同步更新后续推进。`;
}

function cloneSession(session: StorySession): StorySession {
  return {
    ...session,
    memory: {
      ...session.memory,
      notes: [...session.memory.notes],
      preferenceLog: [...session.memory.preferenceLog]
    },
    chapter: {
      ...session.chapter,
      paragraphs: [...session.chapter.paragraphs],
      outline: [...session.chapter.outline],
      scenePulse: [...session.chapter.scenePulse]
    }
  };
}

export class MockStoryEngine implements StoryEngine {
  async start(card: PlotCard): Promise<StoryTurn> {
    await delay(760);
    const memory = createBaseMemory(card);
    const chapter = buildChapter(card, memory, 1, 'start');
    const session: StorySession = {
      card,
      memory,
      chapter,
      nextBeat: buildNextBeat(card, memory),
      revision: 1
    };

    return {
      session,
      assistantMessage: buildStartMessage(card, chapter)
    };
  }

  async customize(session: StorySession, prompt: string): Promise<StoryTurn> {
    await delay(680);
    const draft = cloneSession(session);
    const { memory, appliedSignals } = interpretPrompt(prompt, draft.memory);
    const revision = draft.revision + 1;
    const chapter = buildChapter(draft.card, memory, revision, 'customize');
    const nextSession: StorySession = {
      card: draft.card,
      memory,
      chapter,
      nextBeat: buildNextBeat(draft.card, memory),
      revision
    };

    return {
      session: nextSession,
      assistantMessage: buildCustomizeMessage(appliedSignals, nextSession)
    };
  }

  async continueStory(session: StorySession): Promise<StoryTurn> {
    await delay(620);
    const revision = session.revision + 1;
    const chapter = buildChapter(session.card, session.memory, revision, 'continue');
    const nextSession: StorySession = {
      ...session,
      chapter,
      nextBeat: buildNextBeat(session.card, session.memory),
      revision
    };

    return {
      session: nextSession,
      assistantMessage:
        '我把故事往下一场推了：公开关系站队、旧账发酵和下一次情绪失控都会更靠前，方便你继续测试这个 premise 的追更力。'
    };
  }

  async regenerate(session: StorySession): Promise<StoryTurn> {
    await delay(560);
    const revision = session.revision + 1;
    const chapter = buildChapter(session.card, session.memory, revision, 'regenerate');
    const nextSession: StorySession = {
      ...session,
      chapter,
      nextBeat: buildNextBeat(session.card, session.memory),
      revision
    };

    return {
      session: nextSession,
      assistantMessage:
        '我保留了当前偏好配置，但换了一版更利于 demo 的试读措辞和节奏，方便你现场比较不同 opening 的钩子强度。'
    };
  }
}
