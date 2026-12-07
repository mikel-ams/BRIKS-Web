import {
  foregroundTilt,
  NEUTRAL,
  activeTilt,
  canvasTransform,
} from './foreground-tilt.js';
import { lightProfile, canvasLight, rgb } from './lighting.js';
import {
  prepareSky,
  prepareArcade,
  localityFor,
  orbit,
  canvasSkyline,
  skylineCRTEnabled,
} from './skyline.js';
import { bloomProfile } from './shaders/bloom-config.js';
import { introNoise } from './intro-fx.js';
import { WIDTH, HEIGHT } from '../config/constants.js';
import { sprite, transparentSprite } from './spritefactory.js';
import { scene } from './scene.js';
export class CanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    this.cache = new Map();
    this.list = [];
    this.pool = [];
    this.name = 'CANVAS / 2.5D';
    this.skyPalette = null;
    this.view = { yaw: 0, pitch: 0 };
    this.tilt = NEUTRAL;
    this.glow = document.createElement('canvas');
    this.glow.width = WIDTH;
    this.glow.height = HEIGHT;
  }
  dispose() {
    this.cache.clear();
    this.list.length = 0;
    this.pool.length = 0;
    this.layers = null;
  }
  texture(c, k) {
    const key = c + k;
    if (!this.cache.has(key)) {
      if (this.cache.size >= 512)
        this.cache.delete(this.cache.keys().next().value);
      this.cache.set(key, sprite(c, k));
    }
    return this.cache.get(key);
  }
  draw(g, p, m, s, dt = 0) {
    const x = this.ctx;
    this.tilt = foregroundTilt(this.tilt, m, s, dt);
    this.canvas.briksTilt = this.tilt;
    const tilted = activeTilt(this.tilt);
    const scale = s.quality === 'off' ? 1 : s.quality === 'low' ? 2 : 3;
    if (this.canvas.width !== WIDTH * scale) {
      this.canvas.width = WIDTH * scale;
      this.canvas.height = HEIGHT * scale;
    }
    x.setTransform(scale, 0, 0, scale, 0, 0);
    x.imageSmoothingEnabled = false;
    x.fillStyle = p.bg;
    x.fillRect(0, 0, WIDTH, HEIGHT);
    const sky = s.scenery === 'skyline';
    {
      const hourBucket = sky ? Math.floor(Date.now() / 300000) : 0,
        locality = sky ? localityFor(g) : (g.level?.ch || 0) % 10;
      if (
        this.skyKind !== sky ||
        this.skyPalette !== p ||
        this.skyLocality !== locality ||
        this.skyHour !== hourBucket
      ) {
        const layers = sky
          ? prepareSky(p, locality, new Date())
          : prepareArcade(p, locality);
        this.skyKind = sky;
        this.skyPalette = p;
        this.skyLocality = locality;
        this.skyHour = hourBucket;
        this.layers = layers;
      }
      this.view = orbit(
        this.view,
        g.paddle.x,
        m,
        dt,
        {
          ...s,
          motion: s.motion && s.layerParallax !== false && m.enabled !== false,
        },
        g.time,
      );
      canvasSkyline(
        x,
        this.layers,
        this.view,
        m.ambientTime ?? g.time * 1000,
        s.motion && m.enabled !== false && s.quality !== 'off',
      );
    }
    this.canvas.style.imageRendering = scale === 1 ? 'pixelated' : 'auto';
    const list = this.list,
      pool = this.pool;
    list.length = 0;
    scene(g, p, m, s, (a, b, w, h, z, c, k, angle = 0, alpha = 1) => {
      if (!(w > 0 && h > 0)) return;
      const i = list.length,
        item = pool[i] ?? (pool[i] = {});
      item.a = a;
      item.b = b;
      item.w = w;
      item.h = h;
      item.z = z;
      item.c = c;
      item.k = k;
      item.angle = angle;
      item.alpha = alpha;
      list.push(item);
    });
    // Do not retain a rare large frame indefinitely.
    if (pool.length > Math.max(2048, list.length * 2))
      pool.length = Math.max(2048, list.length);
    list.sort((a, b) => a.z - b.z);
    const shake =
      s.quality !== 'off' && g.shake ? Math.round(Math.sin(g.shake * 700)) : 0;
    x.save();
    for (const { a, b, w, h, z, c, k, angle, alpha } of list) {
      let px =
          (tilted || transparentSprite(k) ? a : Math.round(a)) +
          (z >= 0 ? shake : 0),
        py = tilted || transparentSprite(k) ? b : Math.round(b),
        ww =
          tilted || transparentSprite(k)
            ? w
            : Math.max(0.5, Math.round(w * scale) / scale),
        hh =
          tilted || transparentSprite(k)
            ? h
            : Math.max(0.5, Math.round(h * scale) / scale);
      x.globalAlpha = alpha;
      if (tilted) {
        x.save();
        canvasTransform(x, px, py, ww, hh, z, this.tilt);
      }
      if (angle) {
        x.save();
        x.translate(a + w / 2, b + h / 2);
        x.rotate(angle);
        px = -ww / 2;
        py = -hh / 2;
      }
      if (k) {
        x.drawImage(this.texture(c, k), px, py, ww, hh);
      } else {
        x.fillStyle = c;
        x.fillRect(px, py, ww, hh);
      }
      if (angle) x.restore();
      if (tilted) x.restore();
    }
    x.restore();
    const bloom = bloomProfile(
      p,
      s,
      s.quality === 'auto' ? 'medium' : s.quality,
    );
    if (bloom.strength > 0) {
      const b = this.glow.getContext('2d');
      b.clearRect(0, 0, WIDTH, HEIGHT);
      for (const { a, b: y, w, h, z, c, k, alpha } of list) {
        if (z < 0) continue;
        const v = rgb(c);
        const bright = (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) / 255;
        if (bright < bloom.threshold) continue;
        b.globalAlpha = alpha;
        b.fillStyle = c;
        const px = (tilted || transparentSprite(k) ? a : Math.round(a)) + shake,
          py = tilted || transparentSprite(k) ? y : Math.round(y),
          ww =
            tilted || transparentSprite(k)
              ? w
              : Math.max(0.5, Math.round(w * scale) / scale),
          hh =
            tilted || transparentSprite(k)
              ? h
              : Math.max(0.5, Math.round(h * scale) / scale);
        if (tilted) {
          b.save();
          canvasTransform(b, px, py, ww, hh, z, this.tilt);
        }
        if (transparentSprite(k)) {
          b.drawImage(this.texture(c, k), px, py, ww, hh);
        } else b.fillRect(px, py, ww, hh);
        if (tilted) b.restore();
      }
      b.globalAlpha = 1;
      x.save();
      x.globalCompositeOperation = 'screen';
      x.globalAlpha = bloom.strength * 0.75;
      x.imageSmoothingEnabled = true;
      x.filter = `blur(${Math.max(1, scale * 1.6)}px)`;
      x.drawImage(this.glow, 0, 0, WIDTH, HEIGHT);
      x.restore();
    }
    canvasLight(x, lightProfile(p, g, s), g, this.tilt);
    document.body.style.setProperty(
      '--intro-fx',
      String(0.42 + 0.58 * introNoise(g)),
    );
    document.body.classList.toggle(
      'crt-fallback',
      sky
        ? skylineCRTEnabled(p, s, s.quality)
        : s.crt && p.crt > 0.2 && s.quality !== 'off',
    );
    document.body.classList.toggle('neon-fallback', false);
  }
}
