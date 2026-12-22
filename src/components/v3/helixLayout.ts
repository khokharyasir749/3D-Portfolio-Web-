/** Shared by the WebGL helix and the page, so the page knows where the front board is on screen. */
export const RADIUS = 4.2;
export const WIDTH = 4.2;
export const FOV = 35;

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const toBox = (el: Element): Box => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return { left, top, width, height };
};

/** Steps back on narrow screens until one whole board fits. */
export const helixLayout = (aspect: number) => {
  const wide = aspect > 1.05;
  const tan = Math.tan((FOV * Math.PI) / 360);
  const distance = Math.max(6.6, (WIDTH * (wide ? 1.72 : 1.08)) / (2 * tan * aspect));
  const visible = 2 * tan * distance;
  return { wide, distance, x: wide ? visible * aspect * 0.17 : 0, y: wide ? 0.1 : visible * 0.13, visible };
};

/** Where the front board sits inside the canvas box. */
export const frontBoard = (canvas: Box, ratio: number): Box => {
  const l = helixLayout(canvas.width / canvas.height);
  const unit = canvas.height / l.visible;
  const width = WIDTH * 0.93 * unit;
  const height = (WIDTH / ratio) * 0.97 * unit;
  return {
    left: canvas.left + canvas.width / 2 + l.x * unit - width / 2,
    top: canvas.top + canvas.height / 2 - l.y * unit - height / 2,
    width,
    height,
  };
};
