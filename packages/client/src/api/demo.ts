import { getEntryCoordinates, sanitizeMoodTags } from '@vibemosphere/shared';
import { demoDrawings, demoInsights, type DemoDrawing } from '../demo';
import type { JournalEntry, VibeApi } from './types';

const STORAGE_KEY = 'vibe_demo_entries';
/** Long enough for the "reading" animation to be seen. */
const READING_DELAY_MS = 1800;

function findDrawing(image: string): DemoDrawing {
  const drawing = demoDrawings.find((d) => d.image === image);
  if (!drawing) throw new Error(`No saved reading for ${image}`);
  return drawing;
}

function readEntries(): JournalEntry[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(stored)) return [];
    // Skip entries whose drawing has since been removed from the demo.
    return (stored as JournalEntry[]).filter((entry) =>
      demoDrawings.some((d) => d.image === entry.image_url)
    );
  } catch {
    return [];
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** Saved readings and a journal that never leaves the visitor's browser. */
export const demoApi: VibeApi = {
  analyze: async (image) => {
    await wait(READING_DELAY_MS);
    return findDrawing(image).reading;
  },

  refine: async (image, _currentVibe, refinement) => {
    await wait(READING_DELAY_MS);
    const refined = findDrawing(image).refinements[refinement];
    if (!refined) throw new Error(`No saved "${refinement}" refinement for ${image}`);
    return refined;
  },

  getRefineOptions: (image) => Object.keys(findDrawing(image).refinements),

  getEntries: async () => readEntries(),

  saveEntry: async ({ image, vibeData, feedback }) => {
    const entry: JournalEntry = {
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      image_url: image,
      vibe_title: feedback.ownTitle || vibeData.stamp.title,
      mood_tags: vibeData.stamp.moodTags,
      music: vibeData.stamp.music,
      music_url: vibeData.stamp.musicUrl,
      why_text: vibeData.stamp.description ?? '',
      feedback_type: feedback.type,
      personal_note: feedback.note || undefined,
      own_title: feedback.ownTitle || undefined,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify([entry, ...readEntries()]));
  },

  getInsight: async ({ moodTags }) => {
    const { x, y } = getEntryCoordinates(
      moodTags.flatMap((tag) => sanitizeMoodTags([tag]))
    );
    const quadrant = y >= 0 ? (x >= 0 ? 'bright' : 'restless') : x >= 0 ? 'gentle' : 'tired';
    return demoInsights[quadrant] ?? null;
  },
};
