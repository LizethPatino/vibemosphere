import type { MoodResponse } from '@vibemosphere/shared';
import readings from './readings.json';

export type DemoDrawing = {
  id: string;
  image: string;
  alt: string;
  reading: MoodResponse;
  refinements: Record<string, MoodResponse>;
};

type DemoContent = {
  drawings: DemoDrawing[];
  /** One saved weekly line per Vibe Map quadrant. */
  insights: Partial<Record<'bright' | 'restless' | 'tired' | 'gentle', string>>;
};

/** Written by scripts/capture-demo.mjs. Readings come from the real app. */
const content = readings as unknown as DemoContent;

export const demoDrawings = content.drawings;
export const demoInsights = content.insights;
