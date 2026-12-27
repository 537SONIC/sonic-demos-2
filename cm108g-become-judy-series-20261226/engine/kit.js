// CM108G 3D Drama Engine — CC0 GLB Asset Loader (Kenney / Quaternius)
// Resolves GLB paths relative to ../assets/kit/ via import.meta.url, enforces Layer 1 sanitizeNormals(),
// supports zScale, remapPalette, swivel, collider, occluder, and clear error logging.
import { THREE, toon, addOutline } from './core.js';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/jsm/meshopt_decoder.module.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

const cache = new Map();
const DEFAULT_KIT_BASE = new URL('../assets/kit/', import.meta.url).href;

export const SWIVELS = [];

export function clearSwivels() {
  SWIVELS.length = 0;
}

export function pruneSwivels() {
  const inScene = (o) => {
    let cur = o;
    while (cur) {
      if (cur.isScene) return true;
      cur = cur.parent;
    }
    return false;
  };
  for (let i = SWIVELS.length - 1; i >= 0; i--) {
    if (!inScene(SWIVELS[i])) SWIVELS.splice(i, 1);
  }
}

function normalizeKitBase(base) {
  if (!base) return DEFAULT_KIT_BASE;
  const b = String(base).endsWith('/') ? String(base) : `${base}/`;
  if (/assets\/kit\/$|\/kit\/$/.test(b)) return b;
  return `${b}assets/kit/`;
}

// Resolves canonical asset names relative to ../assets/kit/:
// - 'furniture-kit/desk'          -> ../assets/kit/k/furniture-kit__desk.glb
// - 'k/furniture-kit__desk'       -> ../assets/kit/k/furniture-kit__desk.glb
// - 'q/BookCaseLargeBooks'        -> ../assets/kit/q/furniture__BookCaseLargeBooks.glb (fallback: q/BookCaseLargeBooks.glb)
// - 'q/furniture__BookCaseLargeBooks' -> ../assets/kit/q/furniture__BookCaseLargeBooks.glb
// Keep this allowlist in sync with assets/kit/manifest.json. All other GLBs stay local.
const sharedAtari = new Set([
  'k/city-kit-commercial__detail-awning-wide.glb',
  'k/fantasy-town-kit__banner-green.glb',
  'k/fantasy-town-kit__banner-red.glb',
  'k/furniture-kit__benchCushion.glb',
  'k/furniture-kit__bookcaseClosedWide.glb',
  'k/furniture-kit__bookcaseOpen.glb',
  'k/furniture-kit__bookcaseOpenLow.glb',
  'k/furniture-kit__books.glb',
  'k/furniture-kit__cabinetTelevision.glb',
  'k/furniture-kit__cardboardBoxClosed.glb',
  'k/furniture-kit__cardboardBoxOpen.glb',
  'k/furniture-kit__chairCushion.glb',
  'k/furniture-kit__chairDesk.glb',
  'k/furniture-kit__chairModernCushion.glb',
  'k/furniture-kit__coatRackStanding.glb',
  'k/furniture-kit__computerKeyboard.glb',
  'k/furniture-kit__computerMouse.glb',
  'k/furniture-kit__desk.glb',
  'k/furniture-kit__kitchenCoffeeMachine.glb',
  'k/furniture-kit__lampRoundFloor.glb',
  'k/furniture-kit__lampSquareTable.glb',
  'k/furniture-kit__lampWall.glb',
  'k/furniture-kit__laptop.glb',
  'k/furniture-kit__loungeChair.glb',
  'k/furniture-kit__loungeSofaLong.glb',
  'k/furniture-kit__pillowBlue.glb',
  'k/furniture-kit__plantSmall1.glb',
  'k/furniture-kit__plantSmall2.glb',
  'k/furniture-kit__plantSmall3.glb',
  'k/furniture-kit__pottedPlant.glb',
  'k/furniture-kit__rugRectangle.glb',
  'k/furniture-kit__rugRound.glb',
  'k/furniture-kit__sideTable.glb',
  'k/furniture-kit__sideTableDrawers.glb',
  'k/furniture-kit__speakerSmall.glb',
  'k/furniture-kit__stoolBar.glb',
  'k/furniture-kit__tableCloth.glb',
  'k/furniture-kit__tableCoffee.glb',
  'k/furniture-kit__trashcan.glb',
  'k/mini-arcade__vending-machine.glb',
  'k/mini-shop__cash-register.glb',
  'k/mini-shop__clothing-rack.glb',
  'k/mini-shop__hand-truck.glb',
  'k/mini-shop__mannequin.glb',
  'k/nature-kit__plant_bushDetailed.glb',
  'k/nature-kit__tree_oak.glb',
  'k/retro-urban-kit__detail-bench.glb'
]);

export function resolveKitUrl(name, base = null) {
  const url = localKitUrl(name, base);
  if (!url.startsWith(DEFAULT_KIT_BASE)) return url;
  const key = url.slice(DEFAULT_KIT_BASE.length);
  if (key === 'q/furniture__BookCaseLargeBooks.glb') {
    return 'https://demo.537sonic.cc/rooftop-ramble-glb-20261216/antigravity-25d/assets/glb/bookcase_full.glb';
  }
  return sharedAtari.has(key) ? 'https://demo.537sonic.cc/atari-moment-theatre-20261219/assets/kit/' + key : url;
}

function localKitUrl(name, base) {
  if (/^(https?:|\/|\.\.?\/)/.test(name)) {
    return name.endsWith('.glb') ? name : `${name}.glb`;
  }
  const kitBase = normalizeKitBase(base);
  const clean = String(name).replace(/\.glb$/i, '');
  const slash = clean.indexOf('/');
  if (slash === -1) {
    const dir = clean.startsWith('furniture__') ? 'q' : 'k';
    return `${kitBase}${dir}/${clean}.glb`;
  }
  const prefix = clean.slice(0, slash);
  const rest = clean.slice(slash + 1);
  if (prefix === 'k') return `${kitBase}k/${rest}.glb`;
  if (prefix === 'q') {
    return rest.includes('__') ? `${kitBase}q/${rest}.glb` : `${kitBase}q/furniture__${rest}.glb`;
  }
  return `${kitBase}k/${prefix}__${rest}.glb`;
}

function fallbackUrlFor(name, base = null) {
  const clean = String(name).replace(/\.glb$/i, '');
  if (clean.startsWith('q/') && !clean.slice(2).includes('__')) {
    return `${normalizeKitBase(base)}q/${clean.slice(2)}.glb`;
  }
  return null;
}

// Layer 1 of 4-layer NaN-normal Bloom fix: detect and repair zero-length or non-finite normals on EVERY GLB mesh
export function sanitizeNormals(geo) {
  if (!geo) return;
  const n = geo.attributes?.normal;
  if (!n) {
    if (geo.attributes?.position) geo.computeVertexNormals();
  }
  const check = geo.attributes?.normal;
  if (!check) return;
  let bad = false;
  for (let i = 0; i < check.count; i++) {
    const x = check.getX(i);
    const y = check.getY(i);
    const z = check.getZ(i);
    const l2 = x * x + y * y + z * z;
    if (!Number.isFinite(l2) || l2 < 1e-6) {
      bad = true;
      break;
    }
  }
  if (!bad) return;
  if (geo.attributes?.position) geo.computeVertexNormals();
  const n2 = geo.attributes?.normal;
  if (!n2) return;
  for (let i = 0; i < n2.count; i++) {
    const x = n2.getX(i);
    const y = n2.getY(i);
    const z = n2.getZ(i);
    const l2 = x * x + y * y + z * z;
    if (!Number.isFinite(l2) || l2 < 1e-6) n2.setXYZ(i, 0, 1, 0);
  }
  n2.needsUpdate = true;
}

// Warm Ghibli/Zelda palette harmonization for Kenney foliage & bark
export function remapPalette(src) {
  const c = src?.color ? src.color.clone() : new THREE.Color(0xffffff);
  if (src?.map) return c;
  const nm = (src?.name || '').toLowerCase();
  const hsl = {};
  c.getHSL(hsl);
  const isTealFoliage = hsl.h > 0.36 && hsl.h < 0.54 && hsl.s > 0.35;
  if (nm.includes('leaf') || nm.includes('grass') || nm.includes('hedge') || nm.includes('foliage') || nm.includes('bush') || isTealFoliage) {
    c.setHSL(
      0.24 + (hsl.l - 0.5) * 0.08,
      Math.min(0.48, Math.max(0.32, hsl.s * 0.58)),
      Math.min(0.44, Math.max(0.25, hsl.l * 0.72))
    );
  } else if (nm.includes('woodbark') || nm.includes('bark') || (nm.includes('wood') && hsl.h < 0.12 && hsl.l > 0.45)) {
    c.set(0x73523a);
  }
  return c;
}

function prep(root, { doRemap = true } = {}) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    sanitizeNormals(o.geometry);
    const src = Array.isArray(o.material) ? o.material[0] : o.material;
    const col = doRemap ? remapPalette(src) : (src?.color ? src.color.clone() : new THREE.Color(0xffffff));
    const m = toon(col.getHex(), {
      map: src?.map || null,
      transparent: !!src?.transparent,
      opacity: src?.opacity ?? 1,
      paint: true,
    });
    if (src?.map) {
      src.map.colorSpace = THREE.SRGBColorSpace;
      m.color.set(0xffffff).multiply(src.color || new THREE.Color(1, 1, 1));
    }
    if (src?.emissive && src.emissive.getHex()) {
      m.emissive = src.emissive.clone();
      m.emissiveIntensity = src.emissiveIntensity ?? 1;
    }
    o.material = m;
    o.castShadow = true;
    o.receiveShadow = true;
  });
  return root;
}

function loadOne(name, base) {
  const primary = resolveKitUrl(name, base);
  const alt = fallbackUrlFor(name, base);
  return new Promise((res, rej) => {
    loader.load(
      primary,
      (g) => res(prep(g.scene)),
      undefined,
      (err) => {
        if (alt) {
          loader.load(
            alt,
            (g2) => res(prep(g2.scene)),
            undefined,
            (err2) => {
              console.error(`[kit] Failed to load GLB "${name}" from ${primary} (and fallback ${alt}):`, err2);
              rej(new Error(`GLB load failed for "${name}" (${primary}): ${err2?.message || err2}`));
            }
          );
        } else {
          console.error(`[kit] Failed to load GLB "${name}" from ${primary}:`, err);
          rej(new Error(`GLB load failed for "${name}" (${primary}): ${err?.message || err}`));
        }
      }
    );
  });
}

export async function loadKit(names, base = null) {
  const list = Array.isArray(names) ? names : [names];
  await Promise.all(list.map((n) => {
    if (!cache.has(n)) {
      const p = loadOne(n, base).then((scene) => {
        p._v = scene;
        return scene;
      });
      cache.set(n, p);
    }
    return cache.get(n);
  }));
}

export async function preloadKit(names, base = null) {
  await loadKit(names, base);
  const list = Array.isArray(names) ? names : [names];
  for (const n of list) {
    const p = cache.get(n);
    if (p && !p._v) p._v = await p;
  }
}

// Place a preloaded GLB prop anchored at bottom-center pos=[x,y,z]
// Supports size:[w,h,d], stretch, scale, yScale, zScale, rot, tint, remapPalette,
// outline, ink, collide/collider, occlude/occluder, swivel, noAO, name, parent
export function kit(set, name, pos, opts = {}) {
  const p = cache.get(name);
  if (!p || !p._v) {
    const msg = `[kit] Asset not loaded before placement: "${name}". Call await preloadKit([...]) first.`;
    console.error(msg);
    throw new Error(msg);
  }
  const g = p._v.clone(true);
  const box = new THREE.Box3().setFromObject(g);
  const sz = box.getSize(new THREE.Vector3());
  const safeDiv = (num, den) => (den > 1e-5 ? num / den : 1);
  let s = [1, 1, 1];
  if (opts.size) {
    const [w, h, d] = opts.size;
    const ref = [
      w != null ? safeDiv(w, sz.x) : null,
      h != null ? safeDiv(h, sz.y) : null,
      d != null ? safeDiv(d, sz.z) : null,
    ];
    const given = ref.filter((v) => v != null);
    const u = given.length ? Math.min(...given) : 1;
    s = opts.stretch ? ref.map((v) => v ?? u) : [u, u, u];
  } else if (opts.scale) {
    s = Array.isArray(opts.scale) ? [...opts.scale] : [opts.scale, opts.scale, opts.scale];
  }
  if (opts.yScale) s[1] *= opts.yScale;
  if (opts.zScale) s[2] *= opts.zScale; // Shortens deep seats so chibi thighs clear front edge cleanly

  const c = box.getCenter(new THREE.Vector3());
  const holder = new THREE.Group();
  g.position.set(-c.x * s[0], -box.min.y * s[1], -c.z * s[2]);
  g.scale.set(s[0], s[1], s[2]);
  holder.add(g);
  holder.position.set(pos[0], pos[1], pos[2]);
  holder.name = opts.name || `kit:${String(name).split('/').pop()}`;
  holder.rotation.y = THREE.MathUtils.degToRad(opts.rot || 0);
  (opts.parent || set.root).add(holder);

  const occlude = opts.occlude ?? opts.occluder;
  const collide = opts.collide ?? opts.collider;

  const meshes = [];
  g.traverse((o) => {
    if (o.isMesh && !o.userData.isOutline) meshes.push(o);
  });
  for (const o of meshes) {
    sanitizeNormals(o.geometry);
    if (opts.tint != null && !o.material?.map) {
      o.material = toon(opts.tint, { noAO: opts.noAO, paint: true });
    }
    if (opts.noAO) o.userData.noAO = true;
    if (opts.noShadow) o.castShadow = false;
    if (opts.outline !== false) addOutline(o, opts.ink ?? 0.008);
    if (occlude) set.stage.occluders.push(o);
  }
  if (collide) {
    holder.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(holder);
    const kind = typeof collide === 'string' ? collide : 'solid';
    set.colliderBox([b.min.x, b.min.y, b.min.z], [b.max.x, b.max.y, b.max.z], kind, opts.name || name);
  }
  if (opts.swivel) {
    holder.userData.swivel = true;
    SWIVELS.push(holder);
    set.stage?.onClear?.(pruneSwivels);
  }
  return holder;
}
