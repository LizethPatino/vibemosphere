import { lazy, Suspense, useEffect, useState, type ChangeEvent } from 'react';
import type { MoodResponse } from '@vibemosphere/shared';
import musicTexture from './assets/music-texture.png';
import nightTexture from './assets/night-texture.png';
import { api, isDemo } from './api';
import { isAnalyzeRequestFailure, isOffline, type AnalyzeErrorKind } from './api/analyzeErrors';
import { validateIllustrationExif } from './illustrationExif';
import Loading from './components/Loading';
import { UploadScreen } from './screens/UploadScreen';
import { ResultScreen } from './screens/ResultScreen';
import { FeedbackScreen } from './screens/FeedbackScreen';
import { JournalScreen } from './screens/JournalScreen';
const VibeMapScreen = lazy(() =>
  import('./screens/VibeMapScreen').then((m) => ({ default: m.VibeMapScreen }))
);

const TRANSIENT_RETRY_DELAYS_MS = [1000, 3000] as const;
const TRANSIENT_ERROR_MESSAGE =
  "Couldn't read this one right now. Sometimes the mirror clouds over. Want to try again?";
const SERVICE_UNAVAILABLE_MESSAGE =
  "The mirror is resting right now. This isn't your drawing — it's us. Try again in a few minutes.";
const RATE_LIMIT_MESSAGE = 'A lot of vibes coming through right now. Try in a moment.';
const OFFLINE_MESSAGE = "You're offline. Reconnect and try again.";

const EMPTY_RESULT: MoodResponse = {
  stamp: {
    title: '',
    moodTags: [],
    music: '',
    description: '',
  },
  reflection: {
    quote: {
      text: '',
      author: '',
      source: '',
    },
  },
};

type AnalyzeErrorState = {
  kind: AnalyzeErrorKind;
  message: string;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function toAnalyzeErrorState(kind: AnalyzeErrorKind): AnalyzeErrorState {
  switch (kind) {
    case 'serviceUnavailable':
      return { kind, message: SERVICE_UNAVAILABLE_MESSAGE };
    case 'rateLimit':
      return { kind, message: RATE_LIMIT_MESSAGE };
    case 'offline':
      return { kind, message: OFFLINE_MESSAGE };
    default:
      return { kind: 'transient', message: TRANSIENT_ERROR_MESSAGE };
  }
}

function formatJournalDate(now: Date) {
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = String(now.getFullYear());
  const iso = `${yyyy}-${mm}-${dd}`;
  const dmy = `${dd}/${mm}/${yyyy}`;
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(now);
  return { iso, dmy, weekday };
}

function App() {
  const [screen, setScreen] = useState<'upload' | 'result' | 'feedback' | 'journal' | 'vibemap'>('upload');
  const [bootLoading, setBootLoading] = useState(true);
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<MoodResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [refinementInput, setRefinementInput] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [analyzeError, setAnalyzeError] = useState<AnalyzeErrorState | null>(null);
  const [manualOnly, setManualOnly] = useState(false);

  useEffect(() => {
    api
      .getEntries()
      .then((entries) => {
        setScreen(entries.length > 0 ? 'journal' : 'upload');
      })
      .catch(() => {
        setScreen('upload');
      })
      .finally(() => {
        setBootLoading(false);
      });
  }, []);

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = e.target.files?.[0];
    if (!file) return;

    const exifError = await validateIllustrationExif(file);
    if (exifError) {
      setImage(null);
      setResult(null);
      setScreen('upload');
      setUploadError(exifError);
      setAnalyzeError(null);
      setManualOnly(false);
      input.value = '';
      return;
    }

    setUploadError(null);
    setAnalyzeError(null);
    setManualOnly(false);

    const reader = new FileReader();

    reader.onloadend = () => {
      setImage(reader.result as string);
      setResult(null);
      setScreen('upload');
    };

    reader.onerror = () => {
      setImage(null);
      setResult(null);
      setScreen('upload');
      setUploadError(
        "This file didn't quite arrive as a readable illustration. Try exporting it once more, and we'll look again."
      );
      setAnalyzeError(null);
      setManualOnly(false);
      input.value = '';
    };

    reader.readAsDataURL(file);
  };

  const handleSelectDrawing = (drawingImage: string) => {
    clearIllustrationState();
    setImage(drawingImage);
  };

  const analyzeVibe = async () => {
    if (!image) return;

    if (!isDemo && isOffline()) {
      setAnalyzeError(toAnalyzeErrorState('offline'));
      return;
    }

    setLoading(true);
    setAnalyzeError(null);
    setUploadError(null);
    try {
      let transientFailures = 0;
      let malformedFailures = 0;

      while (true) {
        try {
          const data = await api.analyze(image);
          setResult(data);
          setManualOnly(false);
          setScreen('result');
          return;
        } catch (error) {
          if (!isAnalyzeRequestFailure(error)) {
            setAnalyzeError(toAnalyzeErrorState('transient'));
            return;
          }

          if (error.kind === 'offline') {
            setAnalyzeError(toAnalyzeErrorState('offline'));
            return;
          }

          if (error.kind === 'rateLimit') {
            setAnalyzeError(toAnalyzeErrorState('rateLimit'));
            return;
          }

          if (error.kind === 'serviceUnavailable') {
            setAnalyzeError(toAnalyzeErrorState('serviceUnavailable'));
            return;
          }

          if (error.kind === 'malformedResponse') {
            if (malformedFailures < 1) {
              malformedFailures += 1;
              continue;
            }

            setAnalyzeError(toAnalyzeErrorState('transient'));
            return;
          }

          if (transientFailures < TRANSIENT_RETRY_DELAYS_MS.length) {
            const delay = TRANSIENT_RETRY_DELAYS_MS[transientFailures];
            transientFailures += 1;
            await sleep(delay);
            continue;
          }

          setAnalyzeError(toAnalyzeErrorState('transient'));
          return;
        }
      }
    } catch (error) {
      console.error("Connection error:", error);
      setAnalyzeError(toAnalyzeErrorState('transient'));
    } finally {
      setLoading(false);
    }
  };

  const saveEntry = async (
    feedbackType: 'yes' | 'refined' | 'own',
    note: string,
    ownTitle: string,
    refineInput: string
  ): Promise<void> => {
    if (!image || !result) return;
    try {
      await api.saveEntry({
        image,
        vibeData: result,
        feedback: {
          type: feedbackType,
          note,
          ownTitle,
          refineInput: refineInput || refinementInput,
        },
      });
    } catch (error) {
      console.error('Error saving entry:', error);
    }
  };

  const handleGoToFeedback = () => {
    setManualOnly(false);
    setAnalyzeError(null);
    setScreen('feedback');
  };

  const handleDescribeItMyself = () => {
    if (!image) return;
    setAnalyzeError(null);
    setManualOnly(true);
    setResult(EMPTY_RESULT);
    setScreen('feedback');
  };

  const handleRefined = (newResult: MoodResponse, input: string) => {
    setResult(newResult);
    setRefinementInput(input);
    setManualOnly(false);
    setScreen('result');
  };

  const clearIllustrationState = () => {
    setImage(null);
    setResult(null);
    setRefinementInput('');
    setUploadError(null);
    setAnalyzeError(null);
    setManualOnly(false);
  };

  const handleGoToJournal = () => {
    clearIllustrationState();
    setScreen('journal');
  };

  const { iso, dmy, weekday } = formatJournalDate(new Date());

  if (bootLoading) {
    return (
      <div className="journal-shell">
        <div className="journal-page journal-page--vj">
          <Loading />
        </div>
      </div>
    );
  }

  if (screen === 'result' && image && result) {
    return (
      <ResultScreen
        iso={iso}
        dmy={dmy}
        weekday={weekday}
        nightTexture={nightTexture}
        musicTexture={musicTexture}
        image={image}
        result={result}
        onGoToFeedback={handleGoToFeedback}
        onGoToJournal={() => setScreen('journal')}
      />
    );
  }

  if (screen === 'feedback' && image && result) {
    return (
      <FeedbackScreen
        iso={iso}
        dmy={dmy}
        weekday={weekday}
        nightTexture={nightTexture}
        musicTexture={musicTexture}
        image={image}
        result={result}
        onSave={saveEntry}
        onRefined={handleRefined}
        refinementInput={refinementInput}
        manualOnly={manualOnly}
        onGoToJournal={handleGoToJournal}
      />
    );
  }

  if (screen === 'journal') {
    return (
      <JournalScreen
        nightTexture={nightTexture}
        musicTexture={musicTexture}
        onBack={() => setScreen('upload')}
        onVibeMap={() => setScreen('vibemap')}
      />
    );
  }

  if (screen === 'vibemap') {
    return (
      <Suspense fallback={null}>
        <VibeMapScreen
          nightTexture={nightTexture}
          musicTexture={musicTexture}
          onBack={() => setScreen('journal')}
        />
      </Suspense>
    );
  }

  return (
    <UploadScreen
      iso={iso}
      dmy={dmy}
      weekday={weekday}
      nightTexture={nightTexture}
      musicTexture={musicTexture}
      image={image}
      loading={loading}
      uploadError={uploadError}
      analyzeError={analyzeError}
      onImageChange={handleImageChange}
      onSelectDrawing={handleSelectDrawing}
      onAnalyze={analyzeVibe}
      onDescribeItMyself={handleDescribeItMyself}
      onGoToJournal={() => setScreen('journal')}
    />
  );
}

export default App