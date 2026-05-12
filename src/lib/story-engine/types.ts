export interface PlotCard {
  id: string;
  title: string;
  hook: string;
  tags: [string, string, string];
  genre: string;
  relationship: string;
  coreTrope: string;
  femaleLeadArchetype: string;
  maleLeadArchetype: string;
  conflict: string;
  xpTags: string[];
  tone: string;
  worldSetting: string;
  expansionDirection: string;
}

export interface StoryMemory {
  relationshipIntensity: number;
  toxicityBoundary: number;
  femaleLeadAgency: number;
  revengeLevel: number;
  romancePacing: number;
  emotionalReserve: number;
  notes: string[];
  preferenceLog: string[];
}

export interface StoryChapter {
  title: string;
  subtitle: string;
  paragraphs: string[];
  outline: string[];
  scenePulse: string[];
  teaser: string;
  revisionLabel: string;
}

export interface StorySession {
  card: PlotCard;
  memory: StoryMemory;
  chapter: StoryChapter;
  nextBeat: string;
  revision: number;
}

export interface StoryTurn {
  session: StorySession;
  assistantMessage: string;
}

export interface StoryEngine {
  start(card: PlotCard): Promise<StoryTurn>;
  customize(session: StorySession, prompt: string): Promise<StoryTurn>;
  continueStory(session: StorySession): Promise<StoryTurn>;
  regenerate(session: StorySession): Promise<StoryTurn>;
}
