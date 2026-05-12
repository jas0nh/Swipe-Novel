import type { PlotCard, StoryMemory } from './types';

interface Rule {
  tokens: string[];
  note: string;
  apply: (memory: StoryMemory) => void;
}

export interface InterpretationResult {
  memory: StoryMemory;
  appliedSignals: string[];
}

const clamp = (value: number) => Math.max(0, Math.min(100, value));

const rules: Rule[] = [
  {
    tokens: ['占有', '强制', '更强势', 'more possessive', 'possessive', 'dominant'],
    note: '男主压迫感上调，危险吸引更靠前',
    apply: (memory) => {
      memory.relationshipIntensity = clamp(memory.relationshipIntensity + 16);
      memory.toxicityBoundary = clamp(memory.toxicityBoundary + 8);
    }
  },
  {
    tokens: ['减少毒', '降毒', '温柔一点', 'less toxic', 'reduce toxicity', 'softer'],
    note: '收紧危险边界，保留张力但降低伤害感',
    apply: (memory) => {
      memory.toxicityBoundary = clamp(memory.toxicityBoundary - 18);
      memory.emotionalReserve = clamp(memory.emotionalReserve + 8);
    }
  },
  {
    tokens: ['情绪张力', '拉扯', '更虐', 'emotional tension', 'more tension', 'slow burn'],
    note: '情绪拉扯拉满，停顿和克制增加',
    apply: (memory) => {
      memory.relationshipIntensity = clamp(memory.relationshipIntensity + 8);
      memory.emotionalReserve = clamp(memory.emotionalReserve + 12);
      memory.romancePacing = clamp(memory.romancePacing - 8);
    }
  },
  {
    tokens: ['快一点', '快一点恋爱', '加快', 'speed up romance', 'faster romance'],
    note: '推进亲密场景，第二场就开始放糖带刀',
    apply: (memory) => {
      memory.romancePacing = clamp(memory.romancePacing + 18);
      memory.relationshipIntensity = clamp(memory.relationshipIntensity + 6);
    }
  },
  {
    tokens: ['女主更聪明', '女主聪明', '女主强一点', 'smarter heroine', 'female lead smarter', 'make her smarter'],
    note: '女主主动权抬高，场面不再只靠男主推进',
    apply: (memory) => {
      memory.femaleLeadAgency = clamp(memory.femaleLeadAgency + 18);
    }
  },
  {
    tokens: ['更冷', '更冷一点', '更冷淡', 'colder', 'colder heroine'],
    note: '女主情绪更克制，反馈更少但杀伤力更高',
    apply: (memory) => {
      memory.emotionalReserve = clamp(memory.emotionalReserve + 14);
      memory.femaleLeadAgency = clamp(memory.femaleLeadAgency + 8);
    }
  },
  {
    tokens: ['复仇', '报复', 'revenge', 'vengeance'],
    note: '复仇动机抬升，行动线会更狠更快',
    apply: (memory) => {
      memory.revengeLevel = clamp(memory.revengeLevel + 20);
      memory.relationshipIntensity = clamp(memory.relationshipIntensity + 4);
    }
  },
  {
    tokens: ['甜一点', '更甜', 'more tender', 'softer romance', 'tender'],
    note: '保留钩子感，但让照顾和心软更早出现',
    apply: (memory) => {
      memory.toxicityBoundary = clamp(memory.toxicityBoundary - 10);
      memory.romancePacing = clamp(memory.romancePacing + 10);
      memory.emotionalReserve = clamp(memory.emotionalReserve - 6);
    }
  },
  {
    tokens: ['权谋', '算计', 'scheme', 'political intrigue'],
    note: '权谋线加重，情感互动更像同盟试探',
    apply: (memory) => {
      memory.revengeLevel = clamp(memory.revengeLevel + 12);
      memory.emotionalReserve = clamp(memory.emotionalReserve + 6);
    }
  }
];

export function createBaseMemory(card: PlotCard): StoryMemory {
  const base: StoryMemory = {
    relationshipIntensity: 56,
    toxicityBoundary: 50,
    femaleLeadAgency: 62,
    revengeLevel: 46,
    romancePacing: 44,
    emotionalReserve: 54,
    notes: [card.coreTrope, card.relationship, card.expansionDirection],
    preferenceLog: []
  };

  if (card.genre.includes('古言')) {
    base.revengeLevel += 12;
    base.emotionalReserve += 8;
    base.romancePacing -= 4;
  }

  if (card.genre.includes('豪门')) {
    base.relationshipIntensity += 8;
    base.romancePacing += 6;
  }

  if (card.genre.includes('校园')) {
    base.toxicityBoundary -= 10;
    base.romancePacing += 4;
  }

  if (card.genre.includes('强制')) {
    base.relationshipIntensity += 14;
    base.toxicityBoundary += 16;
  }

  return {
    ...base,
    relationshipIntensity: clamp(base.relationshipIntensity),
    toxicityBoundary: clamp(base.toxicityBoundary),
    femaleLeadAgency: clamp(base.femaleLeadAgency),
    revengeLevel: clamp(base.revengeLevel),
    romancePacing: clamp(base.romancePacing),
    emotionalReserve: clamp(base.emotionalReserve)
  };
}

export function interpretPrompt(
  prompt: string,
  currentMemory: StoryMemory
): InterpretationResult {
  const normalized = prompt.toLowerCase();
  const nextMemory: StoryMemory = {
    ...currentMemory,
    notes: [...currentMemory.notes],
    preferenceLog: [...currentMemory.preferenceLog]
  };

  const appliedSignals: string[] = [];

  for (const rule of rules) {
    if (rule.tokens.some((token) => normalized.includes(token.toLowerCase()))) {
      rule.apply(nextMemory);
      appliedSignals.push(rule.note);
    }
  }

  if (appliedSignals.length === 0) {
    nextMemory.relationshipIntensity = clamp(nextMemory.relationshipIntensity + 4);
    nextMemory.emotionalReserve = clamp(nextMemory.emotionalReserve + 4);
    appliedSignals.push('已记录自由偏好，会在下一版试读里用语气和冲突重写体现');
  }

  nextMemory.notes = [
    ...nextMemory.notes.filter((note) => !note.startsWith('最近偏好：')),
    `最近偏好：${prompt}`
  ].slice(-6);
  nextMemory.preferenceLog = [...nextMemory.preferenceLog, prompt].slice(-6);

  return { memory: nextMemory, appliedSignals };
}
