import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  motion,
  transform,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';

/**
 * Maps scroll progress to a value and holds the end values outside the range.
 * Passing a function keeps framer-motion from handing the fade to a native
 * scroll timeline, which drifts back to the resting style past the last stop.
 */
export const useScrub = <T extends string | number>(p: MotionValue<number>, input: number[], output: T[]) => {
  const map = transform(input, output);
  return useTransform(p, (v: number) => map(v)) as MotionValue<any> as MotionValue<T extends number ? number : string>;
};

export const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const WIDE = '(min-width: 861px) and (min-height: 600px)';
/** Room enough for the pinned, side-by-side layouts. */
export const useWide = () =>
  useSyncExternalStore(
    (done) => {
      const m = window.matchMedia(WIDE);
      m.addEventListener('change', done);
      return () => m.removeEventListener('change', done);
    },
    () => window.matchMedia(WIDE).matches,
  );

/**
 * A section that slides over the last one has round top corners. Once they are above the window the rounding is
 * switched off: a rounded clip over moving layers costs every frame, seen or not.
 */
export const useSquared = (ref: React.RefObject<HTMLElement>, p: MotionValue<number>) =>
  useMotionValueEvent(p, 'change', (v) => {
    ref.current?.toggleAttribute('data-squared', v > 0.03);
  });

/** Pointer position across the window, -1 to 1 on both axes, eased. */
export const usePointer = (still: boolean) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  useEffect(() => {
    if (still || !finePointer()) return;
    const move = (e: PointerEvent) => {
      x.set((e.clientX / window.innerWidth) * 2 - 1);
      y.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [still, x, y]);
  const spring = { stiffness: 70, damping: 18, mass: 0.6 };
  return { x: useSpring(x, spring), y: useSpring(y, spring) };
};

const Word: React.FC<{ p: MotionValue<number>; from: number; to: number; children: string }> = ({ p, from, to, children }) => {
  const opacity = useScrub(p, [from, to], [0.16, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
};

/** Lights a sentence up word by word between two points of a scroll progress. */
export const ScrubText: React.FC<{ p: MotionValue<number>; text: string; from?: number; to?: number }> = ({
  p,
  text,
  from = 0,
  to = 1,
}) => {
  const words = text.split(' ');
  const span = (to - from) / words.length;
  return (
    <>
      {words.map((w, i) => (
        <Word key={i} p={p} from={from + i * span} to={from + (i + 1.6) * span}>
          {w}
        </Word>
      ))}
    </>
  );
};

const Letter: React.FC<{ p?: MotionValue<number>; offset: number; i: number; children: string }> = ({ p, offset, i, children }) => {
  const rest = useMotionValue(0);
  const x = useScrub(p ?? rest, [0, 0.5], ['0em', `${offset * 0.42}em`]);
  return (
    <motion.span className="letter" style={{ x }}>
      <span style={{ '--i': i } as React.CSSProperties}>{children === ' ' ? '\u00a0' : children}</span>
    </motion.span>
  );
};

/** Big lettering whose glyphs stretch towards the pointer; `spread` pushes them apart on scroll. */
export const LiveLetters: React.FC<{ text: string; spread?: MotionValue<number> }> = ({ text, spread }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!finePointer() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const letters = [...el.querySelectorAll<HTMLElement>('.letter > span')];
    const level = letters.map(() => 0);
    let mx = -9999;
    let my = -9999;
    let raf = 0;
    const tick = () => {
      raf = 0;
      // read everything first, then write
      const target = letters.map((l) => {
        const r = l.parentElement!.getBoundingClientRect();
        const reach = Math.max(r.height * 1.5, 160);
        const d = Math.hypot(mx - (r.left + r.width / 2), my - (r.top + r.height / 2));
        return Math.max(0, 1 - d / reach) ** 1.5;
      });
      let busy = false;
      letters.forEach((l, i) => {
        level[i] += (target[i] - level[i]) * 0.14;
        if (Math.abs(target[i] - level[i]) > 0.002) busy = true;
        l.style.setProperty('--k', level[i].toFixed(3));
      });
      if (busy) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      wake();
    };
    const io = new IntersectionObserver(([e]) => {
      window.removeEventListener('pointermove', move);
      if (e.isIntersecting) window.addEventListener('pointermove', move, { passive: true });
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <span ref={ref} className="letters">
      {[...text].map((c, i) => (
        <Letter key={i} i={i} p={spread} offset={i - (text.length - 1) / 2}>
          {c}
        </Letter>
      ))}
    </span>
  );
};

/** Text cut into letters that the stylesheet rolls in and out one by one. */
export const Cut: React.FC<{ text: string }> = ({ text }) => {
  let i = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((w, k) => (
          <React.Fragment key={k}>
            {k > 0 && ' '}
            <span className="mask">
              {[...w].map((c, n) => (
                <span key={n} style={{ '--i': i++ } as React.CSSProperties}>
                  {c}
                </span>
              ))}
            </span>
          </React.Fragment>
        ))}
      </span>
    </>
  );
};

/**
 * A headline whose letters climb out of their line one after another once the scroll reaches it, and sink back if it leaves.
 * The scroll only throws the switch: the movement itself is a transition, so it never waits for the main thread.
 */
export const Rising: React.FC<{ p: MotionValue<number>; text: string }> = ({ p, text }) => {
  const [on, setOn] = useState(false);
  const check = (v: number) => setOn((was) => (was ? v > 0.02 : v > 0.3));
  useMotionValueEvent(p, 'change', check);
  useEffect(() => check(p.get()), [p]);
  return (
    <span className="rising" data-on={on}>
      <Cut text={text} />
    </span>
  );
};

/** Pointer position over one element, -1 to 1 from its middle, eased; back to the middle when it leaves. */
export const useLean = (still: boolean) => {
  const spring = { stiffness: 110, damping: 17, mass: 0.7 };
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);
  const box = useRef<DOMRect | null>(null);
  const on = {
    onPointerEnter: (e: React.PointerEvent) => {
      box.current = e.currentTarget.getBoundingClientRect();
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (still || e.pointerType !== 'mouse') return;
      const r = (box.current ??= e.currentTarget.getBoundingClientRect());
      x.set(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)));
      y.set(Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)));
    },
    onPointerLeave: () => {
      box.current = null;
      x.set(0);
      y.set(0);
    },
  };
  return { x, y, on };
};

/** Buttons lean towards the pointer, and their new colour spreads from where it came in. One set of listeners for all. */
export const useMagnets = (still: boolean) => {
  useEffect(() => {
    if (!finePointer()) return;
    let el: HTMLElement | null = null;
    let r = { left: 0, top: 0, width: 1, height: 1 };
    const spot = (e: PointerEvent) => {
      el!.style.setProperty('--x', `${e.clientX - r.left}px`);
      el!.style.setProperty('--y', `${e.clientY - r.top}px`);
    };
    const over = (e: PointerEvent) => {
      const hit = (e.target as Element).closest?.<HTMLElement>('.btn') ?? null;
      if (hit === el) return;
      if (el) {
        spot(e); // the colour drains towards the side the pointer left by
        el.style.translate = '';
      }
      el = hit;
      if (el) {
        r = el.getBoundingClientRect();
        spot(e);
      }
    };
    const move = (e: PointerEvent) => {
      if (!el || still) return;
      const x = (e.clientX - r.left - r.width / 2) * 0.16;
      const y = (e.clientY - r.top - r.height / 2) * 0.3;
      el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    };
    window.addEventListener('pointerover', over, { passive: true });
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointerover', over);
      window.removeEventListener('pointermove', move);
      if (el) el.style.translate = '';
    };
  }, [still]);
};

/** A small label that trails the pointer over anything with data-cursor. */
export const CursorLabel: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!finePointer()) return;
    let [x, y, tx, ty, raf] = [0, 0, 0, 0, 0];
    const tick = () => {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      el.style.translate = `${x}px ${y}px`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      const hit = (e.target as Element).closest?.<HTMLElement>('[data-cursor]');
      const label = hit?.dataset.cursor;
      if (label) el.textContent = label;
      el.dataset.on = String(!!label);
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const press = () => (el.dataset.on = 'false');
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('click', press);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('click', press);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <div ref={ref} className="cursor-label" aria-hidden="true" />;
};
