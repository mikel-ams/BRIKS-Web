import {
  foregroundTilt,
  NEUTRAL,
  cameraXYZ,
  fieldZoom,
  projectField,
  activeTilt,
} from './foreground-tilt.js';
import { lightProfile, rgb, paintSurfaceMask } from './lighting.js';
import {
  prepareSky,
  prepareArcade,
  localityFor,
  layerOffset,
  worldUnits,
  refreshAmbient,
  orbit,
  skylineResolution,
  BASE_DIST,
  FOV,
  ASPECT,
  HORIZON_Z,
  skylineCRTEnabled,
} from './skyline.js';
import * as T from 'three';
import { introNoise } from './intro-fx.js';
import { post } from './post.js';
import { sprite, transparentSprite } from './spritefactory.js';
import { qualityScale, bloomProfile } from './shaders/bloom-config.js';
import { scene } from './scene.js';
import { WIDTH, HEIGHT, CAMERA_FOV_DEGREES } from '../config/constants.js';
export class WebGLRenderer {
  constructor(canvas) {
    this.name = 'WEBGL / 2.5D';
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(1);
    this.renderer.toneMapping = T.NoToneMapping;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(
      CAMERA_FOV_DEGREES * 2,
      WIDTH / HEIGHT,
      0.1,
      1500,
    );
    this.camera.position.set(
      0,
      0,
      HEIGHT / (2 * Math.tan((CAMERA_FOV_DEGREES * Math.PI) / 180)),
    );
    this.camera.lookAt(0, 0, 0);
    this.geo = new T.PlaneGeometry(1, 1);
    this.groups = new Map();
    this.drawRect = this.rect.bind(this);
    this.backgroundColor = new T.Color();
    this.textures = new Map();
    this.tmp = new T.Object3D();
    this.bg = new T.Scene();
    this.bgCamera = new T.PerspectiveCamera(FOV, ASPECT, 0.1, 1500);
    this.bgCamera.position.z = BASE_DIST;
    this.view = { yaw: 0, pitch: 0 };
    this.tilt = NEUTRAL;
    this.bgPalette = null;
    this.mask = document.createElement('canvas');
    this.mask.width = WIDTH;
    this.mask.height = HEIGHT;
    this.maskTexture = new T.CanvasTexture(this.mask);
    this.maskTexture.magFilter = this.maskTexture.minFilter = T.NearestFilter;
    this.maskTexture.generateMipmaps = false;
    this.post = post(
      this.renderer,
      this.scene,
      this.camera,
      this.bg,
      this.bgCamera,
    );
    this.q = '';
    this.auto = 'medium';
    this.frames = 0;
    this.elapsed = 0;
  }
  group(key, col, kind, alpha = 1, z = 0) {
    if (this.groups.has(key)) return this.groups.get(key);
    let texture = null;
    if (kind) {
      let k = col + kind;
      if (!this.textures.has(k)) {
        let t = new T.CanvasTexture(sprite(col, kind));
        t.magFilter = t.minFilter = T.NearestFilter;
        t.generateMipmaps = false;
        t.colorSpace = T.SRGBColorSpace;
        this.textures.set(k, t);
      }
      texture = this.textures.get(k);
    }
    const soft = kind?.startsWith('bossGlow:');
    let mat = new T.MeshBasicMaterial({
      color: texture ? 0xffffff : col,
      map: texture,
      alphaTest: soft ? 0.005 : transparentSprite(kind) ? 0.1 : 0,
      opacity: alpha,
      transparent: soft || alpha < 1 || kind === 'rebuild',
      depthWrite: !soft && alpha === 1 && kind !== 'rebuild',
      toneMapped: false,
    });
    let mesh = new T.InstancedMesh(this.geo, mat, 1024);
    mesh.count = 0;
    mesh.renderOrder = alpha < 1 || kind === 'rebuild' ? z : 0;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.groups.set(key, mesh);
    return mesh;
  }
  rect(x, y, w, h, z, col, kind = null, angle = 0, alpha = 1) {
    alpha = Math.round(Math.max(0, Math.min(1, alpha)) * 8) / 8;
    if (w <= 0 || h <= 0 || alpha === 0) return;
    let mesh = this.group(
      col +
        ':' +
        (kind || 'flat') +
        ':' +
        alpha +
        (alpha < 1 || kind === 'rebuild' ? ':' + z : ''),
      col,
      kind,
      alpha,
      z,
    );
    if (mesh.count >= 1024) return;
    this.tmp.position.set(x + w / 2 - 72, 128 - y - h / 2, z);
    this.tmp.scale.set(w, h, 1);
    this.tmp.rotation.set(0, 0, -angle);
    this.tmp.updateMatrix();
    mesh.setMatrixAt(mesh.count++, this.tmp.matrix);
  }
  clearSky() {
    for (const mesh of [...this.bg.children]) {
      mesh.material.map?.dispose();
      mesh.material.dispose();
      mesh.geometry.dispose();
      this.bg.remove(mesh);
    }
    this.bgPalette = null;
    this.skyMeshes = [];
    this.shimmerSlot = null;
  }
  setupSky(p, locality, sky = true) {
    const clock = new Date(),
      slot = sky ? Math.floor(clock.getTime() / 300000) : 0;
    if (
      this.bgKind === sky &&
      this.bgPalette === p &&
      this.bgLocality === locality &&
      this.bgSlot === slot
    )
      return;
    // Generate before releasing the previous scene, so a failed rebuild cannot blank it.
    const layers = sky
      ? prepareSky(p, locality, clock)
      : prepareArcade(p, locality);
    this.clearSky();
    this.bgKind = sky;
    this.bgSlot = slot;
    this.bgPalette = p;
    this.bgLocality = locality;
    this.bg.background = new T.Color(p.bg);
    for (const l of layers) {
      const { z, textureCanvas } = l,
        floor = z === -6,
        units = worldUnits(z);
      const texture = new T.CanvasTexture(textureCanvas);
      texture.magFilter = texture.minFilter = T.NearestFilter;
      texture.generateMipmaps = false;
      texture.colorSpace = T.SRGBColorSpace;
      const material = new T.MeshBasicMaterial({
        map: texture,
        transparent: floor,
        alphaTest: floor ? 0 : 0.5,
        depthWrite: !floor,
        toneMapped: false,
      });
      const mesh = new T.Mesh(
        new T.PlaneGeometry(
          textureCanvas.width * units,
          textureCanvas.height * units,
        ),
        material,
      );
      mesh.position.z = z;
      this.bg.add(mesh);
      this.skyMeshes.push({ mesh, l, units });
    }
  }
  moveSky(view, t, animate) {
    // Perspective camera is centered; actual Z planes receive differential projected offsets.
    this.bgCamera.position.set(0, 0, BASE_DIST);
    this.bgCamera.lookAt(0, 0, HORIZON_Z);
    for (const { mesh, l, units } of this.skyMeshes) {
      const { x, y } = layerOffset(l.z, view);
      mesh.position.x = x * units;
      mesh.position.y = -y * units;
      if (refreshAmbient(l, t, animate)) mesh.material.map.needsUpdate = true;
    }
  }
  dispose() {
    this.clearSky();
    this.maskTexture.dispose();
    for (const mesh of this.groups.values()) {
      mesh.material.dispose();
      mesh.dispose();
    }
    for (const t of this.textures.values()) t.dispose();
    this.groups.clear();
    this.textures.clear();
    this.geo.dispose();
    for (const pass of this.post.composer.passes) pass.dispose?.();
    this.post.composer.dispose();
    this.renderer.dispose();
  }
  draw(g, p, m, s, dt = 0) {
    this.tilt = foregroundTilt(this.tilt, m, s, dt);
    this.renderer.domElement.briksTilt = this.tilt;
    this.frames++;
    this.elapsed += dt;
    if (this.elapsed >= 2) {
      const fps = this.frames / this.elapsed;
      if (fps < 47) this.auto = this.auto === 'medium' ? 'low' : 'off';
      this.frames = 0;
      this.elapsed = 0;
    }
    let q = s.quality === 'auto' ? this.auto : s.quality;
    const sky = s.scenery === 'skyline';
    const base = sky
      ? skylineResolution(p, q, globalThis.devicePixelRatio || 1)
      : qualityScale(q);
    const k =
      q === 'off'
        ? base
        : Math.max(base, q === 'high' ? 3 : q === 'medium' ? 2.5 : 1.5);
    const width = Math.round(WIDTH * k),
      height = Math.round(HEIGHT * k);
    if (q !== this.q || width !== this.width || height !== this.height) {
      this.q = q;
      this.width = width;
      this.height = height;
      this.renderer.setSize(width, height, false);
      this.post.composer.setSize(width, height);
      this.post.bloom.setSize(width * 0.5, height * 0.5);
    }
    this.renderer.domElement.style.imageRendering =
      q === 'off' ? 'pixelated' : 'auto';
    {
      this.setupSky(p, sky ? localityFor(g) : (g.level?.ch || 0) % 10, sky);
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
      this.moveSky(
        this.view,
        m.ambientTime ?? g.time * 1000,
        s.motion && m.enabled !== false && q !== 'off',
      );
    }
    for (const mesh of this.groups.values()) mesh.count = 0;
    this.scene.background = null;
    this.camera.position.set(...cameraXYZ(this.tilt));
    const zoom = fieldZoom(this.tilt);
    if (this.camera.zoom !== zoom) {
      this.camera.zoom = zoom;
      this.camera.updateProjectionMatrix();
    }
    if (q !== 'off' && g.shake)
      this.camera.position.x += Math.sin(g.shake * 700);
    this.camera.lookAt(0, 0, 0);
    scene(g, p, m, { ...s, quality: q }, this.drawRect);
    for (const [key, mesh] of this.groups) {
      if (mesh.count) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.userData.idle = 0;
      } else if ((mesh.userData.idle = (mesh.userData.idle || 0) + 1) > 180) {
        this.scene.remove(mesh);
        mesh.material.dispose();
        mesh.dispose();
        this.groups.delete(key);
      }
    }
    if (this.textures.size > 512) {
      const used = new Set();
      for (const mesh of this.groups.values())
        if (mesh.material.map) used.add(mesh.material.map);
      for (const [key, tex] of this.textures) {
        if (!used.has(tex)) {
          tex.dispose();
          this.textures.delete(key);
          if (this.textures.size <= 512) break;
        }
      }
    }
    let fx = this.post;
    const light = lightProfile(p, g, { ...s, quality: q });
    fx.light.enabled = !!light;
    if (light) {
      paintSurfaceMask(this.mask.getContext('2d'), g, this.tilt);
      this.maskTexture.needsUpdate = true;
      const u = fx.light.uniforms;
      u.surface.value = this.maskTexture;
      u.strength.value = light.strength;
      u.count.value = light.balls.length;
      u.centers.value.fill(0);
      light.balls.forEach((b, i) => {
        const pos = activeTilt(this.tilt)
          ? projectField(b.x, b.y, 5, this.tilt)
          : b;
        u.centers.value[i * 2] = pos.x;
        u.centers.value[i * 2 + 1] = pos.y;
      });
      u.tint.value = rgb(light.color).map((v) => v / 255);
      u.radius.value = light.radius;
      u.intensity.value = light.halo;
      u.style.value = light.mode;
    }
    const glow = bloomProfile(p, s, q);
    fx.bloom.enabled = glow.strength > 0;
    fx.bloom.strength = glow.strength;
    fx.bloom.threshold = glow.threshold;
    fx.bloom.radius = glow.radius;
    fx.bg.enabled = true;
    fx.render.clear = false;
    fx.render.clearDepth = true;
    fx.crt.enabled = !sky && q !== 'off' && (s.crt || g.shake > 0);
    fx.grade.enabled = sky && q !== 'off';
    fx.skyCRT.enabled = sky && skylineCRTEnabled(p, s, q);
    if (sky) {
      for (const [key, value] of Object.entries(p.scenery.grade))
        fx.grade.uniforms[key].value = value;
      for (const [key, value] of Object.entries(p.scenery.crt))
        fx.skyCRT.uniforms[key].value =
          key === 'uNoise' ? value * introNoise(g) : value;
      fx.skyCRT.uniforms.uRes.value = [width, height];
      fx.skyCRT.uniforms.uTime.value = g.time * 60;
    }
    fx.crt.uniforms.amount.value = s.crt ? p.crt : 0;
    fx.crt.uniforms.hit.value = g.shake * 2;
    fx.crt.uniforms.time.value = g.time;
    fx.crt.uniforms.res.value = [width, height];
    fx.crt.uniforms.noiseScale.value = introNoise(g);
    document.body.classList.remove('crt-fallback', 'neon-fallback');
    if (q === 'off') {
      {
        this.renderer.autoClear = true;
        this.renderer.render(this.bg, this.bgCamera);
        this.renderer.autoClear = false;
        this.renderer.clearDepth();
        this.renderer.render(this.scene, this.camera);
        this.renderer.autoClear = true;
      }
    } else fx.composer.render();
  }
}
