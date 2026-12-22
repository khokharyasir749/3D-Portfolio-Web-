import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { Btn } from './Btn';
import { facts, links } from './content';
import { usePointer, useScrub } from './motion';

const LEAD =
  'I am a full-stack developer. Most of what I build is for shops and businesses: catalogues, tills, stockrooms and the tools their staff use all day.';
const BIO =
  'I also make 3D and scroll-driven sites like this one, and mobile apps in React Native and Kotlin.';

const WIDE = '(min-width: 861px) and (min-height: 600px)';
const useWide = () =>
  useSyncExternalStore(
    (done) => {
      const m = window.matchMedia(WIDE);
      m.addEventListener('change', done);
      return () => m.removeEventListener('change', done);
    },
    () => window.matchMedia(WIDE).matches,
  );

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit' });
const LahoreTime = () => {
  const [now, setNow] = useState(() => clock.format(new Date()));
  useEffect(() => {
    const t = setInterval(() => setNow(clock.format(new Date())), 10000);
    return () => clearInterval(t);
  }, []);
  return <time>{now} (UTC+5)</time>;
};
const rows: [string, React.ReactNode][] = [...facts.map(([k, v]): [string, React.ReactNode] => [k, v]), ['Time here now', <LahoreTime />]];

const Actions = () => (
  <div className="about-actions">
    <Btn kind="light" href={links.resume}>
      Request my resume
    </Btn>
    <Btn kind="line" href="#contact">
      Get in touch
    </Btn>
  </div>
);

/** Slides up and in while the scroll passes from `at` to `at + 0.12`. */
const Rise: React.FC<{ p: MotionValue<number>; at: number; className?: string; children: React.ReactNode }> = ({
  p,
  at,
  className,
  children,
}) => {
  const y = useScrub(p, [at, at + 0.12], [70, 0]);
  const opacity = useScrub(p, [at, at + 0.1], [0, 1]);
  return (
    <motion.div className={className} style={{ y, opacity }}>
      {children}
    </motion.div>
  );
};

/** Opens as a full-screen portrait that shrinks into its frame while the text arrives beside it. */
const Pinned: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const e = useTransform(p, (v) => {
    const t = Math.min(1, Math.max(0, v / 0.42));
    return t * t * (3 - 2 * t);
  });
  const clipPath = useTransform(
    e,
    (t) => `inset(${t * 22}svh ${t * 57}vw ${t * 9}svh ${t * 5}vw round ${t * 24}px)`,
  );
  const floor = useTransform(e, (t) => `inset(0 0 ${t * 9}svh 0)`);
  const x = useTransform(e, (t) => `${t * -26}vw`);
  const y = useTransform(e, (t) => `${t * -9}svh`);
  const scale = useTransform(e, (t) => 1.7 - t * 0.7);
  const pointer = usePointer(false);
  const drift = useTransform(pointer.x, (v) => v * -14);
  const lightX = useTransform(pointer.x, (v) => `${v * 16}vw`);
  const lightY = useTransform(pointer.y, (v) => `${v * 14}svh`);
  return (
    <section id="about" ref={ref} className="about about-pinned">
      <div className="about-stage">
        <motion.div className="about-ground" style={{ clipPath }}>
          <motion.i style={{ x: lightX, y: lightY }} />
        </motion.div>
        <motion.div className="about-floor" style={{ clipPath: floor }}>
          <motion.div className="about-figure" style={{ x, y, scale }}>
            <motion.img src="/work/yasir.webp" alt="Portrait of Yasir Khokhar" width={870} height={1316} style={{ x: drift }} />
          </motion.div>
        </motion.div>
        <div className="about-text">
          <Rise p={p} at={0.33}>
            <h2>About</h2>
          </Rise>
          <Rise p={p} at={0.37}>
            <p className="about-lead">{LEAD}</p>
          </Rise>
          <Rise p={p} at={0.54}>
            <p>{BIO}</p>
          </Rise>
          <dl>
            {rows.map(([k, v], i) => (
              <Rise key={k} p={p} at={0.6 + i * 0.045}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </Rise>
            ))}
          </dl>
          <Rise p={p} at={0.8}>
            <Actions />
          </Rise>
        </div>
      </div>
    </section>
  );
};

/** The same content in normal flow, for phones and for reduced motion. */
const Flow: React.FC<{ still: boolean }> = ({ still }) => {
  const photo = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: photo, offset: ['start end', 'end 85%'] });
  const clipPath = useScrub(p, [0.15, 1], ['inset(62% 22% 0% 22% round 24px)', 'inset(22% 0% 0% 0% round 24px)']);
  const y = useScrub(p, [0.15, 1], ['34%', '0%']);
  return (
    <section id="about" className="about about-flow">
      <div ref={photo} className="about-photo">
        <motion.div className="about-ground" style={still ? undefined : { clipPath }} />
        <div className="about-figure">
          <motion.img src="/work/yasir.webp" alt="Portrait of Yasir Khokhar" loading="lazy" decoding="async" style={still ? undefined : { y }} />
        </div>
      </div>
      <div className="about-text">
        <h2>About</h2>
        <p className="about-lead">{LEAD}</p>
        <p>{BIO}</p>
        <dl>
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <Actions />
      </div>
    </section>
  );
};

export const About: React.FC<{ still: boolean }> = ({ still }) => {
  const wide = useWide();
  return wide && !still ? <Pinned /> : <Flow still={still} />;
};
