// CM108G 3D Drama Engine — Declarative SetBuilder (geometry, floors, walls, lights, colliders, marks)
import { THREE, toon, addOutline, addInkEdges } from './core.js';
import { RoundedBoxGeometry } from '../vendor/jsm/geometries/RoundedBoxGeometry.js';

export class SetBuilder {
  constructor(stage, root = null) {
    this.stage = stage;
    if (!root && !stage.setRoot) stage.clearSet();
    this.root = root || stage.setRoot;
    this.marks = {};
    this.paths = {};
    this.anim = []; // per-frame callbacks (t, dt)
    this.panels = {}; // named dynamic panels/boards
    this.camBounds = null;
  }

  _place(mesh, pos = [0, 0, 0], rotY = 0, parent = this.root) {
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.y = (rotY * Math.PI) / 180;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Box anchored at bottom-center pos=[x,y,z]; collide: 'solid'|'glass'|'seat'|'decor'|'opening'|false
  box(w, h, d, color, pos = [0, 0, 0], opts = {}) {
    const r = opts.bevel ? Math.min(opts.bevel, w * 0.4, h * 0.4, d * 0.4) : 0;
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, opts.bevelSeg || 2, r) : new THREE.BoxGeometry(w, h, d);
    g.translate(0, h / 2, 0);
    const mat = opts.mat || toon(color, opts);
    const m = this._place(new THREE.Mesh(g, mat), pos, opts.rot || 0, opts.parent);
    m.name = opts.name || `box${w}x${h}x${d}@${pos.map((v) => +(+v).toFixed(2)).join(',')}`;
    if (opts.noAO) m.userData.noAO = true;
    if (opts.edges) addInkEdges(m, 28, opts.edgeColor ?? 0x473832, opts.edgeOpacity ?? 0.36);
    else if (opts.outline !== false) addOutline(m, opts.ink ?? 0.008, opts.inkColor ?? 0x453732);
    if (opts.collide !== false) this.collider(m, opts.collide || 'solid', opts.name);
    if (opts.occlude !== false && !opts.transparent) this.stage.occluders.push(m);
    if (opts.noShadow) m.castShadow = false;
    if (opts.noReceive) m.receiveShadow = false;
    return m;
  }

  cyl(rTop, rBot, h, color, pos = [0, 0, 0], opts = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, opts.seg || 18);
    g.translate(0, h / 2, 0);
    const m = this._place(new THREE.Mesh(g, opts.mat || toon(color, opts)), pos, opts.rot || 0, opts.parent);
    m.name = opts.name || `cyl${rTop}/${h}@${pos.map((v) => +(+v).toFixed(2)).join(',')}`;
    if (opts.noAO) m.userData.noAO = true;
    if (opts.outline !== false) addOutline(m, opts.ink ?? 0.007, opts.inkColor ?? 0x453732);
    if (opts.collide !== false) this.collider(m, opts.collide || 'solid', opts.name);
    if (opts.occlude !== false && !opts.transparent) this.stage.occluders.push(m);
    if (opts.noShadow) m.castShadow = false;
    return m;
  }

  sphere(r, color, pos, opts = {}) {
    const m = this._place(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), opts.mat || toon(color, opts)), pos, 0, opts.parent);
    if (opts.name) m.name = opts.name;
    if (opts.noAO) m.userData.noAO = true;
    if (opts.outline !== false) addOutline(m, opts.ink ?? 0.007, opts.inkColor ?? 0x453732);
    if (opts.collide) this.collider(m, opts.collide, opts.name);
    if (opts.noShadow) m.castShadow = false;
    return m;
  }

  // Floor plane (non-colliding, y=0 by default)
  floor(w, d, color, pos = [0, 0, 0], opts = {}) {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    const m = this._place(new THREE.Mesh(g, opts.mat || toon(color, opts)), [pos[0], pos[1] + (opts.lift || 0), pos[2]], opts.rot || 0, opts.parent);
    m.name = opts.name || `floor${w}x${d}@${pos.map((v) => +(+v).toFixed(2)).join(',')}`;
    m.castShadow = false;
    if (opts.noAO) m.userData.noAO = true;
    return m;
  }

  // Vertical textured plane (posters, windows, signage)
  plane(w, h, pos, rotY, opts = {}) {
    const g = new THREE.PlaneGeometry(w, h);
    const mat = opts.mat || (opts.basic
      ? new THREE.MeshBasicMaterial({
        color: opts.color ?? 0xffffff,
        map: opts.map || null,
        transparent: !!opts.transparent,
        opacity: opts.opacity ?? 1,
        side: opts.side ?? THREE.FrontSide,
        toneMapped: false,
      })
      : toon(opts.color ?? 0xffffff, {
        map: opts.map,
        transparent: opts.transparent,
        opacity: opts.opacity,
        side: opts.side,
        noPaint: opts.noPaint ?? true,
      }));
    const m = this._place(new THREE.Mesh(g, mat), pos, rotY, opts.parent);
    if (opts.name) m.name = opts.name;
    m.castShadow = false;
    if (opts.noAO || opts.basic) m.userData.noAO = true;
    if (opts.occlude) this.stage.occluders.push(m);
    return m;
  }

  // Auto-fit crisp CanvasTexture for signs and labels
  textTexture(lines, { w = 1024, h = 512, bg = '#ffffff', fg = '#1f1a1c', font = 900, size = 120, pad = 40, align = 'center', border = null } = {}) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    if (bg) {
      x.fillStyle = bg;
      x.fillRect(0, 0, w, h);
    }
    if (border) {
      x.strokeStyle = border;
      x.lineWidth = 14;
      x.strokeRect(7, 7, w - 14, h - 14);
    }
    const arr = Array.isArray(lines) ? lines : [lines];
    let s = size;
    x.textBaseline = 'middle';
    x.textAlign = align;
    const fam = '"Inter","Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
    for (;;) {
      x.font = `${font} ${s}px ${fam}`;
      const maxW = Math.max(...arr.map((l) => x.measureText(l).width));
      if ((maxW <= w - pad * 2 && s * 1.25 * arr.length <= h - pad * 2) || s < 14) break;
      s -= 4;
    }
    x.fillStyle = fg;
    const lh = s * 1.25;
    const y0 = h / 2 - (lh * (arr.length - 1)) / 2;
    const tx = align === 'left' ? pad : align === 'right' ? w - pad : w / 2;
    arr.forEach((l, i) => x.fillText(l, tx, y0 + i * lh));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.userData.canvas = c;
    return t;
  }

  // Framed standing/mounted billboard
  billboard(w, h, pos, rotY, lines, opts = {}) {
    const grp = new THREE.Group();
    this._place(grp, pos, rotY);
    const tex = this.textTexture(lines, { w: 1024, h: Math.round(1024 * h / w), ...opts.text });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    face.position.set(0, (opts.lift ?? 0) + h / 2, 0.06);
    face.userData.noAO = true;
    grp.add(face);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.1), toon(opts.frame ?? 0x3a3438));
    back.position.set(0, (opts.lift ?? 0) + h / 2, 0);
    grp.add(back);
    addOutline(back, 0.02);
    if (opts.legs !== false && (opts.lift ?? 0) > 0) {
      for (const sx of [-w / 3, w / 3]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, opts.lift, 0.2), toon(0x55505a));
        leg.position.set(sx, opts.lift / 2, -0.05);
        grp.add(leg);
      }
    }
    grp.userData.face = face;
    grp.userData.tex = tex;
    return grp;
  }

  light(kind, color, intensity, pos, opts = {}) {
    let l;
    if (kind === 'point') {
      l = new THREE.PointLight(color, intensity, opts.distance ?? 12, opts.decay ?? 1.6);
    } else if (kind === 'spot') {
      l = new THREE.SpotLight(color, intensity, opts.distance ?? 20, opts.angle ?? 0.7, opts.penumbra ?? 0.5, opts.decay ?? 1.4);
      if (opts.target) {
        l.target.position.set(...opts.target);
        this.root.add(l.target);
      }
    } else {
      l = new THREE.PointLight(color, intensity, opts.distance ?? 12, opts.decay ?? 1.6);
    }
    l.position.set(...pos);
    l.castShadow = !!opts.shadow;
    this.root.add(l);
    return l;
  }

  // Register world-space AABB collider from a mesh/group
  collider(obj, kind = 'solid', name = '') {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    this.stage.colliders.push({ box, kind, name, obj });
    return box;
  }

  // Register explicit AABB collider
  colliderBox(min, max, kind = 'solid', name = '') {
    const box = new THREE.Box3(new THREE.Vector3(...min), new THREE.Vector3(...max));
    this.stage.colliders.push({ box, kind, name });
    return box;
  }

  // Named blocking mark: [x, z, facingDeg (0=+Z south, 90=+X east), y=0, extra={ seated, seatObj }]
  mark(name, x, z, facing = 0, y = 0, extra = null) {
    this.marks[name] = extra ? { x, y, z, facing, ...extra } : { x, y, z, facing };
    return this.marks[name];
  }

  setCamBounds(bounds) {
    this.camBounds = { ...bounds };
    return this.camBounds;
  }

  onFrame(fn) {
    this.anim.push(fn);
  }

  update(t, dt) {
    for (const fn of this.anim) fn(t, dt);
  }
}

// Cardinal facings in degrees: +X East, -Z North, +Z South, -X West
export const FACE = { S: 0, E: 90, N: 180, W: -90 };
