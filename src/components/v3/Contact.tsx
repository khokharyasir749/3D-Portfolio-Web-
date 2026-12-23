import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Btn } from './Btn';
import { links } from './content';
import { pairs, program } from './gl';
import { LiveLetters, useScrub } from './motion';
import { navLinks } from './Nav';
import { ENTERING, useProgress } from './progress';

const DOTS = /* glsl */ `
  layout(location = 0) in vec2 aAt; // across -1 to 1, row 0 to 1
  uniform vec2 uSize, uMouse;
  uniform float uTime, uDpr;
  out vec4 vColor;
  void main() {
    float depth = 1.0 + pow(aAt.y, 1.45) * 4.4; // 1 at the front edge
    float k = 1.0 / depth, gx = aAt.x * 2.2;
    float wave = sin(gx * 2.4 + uTime * 0.6) * 0.5 + sin(depth * 2.1 - uTime * 0.8 + gx) * 0.5;
    vec2 p = vec2(uSize.x * (0.5 + gx * 0.62 * k), uSize.y * (0.1 + 0.86 * k - wave * 0.09 * k));
    float near = max(0.0, 1.0 - length((p - uMouse) * vec2(1.0, 1.6)) / 190.0);
    p.y -= near * near * 54.0 * k;
    float foot = clamp((uSize.y - p.y - 50.0) / 110.0, 0.16, 1.0); // quiet behind the footer line
    float a = min(1.0, (0.1 + k * 0.85) * foot + near * 0.6);
    vColor = vec4(mix(vec3(0.725, 0.784, 0.902), vec3(1.0, 0.353, 0.212), smoothstep(0.2, 0.34, near)), a);
    gl_PointSize = (4.6 * k + 0.5 + near * 3.0) * uDpr + 1.0;
    gl_Position = vec4(p / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  }
`;
const DOT = /* glsl */ `
  in vec4 vColor;
  out vec4 color;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    color = vec4(vColor.rgb, 1.0) * vColor.a * (1.0 - smoothstep(0.6, 1.0, d));
  }
`;

/** Rolling ground of points running to the horizon; the pointer lifts and lights it. Decoration, so no WebGL means no ground. */
const Terrain: React.FC<{ still: boolean }> = ({ still }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const gl = cv.getContext('webgl2', { antialias: false, alpha: true });
    if (!gl) return;
    let at: ReturnType<typeof program>['at'];
    let [raf, count, mx, my, on] = [0, 0, -9999, -9999, false];
    const init = () => {
      const made = program(gl, DOTS, DOT);
      at = made.at;
      gl.useProgram(made.p);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const cols = cv.clientWidth < 700 ? 48 : 100;
      const grid: number[] = [];
      for (let r = 25; r >= 0; r--) for (let c = 0; c < cols; c++) grid.push((c / (cols - 1)) * 2 - 1, r / 26);
      pairs(gl, new Float32Array(grid));
      count = grid.length / 2;
    };
    const draw = (t: number) => {
      if (gl.isContextLost()) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(at('uTime'), (t / 1000) % 10000);
      gl.uniform2f(at('uMouse'), mx, my);
      gl.drawArrays(gl.POINTS, 0, count);
    };
    const loop = (t: number) => {
      draw(t);
      raf = on && !still ? requestAnimationFrame(loop) : 0;
    };
    init();
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio, 1.5);
      const [w, h] = [cv.clientWidth, cv.clientHeight];
      cv.width = w * dpr;
      cv.height = h * dpr;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(at('uSize'), w, h);
      gl.uniform1f(at('uDpr'), dpr);
      draw(performance.now());
    };
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const io = new IntersectionObserver(([x]) => {
      on = x.isIntersecting;
      if (on && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(cv);
    const lost = (e: Event) => e.preventDefault(); // asks the browser to give the context back
    const back = () => {
      init();
      size();
    };
    cv.addEventListener('webglcontextlost', lost);
    cv.addEventListener('webglcontextrestored', back);
    const move = (e: PointerEvent) => {
      if (!on || e.pointerType !== 'mouse') return;
      const r = cv.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      cv.removeEventListener('webglcontextlost', lost);
      cv.removeEventListener('webglcontextrestored', back);
    };
  }, [still]);
  return <canvas ref={ref} className="terrain" aria-hidden="true" />;
};

const Arrow = () => (
  <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M5 15 15 5M7 5h8v8" />
  </svg>
);

const rows = [
  ['WhatsApp', '+92 328 0790704', links.whatsapp],
  ['LinkedIn', 'yasirkhokhar', links.linkedin],
  ['GitHub', 'khokharyasir749', links.github],
];

export const Contact: React.FC<{ still: boolean }> = ({ still }) => {
  const ref = useRef<HTMLElement>(null);
  const p = useProgress(ref, ENTERING);
  const clipPath = useScrub(p, [0, 0.7], ['inset(0% 4% 0% 4% round 56px)', 'inset(0% 0% 0% 0% round 0px)']);
  const y = useScrub(p, [0, 1], [-80, 0]);
  // a transform, not font-stretch: re-cutting the letters every frame made this section stutter
  const scaleX = useScrub(p, [0.2, 0.95], [0.72, 1]);
  const cardY = useScrub(p, [0.3, 1], [150, 0]);
  const cardTurn = useScrub(p, [0.3, 1], [7, 0]);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(links.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${links.email}`;
    }
  };
  return (
    <motion.section id="contact" ref={ref} className="contact" style={still ? undefined : { clipPath }}>
      <Terrain still={still} />
      <motion.div className="contact-in" style={still ? undefined : { y }}>
        <div className="contact-lead">
          <motion.h2 aria-label="Let’s build it" style={still ? undefined : { scaleX }}>
            <LiveLetters text="Let’s" />
            <LiveLetters text="build it" />
          </motion.h2>
          <p>Tell me what you are making. I reply within 24 hours.</p>
          <div className="contact-actions">
              <Btn kind="hot" href={`mailto:${links.email}`}>
                Write to me
              </Btn>
              <Btn kind="line" href={links.resume}>
                Request my resume
              </Btn>
          </div>
        </div>
        <motion.ul className="contact-card" style={still ? undefined : { y: cardY, rotate: cardTurn }}>
          <li>
            <button onClick={copy}>
              <span>Email</span>
              <strong>{links.email}</strong>
              <em aria-live="polite">{copied ? 'Copied' : 'Copy'}</em>
            </button>
          </li>
          {rows.map(([name, value, href]) => (
            <li key={name}>
              <a href={href} target="_blank" rel="noreferrer">
                <span>{name}</span>
                <strong>{value}</strong>
                <em>
                  <Arrow />
                </em>
              </a>
            </li>
          ))}
        </motion.ul>
      </motion.div>
      <footer>
        <p>
          Yasir Khokhar, Lahore, Pakistan
        </p>
        <nav aria-label="Footer">
          {navLinks.map(([label, id]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
          <a href="#home">Back to top</a>
        </nav>
      </footer>
    </motion.section>
  );
};
