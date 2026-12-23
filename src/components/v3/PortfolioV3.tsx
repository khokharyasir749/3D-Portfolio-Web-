import React, { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import {
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from 'framer-motion';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { About } from './About';
import { Btn } from './Btn';
import { CaseStudy, type Opened } from './CaseStudy';
import { Contact } from './Contact';
import { Desk } from './Desk';
import { Tools } from './Tools';
import { frontBoard, toBox } from './helixLayout';
import { Journey } from './Journey';
import Helix from './Helix';
import { Nav } from './Nav';
import { Services } from './Services';
import { all, featured, mid, more, statement, type OpenWork, type Work } from './content';
import { CursorLabel, Cut, LiveLetters, Rising, ScrubText, useMagnets, usePointer, useScrub } from './motion';
import { COVERED, HELD, PINNED, useProgress } from './progress';
import './v3.css';

/* ---------- Hero ---------- */

const Hero: React.FC<{ still: boolean }> = ({ still }) => {
  const ref = useRef<HTMLElement>(null);
  const p = useProgress(ref, PINNED);
  const pointer = usePointer(still);
  const backDrift = useTransform(pointer.x, (v) => v * 16);
  const frontDrift = useTransform(pointer.x, (v) => v * -26);
  const figureX = useTransform(pointer.x, (v) => v * -11);
  const figureY = useTransform(pointer.y, (v) => v * -7);
  const lightX = useTransform(pointer.x, (v) => `${v * 26}vw`);
  const lightY = useTransform(pointer.y, (v) => `${v * 20}svh`);
  const backY = useScrub(p, [0, 0.5], ['0%', '-70%']);
  const frontY = useScrub(p, [0, 0.45], ['0%', '130%']);
  const nameFade = useScrub(p, [0.2, 0.46], [1, 0]);
  const scale = useScrub(p, [0, 0.85], [1, 1.42]);
  const x = useScrub(p, [0.1, 0.6], ['0%', '46%']);
  const sink = useScrub(p, [0, 0.14], [0, 1]); // on phones the intro panel leaves, so the figure settles to the floor
  const introFade = useScrub(p, [0, 0.13], [1, 0]);
  const introEvents = useTransform(p, (v) => (v > 0.1 ? 'none' : 'auto'));
  const dusk = useScrub(p, [0.3, 0.95], [0, 1]);
  const sayFade = useScrub(p, [0.36, 0.44], [0, 1]);

  return (
    <section id="home" ref={ref} className={still ? 'hero hero-still' : 'hero'}>
      <div className="hero-stage">
        <motion.div className="hero-light" style={{ x: lightX, y: lightY }} />
        <h1 className="sr-only">Yasir Khokhar, full-stack developer</h1>
        <motion.div className="hero-name hero-back" aria-hidden="true" style={still ? undefined : { y: backY, opacity: nameFade }}>
          <motion.span className="drift" style={{ x: backDrift }}>
            <LiveLetters text="YASIR" spread={still ? undefined : p} />
          </motion.span>
        </motion.div>
        <motion.div className="hero-figure" style={still ? undefined : ({ scale, x, '--sink': sink } as MotionStyle)}>
          <motion.div className="hero-person" style={{ x: figureX, y: figureY }}>
            <img src="/work/yasir.webp" alt="Yasir Khokhar in a navy suit" {...{ fetchpriority: 'high' }} width={870} height={1316} />
          </motion.div>
        </motion.div>
        <motion.div className="hero-name hero-front" aria-hidden="true" style={still ? undefined : { y: frontY, opacity: nameFade }}>
          <motion.span className="drift" style={{ x: frontDrift }}>
            <LiveLetters text="KHOKHAR" spread={still ? undefined : p} />
          </motion.span>
        </motion.div>
        <motion.div className="hero-dusk" style={{ opacity: still ? 0 : dusk }} />
        <motion.div className="hero-intro" style={still ? undefined : { opacity: introFade, pointerEvents: introEvents }}>
          <p>Full-stack developer in Lahore. I build online stores, business software and 3D websites.</p>
          <div>
              <Btn kind="hot" href="#contact">
                Get in touch
              </Btn>
              <Btn kind="line" href="#work">
                See the work
              </Btn>
          </div>
        </motion.div>
        {!still && (
          <motion.p className="hero-say" style={{ opacity: sayFade }}>
            <ScrubText p={p} text={statement} from={0.42} to={0.88} />
          </motion.p>
        )}
      </div>
      {still && <p className="hero-say">{statement}</p>}
    </section>
  );
};

/* ---------- Work: scroll-driven helix ---------- */

const LAST = featured.length - 1;
/** Holds on each project, then sweeps to the next. */
const dwell = (v: number) => {
  const s = Math.min(Math.max(v, 0), 1) * LAST;
  const i = Math.floor(s);
  const t = Math.min(Math.max((s - i - 0.12) / 0.76, 0), 1);
  return Math.min(i + t * t * (3 - 2 * t), LAST);
};

const WorkList: React.FC<{ onOpen: OpenWork }> = ({ onOpen }) => (
  <div className="work-list">
    {featured.map((w) => (
      <button key={w.id} onClick={(e) => onOpen(w, toBox(e.currentTarget.querySelector('img')!))}>
        <img src={mid(w.image)} alt="" loading="lazy" decoding="async" />
        <strong>{w.name}</strong>
        <span>{w.line}</span>
      </button>
    ))}
  </div>
);

/** On its own so that a change of project redraws two captions, not the whole reel. */
const Caption = memo<{ w: Work; i: number; at: -1 | 0 | 1; onOpen: (i: number) => void }>(({ w, i, at, onOpen }) => (
  <div className="reel-caption" data-on={at === 0} data-past={at < 0}>
    <h3>
      <Cut text={w.name} />
    </h3>
    <p>{w.line}</p>
    <Btn kind="light" onClick={() => onOpen(i)}>
      Open case study
    </Btn>
  </div>
));
const Reel3D = memo(Helix);

const WorkReel: React.FC<{ onOpen: OpenWork }> = ({ onOpen }) => {
  const ref = useRef<HTMLDivElement>(null);
  const scrollYProgress = useProgress(ref, HELD);
  const covered = useProgress(ref, COVERED);
  const sinkY = useTransform(covered, (v) => `${v * -16}%`);
  const shade = useTransform(covered, (v) => v * 0.6);
  const progress = useTransform(scrollYProgress, dwell);
  const room = useScrub(progress, featured.map((_, i) => i), featured.map((w) => w.room!));
  const [active, setActive] = useState(0);
  // once the first screen is complete, while the visitor is still reading it
  const [near, setNear] = useState(false);
  useEffect(() => {
    let t = 0;
    const soon = () => (t = window.setTimeout(() => setNear(true), 500));
    if (document.readyState === 'complete') soon();
    else window.addEventListener('load', soon, { once: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener('load', soon);
    };
  }, []);
  const visible = useInView(ref);
  useMotionValueEvent(progress, 'change', (v) => setActive(Math.round(v)));
  const canvas = useRef<HTMLDivElement>(null);
  const open = useCallback((i: number) => onOpen(featured[i], frontBoard(toBox(canvas.current!), featured[i].ratio)), [onOpen]);

  const goTo = (i: number) => {
    const el = ref.current!;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.dispatchEvent(new CustomEvent('v3:scroll', { detail: top + (i / LAST) * (el.offsetHeight - window.innerHeight * 2) }));
  };

  return (
    <div ref={ref} className="reel" style={{ height: `${featured.length * 95 + 100}svh` }}>
      <motion.div className="reel-stage" style={{ backgroundColor: room, y: sinkY }}>
        <div ref={canvas} className="reel-canvas">
          {near && <Reel3D progress={progress} active={visible} onOpen={open} />}
        </div>
        <div className="reel-captions">
          {featured.map((w, i) => (
            <Caption key={w.id} w={w} i={i} at={Math.sign(i - active) as -1 | 0 | 1} onOpen={open} />
          ))}
        </div>
        <nav className="reel-nav" aria-label="Projects">
          {featured.map((w, i) => (
            <button key={w.id} aria-current={i === active} onClick={() => goTo(i)}>
              <span>{w.name}</span>
            </button>
          ))}
        </nav>
        <motion.i className="reel-shade" style={{ opacity: shade }} />
      </motion.div>
    </div>
  );
};

const WorkSection: React.FC<{ still: boolean; onOpen: OpenWork }> = ({ still, onOpen }) => (
  <section id="work" className="work" aria-label="Selected work">
    <h2 className="sr-only">Selected work</h2>
    {still ? (
      <WorkList onOpen={onOpen} />
    ) : (
      <ErrorBoundary name="WorkReel" fallback={<WorkList onOpen={onOpen} />}>
        <WorkReel onOpen={onOpen} />
      </ErrorBoundary>
    )}
  </section>
);

/* ---------- Other projects: panels that open towards the pointer ---------- */

const Panel: React.FC<{
  w: Work;
  i: number;
  p: MotionValue<number>;
  open: boolean;
  onEnter: () => void;
  onOpen: OpenWork;
}> = ({ w, i, p, open, onEnter, onOpen }) => {
  const y = useScrub(p, [0, 1], [70 + ((i * 5) % 7) * 34, 0]);
  // the picture slides under the pointer; the stylesheet's transition does the easing
  const look = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(2));
    e.currentTarget.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(2));
  };
  return (
    <motion.li data-open={open} style={{ y }}>
      <button onClick={(e) => onOpen(w, toBox(e.currentTarget))} onPointerEnter={(e) => e.pointerType === 'mouse' && onEnter()} onPointerMove={look} onFocus={onEnter} data-cursor="Open">
        <img src={mid(w.image)} alt="" loading="lazy" decoding="async" />
        <span className="panel-tab" aria-hidden="true">
          {w.name}
        </span>
        <span className="panel-text">
          <strong>{w.name}</strong>
          <span>{w.line}</span>
        </span>
      </button>
    </motion.li>
  );
};

const Index: React.FC<{ still: boolean; onOpen: OpenWork }> = ({ still, onOpen }) => {
  const ref = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(0);
  const scrollYProgress = useProgress(ref, (t, _, vh) => [t - vh, t - vh * 0.25]);
  const rest = useMotionValue(1);
  const title = useRef<HTMLHeadingElement>(null);
  const titleIn = useProgress(title, (t, _, vh) => [t - vh * 0.98, t - vh * 0.5]);
  return (
    <section className="index mist">
      <h2 ref={title}>{still ? 'Also built' : <Rising p={titleIn} text="Also built" />}</h2>
      <ul ref={ref}>
        {more.map((w, i) => (
          <Panel
            key={w.id}
            w={w}
            i={i}
            p={still ? rest : scrollYProgress}
            open={i === open}
            onEnter={() => setOpen(i)}
            onOpen={onOpen}
          />
        ))}
      </ul>
    </section>
  );
};

/* ---------- Page ---------- */

export const PortfolioV3: React.FC = () => {
  const still = !!useReducedMotion();
  const [opened, setOpened] = useState<Opened | null>(null);
  const open = useCallback<OpenWork>((work, from) => {
    const [w, h] = [window.innerWidth, window.innerHeight];
    setOpened({ work, from: from ?? { left: w * 0.3, top: h * 0.3, width: w * 0.4, height: h * 0.4 } });
  }, []);
  const close = useCallback(() => setOpened(null), []);
  const work = opened?.work;
  useMagnets(still);
  const lenis = useRef<Lenis | null>(null);

  useLayoutEffect(() => {
    // how long the entrance has been playing in the markup that came with the page
    const since = (window as { heroSince?: number }).heroSince;
    if (since) document.documentElement.style.setProperty('--seen', `${(performance.now() - since) / 1000}s`);
    // the entrance waits for the typeface; index.html does the same for the markup it carries
    document.fonts.load('800 1em Archivo').finally(() => document.documentElement.classList.add('go'));
    // a link straight to a section: the section only exists from now on
    if (window.scrollY < 2 && /^#[a-z]+$/.test(window.location.hash)) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    document.title = 'Yasir Khokhar, full-stack developer';
    root.classList.add('v3-page');
    return () => root.classList.remove('v3-page');
  }, []);

  useEffect(() => {
    const l = still ? null : new Lenis({ autoRaf: true, anchors: true, lerp: 0.1 });
    lenis.current = l;
    const jump = (e: Event) => {
      const y = (e as CustomEvent<number>).detail;
      if (l) l.scrollTo(y, { duration: 1.4 });
      else window.scrollTo(0, y);
    };
    window.addEventListener('v3:scroll', jump);
    return () => {
      window.removeEventListener('v3:scroll', jump);
      l?.destroy();
      lenis.current = null;
    };
  }, [still]);

  useEffect(() => {
    if (!work) return;
    lenis.current?.stop();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
      lenis.current?.start();
    };
  }, [work]);

  const next = work ? all[(all.findIndex((w) => w.id === work.id) + 1) % all.length] : null;

  return (
    <div className="v3">
      <Nav />
      <CursorLabel />
      <main>
        <Hero still={still} />
        <WorkSection still={still} onOpen={open} />
        <Index still={still} onOpen={open} />
        <Services still={still} onOpen={open} />
        <Tools still={still} onOpen={open} />
        <Journey still={still} />
        <Desk still={still} onOpen={open} />
        <About still={still} />
        <Contact still={still} />
      </main>
      <CaseStudy opened={opened} next={next} onOpen={open} onClose={close} />
    </div>
  );
};

export default PortfolioV3;
