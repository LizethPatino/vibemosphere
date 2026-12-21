import type { MoodResponse } from '@vibemosphere/shared';

export type FeedbackType = 'yes' | 'refined' | 'own';

export type JournalEntry = {
  id: string;
  created_at: string;
  image_url: string;
  vibe_title: string;
  mood_tags: string[];
  music: string;
  music_url?: string;
  why_text: string;
  feedback_type: FeedbackType;
  personal_note?: string;
  own_title?: string;
};

export type NewEntry = {
  image: string;
  vibeData: MoodResponse;
  feedback: {
    type: FeedbackType;
    note: string;
    ownTitle: string;
    refineInput: string;
  };
};

export type InsightRequest = {
  moodTags: string[];
  periodLabel: string;
  periodKind: 'week' | 'month';
};

/** Everything the screens need. The live and demo modes both implement it. */
export type VibeApi = {
  analyze: (image: string) => Promise<MoodResponse>;
  refine: (image: string, currentVibe: MoodResponse, refinement: string) => Promise<MoodResponse>;
  /** Refine chips available for this image. */
  getRefineOptions: (image: string) => string[];
  getEntries: () => Promise<JournalEntry[]>;
  saveEntry: (entry: NewEntry) => Promise<void>;
  getInsight: (request: InsightRequest) => Promise<string | null>;
};
