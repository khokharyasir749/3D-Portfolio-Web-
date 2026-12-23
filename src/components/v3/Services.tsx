import React, { useRef } from 'react';
import { motion, useMotionValue, useMotionValueEvent, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { Btn } from './Btn';
import { all, services, type OpenWork } from './content';
import { toBox } from './helixLayout';
import { Rising, useLean, useScrub, useSquared } from './motion';
import { ENTERING, useProgress } from './progress';

type Live = MotionValue<number>;
/** Everything a picture reacts to: the scroll, the hover and where the pointer is on the card. */
interface Moves {
  p: Live;
  h: Live;
  x: Live;
  y: Live;
}

/* ---------- One live picture per service. `p` follows the scroll, `h` the hover (both 0 to 1) ---------- */

/** The finished page wiped over its wireframe: by the scroll, then by the pointer. */
const Draft: React.FC<{ p: Live }> = ({ p }) => {
  const byScroll = (v: number) => Math.min(100, Math.max(0, ((v - 0.1) / 0.8) * 100));
  const target = useMotionValue(byScroll(p.get()));
  const cut = useSpring(target, { stiffness: 160, damping: 26 });
  const held = useRef(false);
  useMotionValueEvent(p, 'change', (v) => {
    if (!held.current) target.set(byScroll(v));
  });
  // window and picture slide against each other: only transforms, so nothing is repainted
  const open = useTransform(cut, (v) => `${v - 100}%`);
  const hold = useTransform(cut, (v) => `${100 - v}%`);
  return (
    <div
      className="pic-draft"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        held.current = true;
        const r = e.currentTarget.getBoundingClientRect();
        target.set(((e.clientX - r.left) / r.width) * 100);
      }}
      onPointerLeave={() => {
        held.current = false;
        target.set(byScroll(p.get()));
      }}
    >
      <img src="/work/draft-wire.webp" alt="Line drawing of a store page" loading="lazy" decoding="async" />
      <motion.div style={{ x: open }}>
        <motion.img src="/work/draft-final.webp" alt="The same page finished" loading="lazy" decoding="async" style={{ x: hold }} />
        <i />
      </motion.div>
    </div>
  );
};

const LAYERS = ['/work/mid/inventory-3.webp', '/work/mid/inventory-2.webp', '/work/mid/inventory-1.webp'];
const Layer: React.FC<{ p: Live; h: Live; i: number; src: string }> = ({ p, h, i, src }) => {
  const z = useTransform([p, h], ([a, b]: number[]) => i * (6 + a * 96 + b * 58));
  return <motion.img src={src} alt="" loading="lazy" decoding="async" style={{ z }} />;
};
const Layers: React.FC<Moves> = ({ p, h, x, y }) => {
  const rotateX = useTransform([p, h, y], ([a, b, v]: number[]) => 14 + a * 36 + b * 4 - v * 9);
  const rotateZ = useTransform([p, h, x], ([a, b, v]: number[]) => a * -34 + b * 8 - v * 13);
  return (
    <div className="pic-layers" role="img" aria-label="Three screens of the inventory system, lifted apart">
      <motion.div style={{ rotateX, rotateZ }}>
        {LAYERS.map((src, i) => (
          <Layer key={src} p={p} h={h} i={i} src={src} />
        ))}
      </motion.div>
    </div>
  );
};

const RINGS = [
  ['lonetex-1', 'sillage', 'syncspace-1', 'bitehub-1', 'rag', 'smartlearn-1', 'stock-1', 'flightone'],
  ['bitehub-2', 'calculator-1', 'lonetex-3', 'rag', 'smartlearn-3', 'sillage', 'syncspace-1', 'stock-1'],
];
const Ring: React.FC<{ p: Live; h: Live; x: Live; row: number }> = ({ p, h, x, row }) => {
  const way = row ? 1 : -1;
  const rotateY = useTransform([p, h, x], ([a, b, v]: number[]) => way * (20 + a * 150 + b * 45) + v * 24);
  return (
    <motion.div className="ring" style={{ rotateY }}>
      {RINGS[row].map((s, i) => (
        <img key={i} src={`/work/small/${s}.webp`} alt="" loading="lazy" decoding="async" style={{ '--a': `${i * 45}deg` } as React.CSSProperties} />
      ))}
    </motion.div>
  );
};
/** Two drums of project screens turning against each other. */
const Rings: React.FC<Moves> = ({ p, h, x, y }) => {
  const rotateX = useTransform([p, y], ([a, v]: number[]) => -26 + a * 18 - v * 9);
  return (
    <div className="pic-rings" role="img" aria-label="Project screens on two turning drums">
      <motion.div style={{ rotateX, rotateZ: -6 }}>
        <Ring p={p} h={h} x={x} row={0} />
        <Ring p={p} h={h} x={x} row={1} />
      </motion.div>
    </div>
  );
};

const Phone: React.FC<Moves & { i: number }> = ({ p, h, x: px, y: py, i }) => {
  const k = i - 1;
  const near = k ? 5 : 13; // the front phone moves further than the two behind it
  const x = useTransform([p, h, px], ([a, b, v]: number[]) => `${k * (a * 82 + b * 20) + v * near}%`);
  const rotateY = useTransform(px, (v) => v * 16);
  const rotateX = useTransform(py, (v) => v * -9);
  const rotate = useTransform([p, h], ([a, b]: number[]) => k * (a * 9 + b * 5));
  const y = useTransform([p, h], ([a, b]: number[]) => `${(1 - a) * 26 + a * Math.abs(k) * 7 - (k ? 0 : b * 5)}%`);
  return (
    <motion.div className="phone" style={{ x, y, rotate, rotateX, rotateY, transformPerspective: 1100, zIndex: 2 - Math.abs(k) }}>
      <img src={`/work/phone-${i + 1}.webp`} alt="" loading="lazy" decoding="async" />
    </motion.div>
  );
};
const Phones: React.FC<Moves> = (m) => (
  <div className="pic-phones" role="img" aria-label="FlightOne on three phones">
    {[0, 1, 2].map((i) => (
      <Phone key={i} {...m} i={i} />
    ))}
  </div>
);

/* ---------- Stacking cards ---------- */

/** Screens of scroll per card: one to arrive, half to stay. Matches .card-slot + .card-slot in the CSS. */
const TURN = 1.5;
const unit = (v: number) => Math.min(1, Math.max(0, v));

const Card: React.FC<{ s: (typeof services)[number]; i: number; stack: Live; still: boolean; onOpen: OpenWork }> = ({
  s,
  i,
  stack,
  still,
  onOpen,
}) => {
  const n = services.length;
  const pic = useRef<HTMLDivElement>(null);
  const rest = useMotionValue(1);
  /** screens scrolled since this card's top edge came into view */
  const since = useTransform(stack, (v: number) => v * n * TURN - i * TURN);
  const arrive = useTransform(since, unit);
  const scrub = useTransform(since, (v) => unit((v - 0.45) / 0.85));
  const p = still ? rest : scrub;
  /** how many later cards have landed on top of this one */
  const depth = useTransform(since, (v) => {
    let d = 0;
    for (let j = 1; j < n - i; j++) d += unit(v - j * TURN);
    return d;
  });
  const scale = useTransform([arrive, depth], ([a, d]: number[]) => (0.84 + 0.16 * a) * (1 - 0.045 * d));
  const rotateX = useTransform([arrive, depth], ([a, d]: number[]) => (1 - a) * 34 - unit(d) * 5);
  const y = useTransform(depth, (d) => d * -13);
  // a picture is only kept on the graphics card while some of it can be seen
  const visibility = useTransform([since, depth], ([v, d]: number[]) => (v < -0.6 || d >= 1 ? 'hidden' : 'visible'));
  const shade = useTransform(depth, (d) => unit(d) * 0.5);
  // under a landed card only a strip shows: the dimming becomes plain colour and nothing else is drawn
  const card = useRef<HTMLElement>(null);
  useMotionValueEvent(depth, 'change', (d) => {
    if (!still) card.current?.toggleAttribute('data-under', d >= 1);
  });
  const textY = useTransform(arrive, (a) => (1 - unit((a - 0.3) / 0.7)) * 90);
  const listY = useTransform(arrive, (a) => (1 - unit((a - 0.3) / 0.7)) * 150);
  const h = useSpring(0, { stiffness: 120, damping: 18 });
  const lean = useLean(still);
  const moves = { p, h, x: lean.x, y: lean.y };
  const example = all.find((w) => w.id === s.example)!;

  return (
    <div className="card-slot">
      <motion.article
        ref={card}
        className={`card card-${s.id}`}
        style={still ? undefined : { scale, rotateX, y, transformPerspective: 1500 }}
        onPointerEnter={(e) => {
          lean.on.onPointerEnter(e);
          if (e.pointerType === 'mouse' && !still) h.set(1);
        }}
        onPointerMove={lean.on.onPointerMove}
        onPointerLeave={() => {
          lean.on.onPointerLeave();
          h.set(0);
        }}
      >
        <div className="card-text">
          <motion.div style={still ? undefined : { y: textY }}>
            <h3>{s.name}</h3>
            <p>{s.text}</p>
          </motion.div>
          <motion.div style={still ? undefined : { y: listY }}>
            <ul>
              {s.list.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <Btn kind={s.id === 'web' || s.id === 'motion' ? 'light' : 'dark'} onClick={() => onOpen(example, toBox(pic.current!))}>
              {`See ${example.name}`}
            </Btn>
          </motion.div>
        </div>
        <motion.div className="card-pic" ref={pic} style={still ? undefined : { visibility }}>
          {s.id === 'design' && <Draft p={p} />}
          {s.id === 'web' && <Layers {...moves} />}
          {s.id === 'motion' && <Rings {...moves} />}
          {s.id === 'mobile' && <Phones {...moves} />}
        </motion.div>
        {!still && <motion.i className="card-shade" style={{ opacity: shade }} />}
      </motion.article>
    </div>
  );
};

const TITLE = 'What I can take off your hands';

export const Services: React.FC<{ still: boolean; onOpen: OpenWork }> = ({ still, onOpen }) => {
  const cards = useRef<HTMLDivElement>(null);
  const pile = useRef<HTMLDivElement>(null);
  const stack = useProgress(cards, ENTERING);
  const section = useRef<HTMLElement>(null);
  useSquared(section, stack);
  const titleIn = useProgress(pile, (t, _, vh) => [t - vh * 0.72, t - vh * 0.04]);
  // the headline waits in place, then sinks back as the first card comes over it
  const sink = useScrub(stack, [0, 0.16], [1, 0.8]);
  const fade = useScrub(stack, [0.05, 0.16], [1, 0]);
  return (
    <section ref={section} id="services" className="services mist">
      <div ref={pile} className="services-pile">
        <div className="services-head">
          <motion.h2 className="services-title" style={still ? undefined : { scale: sink, opacity: fade }}>
            {still ? TITLE : <Rising p={titleIn} text={TITLE} />}
          </motion.h2>
        </div>
        <div ref={cards} className="cards">
          {services.map((s, i) => (
            <Card key={s.id} s={s} i={i} stack={stack} still={still} onOpen={onOpen} />
          ))}
          <div className="cards-rest" />
        </div>
      </div>
    </section>
  );
};
