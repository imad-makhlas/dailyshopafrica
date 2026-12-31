/* eslint-disable @next/next/no-img-element -- Keep the supplied crops and intrinsic cutout dimensions. */
import { useRef, useState, type KeyboardEvent, type MouseEvent, type TouchEvent } from "react";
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

export function ProductGallery({ product: { shots, copy } }: { product: LandingProduct }) {
  const [index, setIndex] = useState(0);
  const viewer = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const shot = shots[index];
  const move = (delta: number) => setIndex(previous => (previous + delta + shots.length) % shots.length);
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
  return <>
    <div className={styles.gallery} onKeyDown={arrows}>
      <div className={styles.photo} id="photo" {...gestures}>
        <img id="main-pic" className={shot.cutout ? styles.cutout : undefined}
          src={shot.src} alt={shot.alt} fetchPriority="high" onClick={expand} />
        {controls}
        <button className={`${styles.circle} ${styles.magnify}`} id="expand" aria-label={copy.zoom} onClick={expand}>
          <Icon name="zoom" />
        </button>
      </div>
      {shots.length > 1 && <div id="thumbs" aria-label={copy.photos}>
        {shots.map((item, i) => <button key={item.src} aria-label={item.alt} aria-pressed={index === i} onClick={() => setIndex(i)}>
          <img src={item.src} alt="" className={item.cutout ? styles.cutout : undefined} />
        </button>)}
      </div>}
    </div>
    <dialog id="viewer" aria-label={copy.viewer} ref={viewer} {...gestures} onKeyDown={arrows} onClick={closeOnBackdrop}>
      <button className={`${styles.circle} ${styles.close}`} data-close="" aria-label={copy.close} onClick={() => viewer.current?.close()}>
        <Icon name="x" />
      </button>
      <img id="big-pic" src={shot.src} alt={shot.alt} className={shot.cutout ? styles.cutout : undefined} />
      {controls}
    </dialog>
  </>;
}
