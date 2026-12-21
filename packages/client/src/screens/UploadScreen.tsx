import { type ChangeEvent } from 'react';
import { isDemo } from '../api';
import { DemoGallery } from '../components/DemoGallery';
import Loading from '../components/Loading';
import { JournalFooter } from '../components/JournalFooter';

type Props = {
  iso: string;
  dmy: string;
  weekday: string;
  nightTexture: string;
  musicTexture: string;
  image: string | null;
  loading: boolean;
  uploadError: string | null;
  analyzeError: { message: string } | null;
  onImageChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onSelectDrawing: (image: string) => void;
  onAnalyze: () => void;
  onDescribeItMyself: () => void;
  onGoToJournal: () => void;
};

export function UploadScreen({
  iso,
  dmy,
  weekday,
  nightTexture,
  musicTexture,
  image,
  loading,
  uploadError,
  analyzeError,
  onImageChange,
  onSelectDrawing,
  onAnalyze,
  onDescribeItMyself,
  onGoToJournal,
}: Props) {
  const polaroidBusy = Boolean(image && loading);

  return (
    <div className="journal-shell">
      <div className="journal-page">
        <time className="journal-date-header" dateTime={iso}>
          <span className="journal-date-header__dmy">{dmy}</span>
          <span className="journal-date-header__weekday">{weekday}</span>
        </time>
        <header className="journal-heading">
          <h1 className="journal-title">{"Today's illustration"}</h1>
          <p className="journal-title-sub">{"What's the vibe hiding in it? ✦"}</p>
        </header>

        <div
          className="night-scrap-paper"
          style={{ backgroundImage: `url(${nightTexture})` }}
          aria-hidden
        />

        <div className="polaroid-scene">
          <div className="polaroid-wrap polaroid-wrap--layered">
            <div className={`polaroid${polaroidBusy ? ' polaroid--observing' : ''}`}>
              <label
                className={`polaroid__photo${polaroidBusy ? ' polaroid__photo--interpreting' : ''}`}
                htmlFor={isDemo ? undefined : 'polaroid-upload'}
                aria-busy={polaroidBusy}
              >
                {!isDemo && (
                  <input
                    id="polaroid-upload"
                    className="polaroid__file"
                    type="file"
                    accept="image/*"
                    onChange={onImageChange}
                    disabled={loading}
                  />
                )}
                {image ? (
                  <>
                    <img
                      className={`polaroid__img${loading ? ' polaroid__img--interpreting' : ''}`}
                      src={image}
                      alt="Preview of your illustration"
                    />
                    <Loading.Overlay active={loading} />
                  </>
                ) : (
                  <div className="polaroid__placeholder">
                    <span className="polaroid__placeholder-label">
                      {isDemo ? 'Pick a drawing below' : 'Drop your art here'}
                    </span>
                    {!isDemo && (
                      <span className="polaroid__placeholder-hint">Images up to 10MB</span>
                    )}
                  </div>
                )}
              </label>
              <div className="polaroid__chinstrip" aria-hidden="true" />
            </div>
          </div>
        </div>

        {uploadError && (
          <div className="polaroid-upload-note" role="alert">
            <span className="polaroid-upload-note__icon" aria-hidden="true">
              ✦
            </span>
            <p className="polaroid-upload-note__text">{uploadError}</p>
          </div>
        )}

        {analyzeError && (
          <div className="polaroid-upload-note polaroid-upload-note--analysis" role="alert">
            <span className="polaroid-upload-note__icon" aria-hidden="true">
              ✦
            </span>
            <p className="polaroid-upload-note__text">{analyzeError.message}</p>
          </div>
        )}

        {image && (
          <>
            <div className="polaroid-actions">
              {loading ? (
                <Loading />
              ) : analyzeError ? (
                <div className="polaroid-action-stack">
                  <button type="button" className="polaroid-submit" onClick={onAnalyze}>
                    Try again
                  </button>
                  <button
                    type="button"
                    className="polaroid-submit polaroid-submit--secondary"
                    onClick={onDescribeItMyself}
                  >
                    I&apos;ll describe it myself
                  </button>
                </div>
              ) : (
                <button type="button" className="polaroid-submit" onClick={onAnalyze}>
                  Discover the vibe
                </button>
              )}
            </div>
          </>
        )}

        {isDemo && (
          <DemoGallery selectedImage={image} disabled={loading} onSelect={onSelectDrawing} />
        )}

        <JournalFooter onGoToJournal={onGoToJournal} />

        <div
          className="music-scrap-paper"
          style={{ backgroundImage: `url(${musicTexture})` }}
          aria-hidden
        />
      </div>
    </div>
  );
}

