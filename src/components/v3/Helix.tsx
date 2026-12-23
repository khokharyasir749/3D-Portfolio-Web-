import React, { useEffect, useRef } from 'react';
import type { MotionValue } from 'framer-motion';
import { featured, mid } from './content';
import { pairs, program } from './gl';
import { FOV, helixLayout, RADIUS, WIDTH } from './helixLayout';

const STEP = 1.26; // radians between neighbours
const DROP = 1.95; // vertical distance between neighbours
const COLS = 40;

const vertexShader = /* glsl */ `
  layout(location = 0) in vec2 aUv;
  uniform float uHover, uSpeed, uHeight, uAngle, uLift;
  uniform vec2 uPoint, uLens;
  uniform vec3 uShift;
  uniform mat3 uTilt;
  out vec2 vUv;
  out float vDist;
  void main() {
    vUv = aUv;
    float a = (aUv.x - 0.5) * ${(WIDTH / RADIUS).toFixed(4)};
    vec3 p = vec3(sin(a) * ${RADIUS.toFixed(2)}, (aUv.y - 0.5) * uHeight, cos(a) * ${RADIUS.toFixed(2)});
    float d = distance(aUv, uPoint);
    p += vec3(sin(a), 0.0, cos(a)) * exp(-d * d * 7.0) * uHover * 0.32;
    p.y += sin(aUv.x * 3.14159) * uSpeed * 0.35 + uLift;
    float c = cos(uAngle), s = sin(uAngle);
    p = uTilt * vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x) + uShift;
    vDist = -p.z;
    // near 0.1, far 60
    gl_Position = vec4(p.xy * uLens, -1.00334 * p.z - 0.20033, -p.z);
  }
`;
const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHover, uSpeed, uTime, uNear, uFar, uRatio, uShow;
  uniform vec2 uPoint;
  in vec2 vUv;
  in float vDist;
  out vec4 color;
  void main() {
    vec2 away = (vUv - uPoint) * vec2(uRatio, 1.0);
    float d = length(away);
    float wave = sin(d * 34.0 - uTime * 5.0) * exp(-d * 5.0) * uHover;
    vec2 uv = vUv - normalize(away + 0.0001) * wave * 0.006;
    uv.y = 1.0 - uv.y;
    float split = uSpeed * 0.012 + wave * 0.003;
    vec3 c = vec3(texture(uMap, uv + vec2(split, 0.0)).r, texture(uMap, uv).g, texture(uMap, uv - vec2(split, 0.0)).b);
    c += wave * 0.05;
    if (!gl_FrontFacing) c *= 0.58;
    float a = (1.0 - smoothstep(uNear, uFar, vDist)) * uShow;
    color = vec4(clamp(c, 0.0, 1.0) * a, a);
  }
`;

const damp = (from: number, to: number, speed: number, dt: number) => to + (from - to) * Math.exp(-speed * dt);

interface Props {
  progress: MotionValue<number>;
  active: boolean;
  onOpen: (i: number) => void;
}

/** Seven curved boards on a turning helix. Draws only while something on it is moving. */
const Helix: React.FC<Props> = ({ progress, active, onOpen }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const run = useRef({ active, wake: () => {} });
  const open = useRef(onOpen);
  open.current = onOpen;

  useEffect(() => {
    run.current.active = active;
    run.current.wake();
  }, [active]);

  useEffect(() => {
    const cv = ref.current!;
    const gl = cv.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL 2 is not available'); // the page then lists the projects instead

    let at: ReturnType<typeof program>['at'];
    let maps: (WebGLTexture | null)[] = [];
    let gone = false;
    let round = 0;
    const show = featured.map(() => 0);
    const hover = featured.map(() => 0);
    const point = featured.map(() => [0.5, 0.5]);
    let hovered = -1;
    let layout = helixLayout(1);
    let aspect = 1;
    let [px, py, rx, ry, lean, last, time, raf, before] = [0, 0, 0, 0, 0, progress.get(), 0, 0, 0];
    let shown = last; // where the helix is; it glides after the scroll, so uneven wheel steps never reach the boards
    let tilt = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const tan = Math.tan((FOV * Math.PI) / 360);

    /** Pictures are fetched and decoded off the main thread and handed over one at a time. */
    const load = async () => {
      const mine = ++round;
      const small = cv.clientWidth * Math.min(devicePixelRatio, 1.5) < 900;
      const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      for (let i = 0; i < featured.length; i++) {
        try {
          const file = await fetch(small ? mid(featured[i].image) : featured[i].image);
          const pic = await createImageBitmap(await file.blob());
          if (gone || mine !== round) return pic.close();
          const t = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
          pic.close();
          maps[i] = t;
          wake();
        } catch {
          // a picture that fails to load leaves its place empty; the captions still work
        }
      }
    };

    const init = () => {
      const made = program(gl, vertexShader, fragmentShader);
      at = made.at;
      gl.useProgram(made.p);
      const strip = new Float32Array((COLS + 1) * 4);
      for (let i = 0; i <= COLS; i++) strip.set([i / COLS, 1, i / COLS, 0], i * 4);
      pairs(gl, strip);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      maps = featured.map(() => null);
      show.fill(0);
      load();
    };

    const draw = (now: number) => {
      raf = 0;
      if (!run.current.active || gl.isContextLost()) return;
      const dt = Math.min(0.05, before ? (now - before) / 1000 : 0.016);
      before = now;
      time += dt;
      const goal = progress.get();
      // far away (a jump, or coming back into view) there is nothing to glide from
      shown = Math.abs(goal - shown) > 2.5 ? goal : damp(shown, goal, 8, dt);
      if (Math.abs(goal - shown) < 0.0004) shown = goal;
      const p = shown;
      const front = Math.round(p);
      if (hovered >= 0 && hovered !== front) setHover(-1);
      const speed = (p - last) / dt;
      last = p;
      lean = damp(lean, Math.min(0.2, Math.max(-0.2, speed * 0.07)), 5, dt);
      rx = damp(rx, -py * 0.04, 4, dt);
      ry = damp(ry, px * 0.06, 4, dt);
      const rz = (layout.wide ? 0.07 : 0.05) + lean;
      const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
      // Rx * Ry * Rz, row by row
      tilt = [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(at('uTilt'), true, tilt);
      gl.uniform3f(at('uShift'), layout.x, layout.y, -RADIUS - layout.distance);
      gl.uniform2f(at('uLens'), 1 / (tan * aspect), 1 / tan);
      gl.uniform1f(at('uSpeed'), lean);
      gl.uniform1f(at('uTime'), time);
      gl.uniform1f(at('uNear'), layout.distance + 0.5);
      gl.uniform1f(at('uFar'), layout.distance + RADIUS * 1.7);
      let busy = shown !== goal || Math.abs(lean) > 0.0005 || Math.abs(rx + py * 0.04) + Math.abs(ry - px * 0.06) > 0.0004;
      featured
        .map((_, i) => i)
        .filter((i) => maps[i] && Math.abs(i - p) < 3)
        .sort((i, j) => Math.cos((i - p) * STEP) - Math.cos((j - p) * STEP)) // far ones first
        .forEach((i) => {
          const on = hovered === i ? 1 : 0;
          hover[i] = damp(hover[i], on, 5, dt);
          show[i] = damp(show[i], 1, 7, dt);
          if (hover[i] > 0.002 || show[i] < 0.995) busy = true;
          gl.bindTexture(gl.TEXTURE_2D, maps[i]);
          gl.uniform1f(at('uHover'), hover[i]);
          gl.uniform1f(at('uShow'), show[i]);
          gl.uniform1f(at('uRatio'), featured[i].ratio);
          gl.uniform1f(at('uHeight'), WIDTH / featured[i].ratio);
          gl.uniform1f(at('uAngle'), (i - p) * STEP);
          gl.uniform1f(at('uLift'), (p - i) * DROP);
          gl.uniform2f(at('uPoint'), point[i][0], point[i][1]);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLS + 1) * 2);
        });
      if (busy) raf = requestAnimationFrame(draw);
      else before = 0;
    };
    const wake = () => {
      if (!raf && !gone) raf = requestAnimationFrame(draw);
    };
    run.current.wake = wake;

    const setHover = (i: number) => {
      hovered = i;
      cv.style.cursor = i < 0 ? '' : 'pointer';
      if (i < 0) delete cv.dataset.cursor;
      else cv.dataset.cursor = 'Open';
      wake();
    };

    /** Where on the front board a point of the canvas lands, or null. */
    const hit = (e: MouseEvent): [number, number] | null => {
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1;
      const y = 1 - ((e.clientY - r.top) / r.height) * 2;
      const back = (v: number[]) => [0, 1, 2].map((k) => tilt[k] * v[0] + tilt[3 + k] * v[1] + tilt[6 + k] * v[2]);
      const o = back([-layout.x, -layout.y, RADIUS + layout.distance]);
      const d = back([x * tan * aspect, y * tan, -1]);
      const [a, b, c] = [d[0] ** 2 + d[2] ** 2, o[0] * d[0] + o[2] * d[2], o[0] ** 2 + o[2] ** 2 - RADIUS ** 2];
      const q = b * b - a * c;
      if (q < 0) return null;
      const t = (-b - Math.sqrt(q)) / a;
      const p = shown;
      const i = Math.round(p);
      const u = ((Math.atan2(o[0] + t * d[0], o[2] + t * d[2]) - (i - p) * STEP) * RADIUS) / WIDTH + 0.5;
      const v = ((o[1] + t * d[1] - (p - i) * DROP) * featured[i].ratio) / WIDTH + 0.5;
      return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [u, v] : null;
    };
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width) * 2 - 1;
      py = 1 - ((e.clientY - r.top) / r.height) * 2;
      const on = hit(e);
      const i = Math.round(shown);
      if (on) point[i] = point[i].map((v, k) => v + (on[k] - v) * 0.35);
      if ((on ? i : -1) !== hovered) setHover(on ? i : -1);
      wake();
    };
    const leave = () => setHover(-1);
    const click = (e: MouseEvent) => hit(e) && open.current(Math.round(shown));
    const lost = (e: Event) => e.preventDefault();

    init();
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio, 1.5);
      const [w, h] = [cv.clientWidth, cv.clientHeight];
      if (!w || !h) return;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      aspect = w / h;
      layout = helixLayout(aspect);
      cancelAnimationFrame(raf);
      draw(performance.now()); // at once: resizing has just cleared the canvas
    });
    ro.observe(cv);
    const off = progress.on('change', wake);
    cv.addEventListener('pointermove', move, { passive: true });
    cv.addEventListener('pointerleave', leave);
    cv.addEventListener('click', click);
    cv.addEventListener('webglcontextlost', lost);
    cv.addEventListener('webglcontextrestored', init);
    return () => {
      gone = true;
      off();
      ro.disconnect();
      cancelAnimationFrame(raf);
      cv.removeEventListener('pointermove', move);
      cv.removeEventListener('pointerleave', leave);
      cv.removeEventListener('click', click);
      cv.removeEventListener('webglcontextlost', lost);
      cv.removeEventListener('webglcontextrestored', init);
      maps.forEach((t) => gl.deleteTexture(t));
    };
  }, [progress]);

  return <canvas ref={ref} aria-hidden="true" />;
};

export default Helix;
