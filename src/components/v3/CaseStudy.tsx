import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, type Variants } from 'framer-motion';
import { Btn } from './Btn';
import { mid, type OpenWork, type Work } from './content';
import { toBox, type Box } from './helixLayout';
import { useScrub } from './motion';

export interface Opened {
  work: Work;
  /** the picture on the page this case study grows out of */
  from: Box;
}

interface Props {
  opened: Opened | null;
  next: Work | null;
  onOpen: OpenWork;
  onClose: () => void;
}

const EASE = [0.7, 0, 0.15, 1] as const;
const OUT = [0.16, 1, 0.3, 1] as const;
const TIME = 0.95;

const cut = (b: Box) => {
  const side = (v: number) => `${Math.max(0, Math.round(v))}px`;
  const [right, bottom] = [window.innerWidth - b.left - b.width, window.innerHeight - b.top - b.height];
  return `inset(${side(b.top)} ${side(right)} ${side(bottom)} ${side(b.left)} round 12px)`;
};
const OPEN = 'inset(0px 0px 0px 0px round 0px)';

/** A screenshot that unrolls and settles while it is scrolled into view. */
const Shot: React.FC<{ src: string; alt: string; box: React.RefObject<HTMLDivElement>; still: boolean }> = ({ src, alt, box, still }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, container: box, offset: ['start end', 'start 35%'] });
  const clipPath = useScrub(p, [0, 0.9], ['inset(26% 12% 0% 12% round 28px)', 'inset(0% 0% 0% 0% round 14px)']);
  const scale = useScrub(p, [0, 1], [1.22, 1]);
  return (
    <div ref={ref} className="case-shot">
      <motion.div style={still ? undefined : { clipPath }}>
        <motion.img src={src} alt={alt} loading="lazy" decoding="async" style={still ? undefined : { scale }} />
      </motion.div>
    </div>
  );
};

const Sheet: React.FC<{ opened: Opened; next: Work | null; onOpen: OpenWork; onClose: () => void; layer: number }> = ({
  opened: { work, from },
  next,
  onOpen,
  onClose,
  layer,
}) => {
  const still = !!useReducedMotion();
  const sheet = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLImageElement>(null);
  const { scrollY } = useScroll({ container: sheet });
  const high = window.innerHeight;
  const headY = useScrub(scrollY, [0, high], [0, high * 0.28]);
  const coverY = useScrub(scrollY, [0, high], [0, high * 0.1]);
  const coverScale = useScrub(scrollY, [0, high], [1, 1.1]);

  useEffect(() => sheet.current?.focus({ preventScroll: true }), []);

  // The cover starts exactly over the picture that was clicked, then travels to its own place.
  useLayoutEffect(() => {
    if (still) return;
    const el = cover.current!;
    const to = toBox(el);
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    const s = Math.max(from.width / to.width, from.height / to.height);
    const run = el.animate([{ transform: `translate(${x}px, ${y}px) scale(${s})` }, { transform: 'none' }], {
      duration: TIME * 1000,
      easing: `cubic-bezier(${EASE.join()})`,
    });
    return () => run.cancel();
    // measured once, when the sheet opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // On window, so Escape still works after a click on plain text moves focus out.
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const f = sheet.current!.querySelectorAll<HTMLElement>('a[href], button');
    const [first, final] = [f[0], f[f.length - 1]];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet.current)) {
      e.preventDefault();
      final.focus();
    } else if (!e.shiftKey && document.activeElement === final) {
      e.preventDefault();
      first.focus();
    }
  };

  // Closing folds back into the picture; moving to the next project holds still underneath it.
  const variants: Variants = still
    ? { shut: { opacity: 0 }, open: { opacity: 1 }, gone: { opacity: 0 } }
    : {
        shut: { clipPath: cut(from) },
        open: { clipPath: OPEN, transition: { duration: TIME, ease: EASE } },
        gone: (home: Box | null) =>
          home
            ? { clipPath: cut(home), opacity: [1, 1, 0], transition: { duration: 0.6, ease: EASE, opacity: { duration: 0.6, times: [0, 0.75, 1] } } }
            : { opacity: 0.999, transition: { duration: TIME } },
      };
  const up = (delay: number) =>
    still ? {} : { initial: { y: 36, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { duration: 0.9, ease: OUT, delay } };

  return (
    <motion.div
      ref={sheet}
      className="v3 case"
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      aria-label={`${work.name}, case study`}
      data-lenis-prevent
      onKeyDown={onKeyDown}
      variants={variants}
      initial="shut"
      animate="open"
      exit="gone"
      style={{ zIndex: 60 + layer, '--room': work.room } as React.CSSProperties}
    >
      <button className="case-close" onClick={onClose}>
        Close
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="m2 2 12 12M14 2 2 14" />
        </svg>
      </button>
      <header className="case-head">
        <motion.div className="case-title" style={still ? undefined : { y: headY }}>
          <h2>
            {work.name.split(' ').map((w, i) => (
              <span key={i} className="mask">
                <motion.span
                  {...(!still && {
                    initial: { y: '110%', rotate: 6 },
                    animate: { y: '0%', rotate: 0 },
                    transition: { duration: 1.1, ease: OUT, delay: 0.42 + i * 0.09 },
                  })}
                >
                  {w}
                </motion.span>{' '}
              </span>
            ))}
          </h2>
          <motion.p {...up(0.66)}>{work.line}</motion.p>
          {(work.repo || work.site) && (
            <motion.div className="case-links" {...up(0.76)}>
              {work.site && (
                <Btn kind="light" href={work.site} away>
                  Visit the live site
                </Btn>
              )}
              {work.repo && (
                <Btn kind="light" href={work.repo} away>
                  Source code on GitHub
                </Btn>
              )}
            </motion.div>
          )}
        </motion.div>
        <motion.div className="case-cover" style={still ? undefined : { y: coverY, scale: coverScale }}>
          <img ref={cover} src={work.image} alt={`${work.name} screens`} style={{ aspectRatio: work.ratio, background: `url(${mid(work.image)}) 0 0 / cover` }} />
        </motion.div>
      </header>
      <div className="case-body">
        <p className="case-about">{work.about}</p>
        <div>
          <h3>What it does</h3>
          <ul>
            {work.points.map((p, i) => (
              <motion.li
                key={p}
                {...(!still && {
                  initial: { opacity: 0, x: 40 },
                  whileInView: { opacity: 1, x: 0 },
                  viewport: { once: true, margin: '0px 0px -8% 0px' },
                  transition: { duration: 0.8, ease: OUT, delay: i * 0.08 },
                })}
              >
                {p}
              </motion.li>
            ))}
          </ul>
          <h3>Built with</h3>
          <p>{work.stack.join(', ')}</p>
        </div>
      </div>
      {work.shots.length > 0 && (
        <div className="case-shots">
          {work.shots.map((s, i) => (
            <Shot key={s} src={s} alt={`${work.name}, screen ${i + 1}`} box={sheet} still={still} />
          ))}
        </div>
      )}
      {next && (
        <button
          className="case-next"
          style={{ '--room': next.room } as React.CSSProperties}
          onClick={(e) => onOpen(next, toBox(e.currentTarget.querySelector('img')!))}
        >
          <span>
            Next project
            <strong>{next.name}</strong>
          </span>
          <img src={next.image} alt="" loading="lazy" decoding="async" style={{ aspectRatio: next.ratio }} />
        </button>
      )}
    </motion.div>
  );
};

export const CaseStudy: React.FC<Props> = ({ opened, next, onOpen, onClose }) => {
  const isOpen = !!opened;
  // each project opens on a layer above the one it came from
  const [layer, setLayer] = useState(0);
  // closing always folds back into the picture on the page, however many projects were read
  const home = useRef<Box | null>(null);
  if (opened && layer === 0) home.current = opened.from;
  const go: OpenWork = (w, from) => {
    setLayer((n) => n + 1);
    onOpen(w, from);
  };
  useLayoutEffect(() => {
    if (!isOpen) return;
    const before = document.activeElement as HTMLElement | null;
    return () => {
      setLayer(0);
      before?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);
  return createPortal(
    <AnimatePresence custom={isOpen ? null : home.current}>
      {opened && (
        <Sheet key={`${opened.work.id}-${layer}`} opened={opened} next={next} onOpen={go} onClose={onClose} layer={layer} />
      )}
    </AnimatePresence>,
    document.body,
  );
};
