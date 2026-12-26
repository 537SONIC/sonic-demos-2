import { createDepthCompositor } from "https://537sonic.cc/components/sprite-stage/depth-renderer.js?v=depth-4";

const WIDTH = 896;
const HEIGHT = 504;
const ZOOM = 1.25;
const PITCH = 35 * Math.PI / 180;
const YAW = 14 * Math.PI / 180;
const SIN_YAW = Math.sin(YAW);
const COS_YAW = Math.cos(YAW);
const GROUND_DEPTH = Math.sin(PITCH);
const ELEVATION = Math.cos(PITCH);
const TRACK_ANCHOR = 230;

export const WORLD_VIEW_WIDTH = WIDTH / (ZOOM * COS_YAW);

export function createStackView(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const pixelScale = canvas.width / WIDTH;
  ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const compositor = window.__lighter ? null : createDepthCompositor(canvas.width, canvas.height, WIDTH, HEIGHT);

  const queue = [];
  const shadowColors = new Map();
  let cameraX = 0;
  let baseline = 340;
  let skyKey = "";
  let sky;

  function project(x, y, z) {
    const along = x - cameraX;
    const lateral = along * COS_YAW - y * SIN_YAW;
    const depth = along * SIN_YAW + y * COS_YAW - TRACK_ANCHOR * SIN_YAW;
    return [lateral * ZOOM, baseline - 24 + (depth * GROUND_DEPTH - z * ELEVATION) * ZOOM];
  }

  function depthOrder(x, y) {
    return x * SIN_YAW + y * COS_YAW;
  }

  function depthAt(x, y, z) {
    return depthOrder(x - cameraX, y) * ELEVATION + z * GROUND_DEPTH;
  }

  function shadowColor(tint) {
    if (!shadowColors.has(tint)) {
      const rgba = (tint.match(/[\d.]+/g) || []).map(Number);
      const color = rgba.length === 4 ? rgba : [13, 21, 28, 0.38];
      shadowColors.set(tint, [color[0] / 255, color[1] / 255, color[2] / 255, color[3]]);
    }
    return shadowColors.get(tint);
  }

  return {
    width: WIDTH,
    height: HEIGHT,
    camera(x, originY = 340) {
      cameraX = x;
      baseline = originY;
    },
    sky(top, bottom) {
      const key = top + "/" + bottom;
      if (skyKey !== key) {
        skyKey = key;
        sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
        sky.addColorStop(0, top);
        sky.addColorStop(1, bottom);
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    },
    sprite(original, x, y, z = 0, {
      flip = false, alpha = 1, layer = 0, sort = y, focus = false, occluder = false,
    } = {}) {
      const sprite = flip && original.reverse ? original.reverse : original;
      const [sx, sy] = project(x, y, z);
      const left = sx + sprite.left * ZOOM;
      const top = sy + sprite.top * ZOOM;
      const width = sprite.width * ZOOM;
      const height = sprite.height * ZOOM;
      if (left + width < 0 || left > WIDTH || top + height < 0 || top > HEIGHT || alpha <= 0) return;
      // Scenic skyline sprites use independent parallax and always sit in the distance.
      const depth = depthAt(x, y, z) + (layer <= -3 ? layer * 160 : 0);
      queue.push({ sprite, left, top, width, height, depth, focus, occluder,
        alpha: Math.min(1, alpha), layer, sort: depthOrder(x, sort), paint() {
        ctx.globalAlpha = this.alpha;
        ctx.drawImage(sprite.image, sprite.sx, sprite.sy, sprite.sw, sprite.sh, left, top, width, height);
        ctx.globalAlpha = 1;
      } });
    },
    shadow(x, y, z, radius, { layer = 0, tint = "rgba(13, 21, 28, 0.38)" } = {}) {
      const [sx, sy] = project(x, y, z);
      if (sx + radius * ZOOM < 0 || sx - radius * ZOOM > WIDTH) return;
      const rx = radius * ZOOM;
      const ry = rx * GROUND_DEPTH * 0.72;
      queue.push({
        left: sx - rx, top: sy - ry, width: rx * 2, height: ry * 2,
        color: shadowColor(tint), depth: depthAt(x, y, z) + 0.32,
        slope: 2 * ry * ELEVATION / (GROUND_DEPTH * ZOOM),
        layer, sort: depthOrder(x, y) - 0.02, paint() {
        ctx.fillStyle = tint;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, 2 * Math.PI);
        ctx.fill();
      } });
    },
    text(text, x, y, z, { color = "#fff", size = 15 } = {}) {
      const [sx, sy] = project(x, y, z);
      if (sx < -140 || sx > WIDTH + 140 || sy < -20 || sy > HEIGHT) return;
      queue.push({ text: true, layer: 4, sort: depthOrder(x, y), paint() {
        ctx.font = "bold " + Math.round(size * ZOOM) + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineJoin = "round";
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "rgba(20, 28, 32, 0.9)";
        ctx.strokeText(text, sx, sy);
        ctx.fillStyle = color;
        ctx.fillText(text, sx, sy);
      } });
    },
    flush() {
      const actor = queue.find((item) => item.focus);
      if (actor) {
        for (const item of queue) {
          if (item.occluder && item.depth > actor.depth &&
              item.left < actor.left + actor.width && item.left + item.width > actor.left &&
              item.top < actor.top + actor.height && item.top + item.height > actor.top) item.alpha *= 0.34;
        }
      }
      if (compositor?.paint(queue)) {
        ctx.drawImage(compositor.canvas, 0, 0, WIDTH, HEIGHT);
        for (const item of queue) if (item.text) item.paint();
      } else {
        queue.sort((a, b) => a.layer - b.layer || a.sort - b.sort);
        for (const item of queue) item.paint();
      }
      queue.length = 0;
    }
  };
}
