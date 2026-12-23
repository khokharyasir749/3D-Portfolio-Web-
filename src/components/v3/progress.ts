import { useEffect, type RefObject } from 'react';
import { motionValue, useMotionValue, type MotionValue } from 'framer-motion';

/** Scroll positions where progress is 0 and 1, from an element's top, height and the window height. */
type Span = (top: number, height: number, vh: number) => [number, number];
/** While the section is pinned: from its top reaching the top of the window to its end reaching the bottom. */
export const PINNED: Span = (t, h, vh) => [t, t + h - vh];
/** From the first pixel in view until its end reaches the bottom of the window. */
export const ENTERING: Span = (t, h, vh) => [t - vh, t + h - vh];

/** A pinned section that keeps still for one more screen while the next one slides over it: its own part, then that screen. */
export const HELD: Span = (t, h, vh) => [t, t + h - vh * 2];
export const COVERED: Span = (t, h, vh) => [t + h - vh * 2, t + h - vh];

interface Track {
  el: HTMLElement;
  span: Span;
  value: MotionValue<number>;
  from: number;
  to: number;
}

/** The page's scroll position. */
export const pageY = motionValue(0);

/*
 * One listener for the whole page. Positions are measured when the layout changes, not while scrolling,
 * so a scroll frame is only arithmetic, and a section that is out of view costs nothing.
 */
const tracks = new Set<Track>();
let stop: (() => void) | null = null;
let queued = 0;

const place = (t: Track) => t.value.set(Math.min(1, Math.max(0, (pageY.get() - t.from) / Math.max(1, t.to - t.from))));
const measure = () => {
  queued = 0;
  const y = window.scrollY;
  pageY.set(y);
  tracks.forEach((t) => {
    const r = t.el.getBoundingClientRect();
    [t.from, t.to] = t.span(r.top + y, t.el.offsetHeight, window.innerHeight);
  });
  tracks.forEach(place);
};
const remeasure = () => {
  if (!queued) queued = requestAnimationFrame(measure);
};
const onScroll = () => {
  const y = window.scrollY;
  if (y === pageY.get()) return;
  pageY.set(y);
  tracks.forEach(place);
};

const start = () => {
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', remeasure);
  const ro = new ResizeObserver(remeasure);
  ro.observe(document.body);
  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', remeasure);
    ro.disconnect();
    cancelAnimationFrame(queued);
    queued = 0;
  };
};

/** How far the page has scrolled through an element, 0 to 1. */
export const useProgress = (ref: RefObject<HTMLElement>, span: Span): MotionValue<number> => {
  const value = useMotionValue(0);
  useEffect(() => {
    if (!ref.current) return;
    const track: Track = { el: ref.current, span, value, from: 0, to: 1 };
    tracks.add(track);
    stop ??= start();
    remeasure();
    return () => {
      tracks.delete(track);
      if (!tracks.size) {
        stop?.();
        stop = null;
      }
    };
    // spans are constants
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, value]);
  return value;
};
