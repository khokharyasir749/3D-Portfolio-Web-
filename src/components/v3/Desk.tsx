import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView, useMotionValue, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { Btn } from './Btn';
import { all, type OpenWork } from './content';
import { toBox } from './helixLayout';
import { useScrub } from './motion';
import { COVERED, useProgress } from './progress';

/** Screens of scroll in which the section grows to fill the window. Matches .desk-live in the CSS. */
const GATE = 0.9;
const PHOTO = { w: 1672, h: 941 };
/** Corners of the third monitor's screen in photo pixels: top left, top right, bottom right, bottom left. */
const SCREEN = [
  [750.5, 322.5],
  [1012.8, 333.4],
  [1013.8, 522.2],
  [753, 532.2],
];

/** FlightOne plays on the monitor while the camera pulls back: [picture, start and end of its fade in]. */
const SCENES: [string, number, number][] = [
  ['/work/flightone-2.webp', -2, -1],
  ['/work/flightone-3.webp', 0.08, 0.15],
  ['/work/flightone-4.webp', 0.27, 0.34],
  ['/work/flightone-1.webp', 0.45, 0.52],
];
/** Projects that can be put on the monitor, with the screen each one shows. */
const PICKS = [
  { id: 'flightone', src: '' },
  { id: 'stock', src: '/work/stock-1.webp' },
  { id: 'syncspace', src: '/work/syncspace-1.webp' },
  { id: 'shopsphere', src: '/work/shopsphere-1.webp' },
  { id: 'sillage', src: '/work/sillage.webp' },
].map((k) => ({ ...k, work: all.find((w) => w.id === k.id)! }));

const Scene: React.FC<{ p: MotionValue<number>; i: number }> = ({ p, i }) => {
  const [src, a, b] = SCENES[i];
  const covered = SCENES[i + 1]?.[2] ?? 2;
  // just above 0 shortly before its turn, so the picture is on the graphics card when the fade starts
  const opacity = useTransform(p, (v: number) =>
    v >= covered || v < a - 0.1 ? 0 : Math.min(1, Math.max(0.001, (v - a) / (b - a))),
  );
  return <motion.img src={src} alt="" decoding="async" style={{ opacity }} />;
};

/** The perspective that lays a w by h rectangle onto four corners (row-major 3x3). */
const perspective = (w: number, h: number, [a, b, c, d]: number[][]) => {
  const [dx1, dx2, dx3] = [b[0] - c[0], d[0] - c[0], a[0] - b[0] + c[0] - d[0]];
  const [dy1, dy2, dy3] = [b[1] - c[1], d[1] - c[1], a[1] - b[1] + c[1] - d[1]];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const k = (dx1 * dy3 - dx3 * dy1) / det;
  return [
    (b[0] - a[0] + g * b[0]) / w, (d[0] - a[0] + k * d[0]) / h, a[0],
    (b[1] - a[1] + g * b[1]) / w, (d[1] - a[1] + k * d[1]) / h, a[1],
    g / w, k / h, 1,
  ];
};

/** Where everything sits for one window size. */
const measure = (vw: number, vh: number) => {
  const R = PHOTO.w / PHOTO.h;
  const wide = vw > 860;
  const w = wide ? Math.max(vw, vh * R) : vh * 0.64 * R;
  const h = w / R;
  // wide: fill the window and keep the desk in view; phones: start at the left edge of the project's monitor
  const left = wide ? (vw - w) / 2 : Math.max(vw - w, w * -0.44);
  const top = wide ? vh - h : 0;
  const unit = w / PHOTO.w;
  const corners = SCREEN.map(([x, y]) => [x * unit, y * unit]);
  const cx = corners.reduce((s, c) => s + c[0], 0) / 4;
  const cy = corners.reduce((s, c) => s + c[1], 0) / 4;
  const [qw, qh] = [260 * unit, 189 * unit];
  const zoom = Math.max(vw / qw, vh / qh) * 1.12;
  const [sw, sh] = [Math.round(qw * zoom), Math.round(qh * zoom)];
  // where the camera goes when a project is picked: close to the monitor, clear of the text
  const near = wide ? { s: (vw * 0.42) / qw, x: vw * 0.71, y: vh * 0.43 } : { s: (vw * 0.88) / qw, x: vw / 2, y: vh * 0.23 };
  return { w, h, left, top, cx, cy, zoom, near, sw, sh, m: perspective(sw, sh, corners), vw, vh };
};

/** Starts inside a running project, pulls back until it is one monitor on the desk, then lets you change what it shows. */
export const Desk: React.FC<{ still: boolean; onOpen: OpenWork }> = ({ still, onOpen }) => {
  const ref = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const monitor = useRef<HTMLDivElement>(null);
  const [pick, setPick] = useState(0);
  const [close, setClose] = useState(false);
  const [seen, setSeen] = useState<number[]>([]); // pictures are only fetched once asked for
  const lean = useSpring(0, { stiffness: 60, damping: 17 });
  const [g, setG] = useState(() => measure(window.innerWidth, window.innerHeight));
  // the section lies over the end of the journey: first it grows out of its vanishing point, then the camera pulls back
  const gate = useProgress(ref, (t, _, vh) => [t, t + vh * GATE]);
  const scrollYProgress = useProgress(ref, (t, h, vh) => [t + vh * GATE, t + h - vh * 2]);
  const covered = useProgress(ref, COVERED);
  const grow = useTransform(gate, (v) => 0.05 ** (1 - v));
  const appear = useTransform(gate, (v) => Math.min(1, Math.max(0, (v - 0.3) / 0.2)));
  const there = useTransform(gate, (v) => (v < 0.3 ? 'hidden' : 'visible'));
  const lift = useTransform([gate, covered], ([a, b]: number[]) => `${(1 - a) * -4 - b * 16}%`);
  const dusk = useTransform(covered, (v) => v * 0.6);
  const near = useInView(ref, { once: true, margin: '250% 0px' }); // the pictures wait until the visitor is close;
  const end = useMotionValue(1);
  const p = still ? end : scrollYProgress;

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setG(measure(e.contentRect.width, e.contentRect.height)));
    ro.observe(stage.current!);
    return () => ro.disconnect();
  }, []);

  const camera = useMemo(
    () => ([v, l]: number[]) => {
      const t = Math.min(1, Math.max(0, (v - 0.1) / 0.62));
      const e = t * t * (3 - 2 * t);
      const s = g.zoom ** (1 - e); // equal steps of zoom feel like a steady camera
      const k = (s - 1) / (g.zoom - 1);
      const nx = g.left + g.cx;
      const ny = g.top + g.cy;
      const [px, py] = [nx + (g.vw / 2 - nx) * k, ny + (g.vh / 2 - ny) * k];
      const q = l * Math.min(1, Math.max(0, (v - 0.72) / 0.1)); // scrolling back up lets go of the close view
      const z = s * (g.near.s / s) ** q;
      return { s: z, x: px + (g.near.x - px) * q - g.cx * z, y: py + (g.near.y - py) * q - g.cy * z };
    },
    [g],
  );
  const room = useTransform([p, lean], (v: number[]) => {
    const { s, x, y } = camera(v);
    return `translate(${x}px, ${y}px) scale(${s})`;
  });
  // The screen is laid out at full size and only ever scaled down, so it stays sharp when it fills the window.
  const screen = useTransform([p, lean], (v: number[]) => {
    const { s, x, y } = camera(v);
    const [a, b, c, d, e, f, i, j] = g.m;
    const col = (n: number, m: number, q: number) => [s * n + x * q, s * m + y * q, 0, q];
    return `matrix3d(${[...col(a, d, i), ...col(b, e, j), 0, 0, 1, 0, ...col(c, f, 1)].join()})`;
  });
  const shade = useScrub(p, [0.46, 0.74], [0, 1]);
  const wideShade = useTransform([shade, lean], ([a, l]: number[]) => a * (1 - Math.min(1, Math.max(0, l)))); // off the monitor up close
  const y = useScrub(p, [0.56, 0.8], [90, 0]);
  const opacity = useScrub(p, [0.56, 0.74], [0, 1]);

  const show = (i: number) => {
    const near = i !== pick || !close; // the same button again steps back from the monitor
    setPick(i);
    setClose(near);
    setSeen((s) => (s.includes(i) ? s : [...s, i]));
    if (still) lean.jump(near ? 1 : 0);
    else lean.set(near ? 1 : 0);
  };
  const { work } = PICKS[pick];

  return (
    <section ref={ref} className={still ? 'desk' : 'desk desk-live'} aria-labelledby="desk-title">
      <motion.div ref={stage} className="desk-stage" style={still ? undefined : { scale: grow, y: lift, opacity: appear, visibility: there }}>
        <motion.img
          className="desk-room"
          src={near ? '/work/desk.webp' : undefined}
          alt="A developer seen from behind at a white desk with four monitors"
          decoding="async"
          style={{ width: g.w, height: g.h, transform: room }}
        />
        <motion.div ref={monitor} className="desk-screen" style={{ width: g.sw, height: g.sh, transform: screen }}>
          {near && SCENES.map((s, i) => <Scene key={s[0]} p={p} i={i} />)}
          {PICKS.map(({ id, src }, i) => src && seen.includes(i) && <img key={id} className={i === pick ? 'is-on' : ''} src={src} alt="" />)}
        </motion.div>
        <motion.div className="desk-shade" style={{ opacity: shade }} />
        <motion.div className="desk-shade desk-shade-wide" style={{ opacity: wideShade }} />
        <motion.div className="desk-text" style={{ y, opacity }}>
          <h2 id="desk-title">Behind the screen</h2>
          <p>Code on one monitor, the running app on the next. Pick a project to put it on the screen.</p>
          <div className="desk-picks" role="group" aria-label="Project on the monitor">
            {PICKS.map((k, i) => (
              <button key={k.id} aria-pressed={close && i === pick} className={i === pick ? 'is-on' : ''} onClick={() => show(i)}>
                {k.work.name}
              </button>
            ))}
          </div>
          <Btn kind="light" onClick={() => onOpen(work, toBox(monitor.current!))}>
            {`Open ${work.name}`}
          </Btn>
        </motion.div>
        {!still && <motion.i className="reel-shade" style={{ opacity: dusk }} />}
      </motion.div>
    </section>
  );
};
