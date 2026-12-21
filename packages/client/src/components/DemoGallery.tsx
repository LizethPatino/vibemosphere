import { demoDrawings } from '../demo';

type Props = {
  selectedImage: string | null;
  disabled: boolean;
  onSelect: (image: string) => void;
};

export function DemoGallery({ selectedImage, disabled, onSelect }: Props) {
  return (
    <section className="demo-gallery" aria-label="Choose an illustration">
      <div className="demo-gallery__strip">
        {demoDrawings.map((drawing) => (
          <button
            key={drawing.id}
            type="button"
            className="demo-gallery__item"
            aria-pressed={drawing.image === selectedImage}
            disabled={disabled}
            onClick={() => onSelect(drawing.image)}
          >
            <img src={drawing.image} alt={drawing.alt} />
          </button>
        ))}
      </div>
      <p className="demo-gallery__note">
        Demo with saved readings of my own illustrations. Your journal stays in this browser.
        Live readings available on request.
      </p>
    </section>
  );
}
