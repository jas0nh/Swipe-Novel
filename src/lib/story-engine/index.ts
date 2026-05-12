import { MockStoryEngine } from './mockStoryEngine';

export function createStoryEngine() {
  return new MockStoryEngine();
}

export type {
  PlotCard,
  StoryChapter,
  StoryEngine,
  StoryMemory,
  StorySession,
  StoryTurn
} from './types';
