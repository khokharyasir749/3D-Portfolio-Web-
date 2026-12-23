import React, { useEffect, useRef } from 'react';
import { motion, useTransform } from 'framer-motion';
import { mid, more, type OpenWork, type Work } from './content';
import { toBox } from './helixLayout';
import { Rising, useScrub, useSquared, useWide } from './motion';
import { COVERED, ENTERING, HELD, useProgress } from './progress';

const TITLE = 'Also built';

const Shot: React.FC<{ w: Work; onOpen: OpenWork; big?: boolean }> = ({ w, onOpen, big }) => (
  <button onClick={(e) => onOpen(w, toBox(e.currentTarget.querySelector('img')!))}>
    <span className="shot-frame" data-cursor="Open">
      <img src={mid(w.image)} srcSet={big ? `${mid(w.image)} 960w, ${w.image} 1900w` : undefined} sizes={big ? 'min(50vw, 90svh)' : undefined} alt="" loading="lazy" decoding="async" style={{ aspectRatio: w.ratio }} />
    </span>
    <strong>{w.name}</strong>
    <span className="shot-line">{w.line}</span>
  </button>
);

/** Whole screens hung on a curved wall that turns past while the section is pinned. */
const Wall: React.FC<{ onOpen: OpenWork }> = ({ onOpen }) => {
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const p = useProgress(ref, HELD);
  useSquared(ref, p);
  const covered = useProgress(ref, COVERED);
  const sinkY = useTransform(covered, (v) => `${v * -16}%`);
  const shade = useTransform(covered, (v) => v * 0.6);
  const arrive = useProgress(ref, (t, _, vh) => [t - vh, t]);
  const titleIn = useProgress(ref, (t, _, vh) => [t - vh, t - vh * 0.2]);
  const run = useRef({ length: 0, middles: [] as number[] });

  useEffect(() => {
    const row = track.current!;
    const items = [...row.children] as HTMLElement[];
    let [vw, shown, raf, before] = [0, NaN, 0, 0];
    const goal = () => p.get() * run.current.length - (1 - arrive.get()) * vw * 0.42;
    const draw = (now: number) => {
      const dt = Math.min(0.05, before ? (now - before) / 1000 : 0.016);
      const to = goal();
      // glides after the scroll, so single wheel steps cannot be seen; a jump goes straight there
      shown = Number.isNaN(shown) || Math.abs(to - shown) > vw * 1.5 ? to : to + (shown - to) * Math.exp(-9 * dt);
      if (Math.abs(to - shown) < 0.1) shown = to;
      row.style.transform = `translate3d(${-shown}px, 0, 0)`;
      items.forEach((el, i) => {
        // 0 in the middle of the window, half at its edges; held once out of sight, where the wall would swing behind the eye
        const d = Math.min(1.2, Math.max(-1.2, (run.current.middles[i] - shown) / vw - 0.5));
        if (i) el.style.transform = `translate3d(0, 0, ${d * d * 380}px) rotateY(${d * -44}deg)`;
      });
      before = shown === to ? 0 : now;
      raf = shown === to ? 0 : requestAnimationFrame(draw);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const ro = new ResizeObserver(() => {
      vw = row.parentElement!.clientWidth;
      run.current = { length: Math.max(0, row.scrollWidth - vw), middles: items.map((el) => el.offsetLeft + el.offsetWidth / 2) };
      shown = NaN;
      wake();
    });
    ro.observe(row);
    ro.observe(row.parentElement!);
    const off = [p.on('change', wake), arrive.on('change', wake)];
    return () => {
      off.forEach((f) => f());
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [p, arrive]);

  /** Tabbing to a picture brings it to the middle. */
  const reach = (e: React.FocusEvent<HTMLElement>, i: number) => {
    if (!e.target.matches(':focus-visible')) return;
    const el = ref.current!;
    const { length, middles } = run.current;
    const at = Math.min(1, Math.max(0, (middles[i + 1] - window.innerWidth / 2) / length));
    window.dispatchEvent(
      new CustomEvent('v3:scroll', { detail: el.getBoundingClientRect().top + window.scrollY + at * (el.offsetHeight - window.innerHeight * 2) }),
    );
  };

  return (
    <section ref={ref} className="index index-wall mist">
      <motion.div className="wall-stage" style={{ y: sinkY }}>
        <ul ref={track} className="wall">
          <li className="wall-title">
            <h2>
              <Rising p={titleIn} text={TITLE} />
            </h2>
          </li>
          {more.map((w, i) => (
            <li key={w.id} className="shot" onFocus={(e) => reach(e, i)}>
              <Shot w={w} onOpen={onOpen} big />
            </li>
          ))}
        </ul>
        <motion.i className="reel-shade" style={{ opacity: shade }} />
      </motion.div>
    </section>
  );
};

/** Phones: one below the other, each tipping up into place as it comes in. */
const Tipped: React.FC<{ w: Work; still: boolean; onOpen: OpenWork }> = ({ w, still, onOpen }) => {
  const ref = useRef<HTMLLIElement>(null);
  const p = useProgress(ref, (t, _, vh) => [t - vh, t - vh * 0.45]);
  const rotateX = useScrub(p, [0, 1], [-38, 0]);
  const scale = useTransform(p, (v) => 0.88 + v * 0.12);
  return (
    <li ref={ref} className="shot">
      <motion.div style={still ? undefined : { rotateX, scale, transformPerspective: 900, transformOrigin: '50% 0%' }}>
        <Shot w={w} onOpen={onOpen} />
      </motion.div>
    </li>
  );
};
const Stack: React.FC<{ still: boolean; onOpen: OpenWork }> = ({ still, onOpen }) => {
  const ref = useRef<HTMLHeadingElement>(null);
  const p = useProgress(ref, ENTERING);
  return (
    <section className="index index-stack mist">
      <h2 ref={ref}>{still ? TITLE : <Rising p={p} text={TITLE} />}</h2>
      <ul>
        {more.map((w) => (
          <Tipped key={w.id} w={w} still={still} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  );
};

export const Gallery: React.FC<{ still: boolean; onOpen: OpenWork }> = ({ still, onOpen }) => {
  const wide = useWide();
  return wide && !still ? <Wall onOpen={onOpen} /> : <Stack still={still} onOpen={onOpen} />;
};
