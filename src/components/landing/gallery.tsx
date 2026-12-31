/* eslint-disable @next/next/no-img-element -- Keep the supplied crops and intrinsic cutout dimensions. */
import { useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type TouchEvent } from "react";
import { Play } from "lucide-react";
import { Icon } from "./icons";
import type { LandingProduct } from "./types";
import styles from "./landing.module.css";

export function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
  const dialog = event.currentTarget;
  if (event.target !== dialog) return;
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    dialog.close();
  }
}

export function ProductGallery({ product: { shots, copy }, extras, onPhoto }: {
  product: LandingProduct; extras?: ReactNode; onPhoto?: (src: string, image: HTMLImageElement) => void;
}) {
  const [index, setIndex] = useState(0);
  const viewer = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const shot = shots[index];
  const move = (delta: number) => {
    if (shots.length > 1) setIndex(previous => (previous + delta + shots.length) % shots.length);
  };
  const expand = () => viewer.current?.showModal();

  const gestures = {
    onTouchStart(event: TouchEvent) {
      const point = event.touches[0];
      start.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
    },
    onTouchCancel() { start.current = null; },
    onTouchEnd(event: TouchEvent) {
      const origin = start.current;
      start.current = null;
      if (!origin) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - origin.x;
      const dy = end.clientY - origin.y;
      if (Math.abs(dx) > 42 && Math.abs(dx) > 1.5 * Math.abs(dy)) move(dx < 0 ? 1 : -1);
    },
  };
  function arrows(event: KeyboardEvent) {
    if (event.target instanceof HTMLVideoElement) return;
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
  }
  const controls = shots.length > 1 && <>
    <button className={`${styles.circle} ${styles.prev}`} aria-label={copy.previous} data-slide="-1" onClick={() => move(-1)}>
      <Icon name="next" />
    </button>
    <button className={`${styles.circle} ${styles.next}`} aria-label={copy.next} data-slide="1" onClick={() => move(1)}>
      <Icon name="next" />
    </button>
  </>;
  if (!shot) return <div className={styles.gallery}>
    <div className={`${styles.photo} ${styles.emptyPhoto}`} id="photo"><Icon name="bag" />
      {extras && <div className={styles.galleryExtras}>{extras}</div>}
    </div>
  </div>;

  const renderMedia = (zoomed: boolean) => shot.kind === "VIDEO"
    ? <video key={shot.src} src={shot.src} controls playsInline preload={zoomed ? "none" : "metadata"} aria-label={shot.alt} />
    : <img id={zoomed ? "big-pic" : "main-pic"} className={shot.cutout ? styles.cutout : undefined}
      src={shot.src} alt={shot.alt} fetchPriority={zoomed ? undefined : "high"} onClick={zoomed ? undefined : expand}
      ref={image => { if (!zoomed && image?.complete && image.naturalWidth) onPhoto?.(shot.src, image); }}
      onLoad={event => { if (!zoomed) onPhoto?.(shot.src, event.currentTarget); }} />;

  return <>
    <div className={styles.gallery} onKeyDown={arrows}>
      <div className={styles.photo} id="photo" {...gestures}>
        {renderMedia(false)}
        {extras && <div className={styles.galleryExtras}>{extras}</div>}
        {controls}
        <button className={`${styles.circle} ${styles.magnify}`} id="expand" aria-label={copy.zoom} onClick={expand}>
          <Icon name="zoom" />
        </button>
      </div>
      {shots.length > 1 && <div id="thumbs" aria-label={copy.photos}>
        {shots.map((item, i) => <button key={item.src} aria-label={item.alt} aria-pressed={index === i} onClick={() => setIndex(i)}>
          {item.kind === "VIDEO" ? <Play aria-hidden /> : <img src={item.src} alt="" className={item.cutout ? styles.cutout : undefined} />}
        </button>)}
      </div>}
    </div>
    <dialog id="viewer" aria-label={copy.viewer} ref={viewer} {...gestures} onKeyDown={arrows} onClick={closeOnBackdrop}>
      <button className={`${styles.circle} ${styles.close}`} data-close="" aria-label={copy.close} onClick={() => viewer.current?.close()}>
        <Icon name="x" />
      </button>
      {renderMedia(true)}
      {controls}
    </dialog>
  </>;
}
