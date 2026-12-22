import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const host = document.getElementById('stage3d');

try {
  init();
} catch (err) {
  console.error('Studio 3D indisponible', err);
  host.innerHTML = '<div class="empty-stage"><h4>3D indisponible</h4><p>WebGL n\'est pas disponible sur ce navigateur.</p></div>';
}

function init() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1d1f22);
  scene.fog = new THREE.Fog(0x1d1f22, 7, 16);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  const cam = new THREE.PerspectiveCamera(30, 0.5, 0.1, 40);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 0.9;
  controls.maxDistance = 7;
  controls.maxPolarAngle = Math.PI * 0.53;
  controls.addEventListener('start', () => { goal = null; });

  /* ---------- textures procédurales ---------- */
  const tex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
  const marble = tex(512, 512, (g, w, h) => {
    g.fillStyle = '#34373b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 28; i++) {
      g.strokeStyle = `rgba(190,195,200,${0.04 + Math.random() * 0.1})`;
      g.lineWidth = 0.5 + Math.random() * 1.5; g.beginPath();
      let x = Math.random() * w, y = 0; g.moveTo(x, y);
      while (y < h) { x += (Math.random() - 0.5) * 40; y += 20 + Math.random() * 30; g.lineTo(x, y); }
      g.stroke();
    }
  });
  marble.repeat.set(3, 1);
  const wood = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#7a5230'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${40 + Math.random() * 40},25,10,${Math.random() * 0.18})`; g.fillRect(0, Math.random() * h, w, 1 + Math.random() * 3); }
  });
  const logoCanvas = document.createElement('canvas'); logoCanvas.width = 1024; logoCanvas.height = 256;
  const logoTex = new THREE.CanvasTexture(logoCanvas); logoTex.colorSpace = THREE.SRGBColorSpace;
  const drawLogo = () => {
    const g = logoCanvas.getContext('2d'); g.clearRect(0, 0, 1024, 256);
    g.fillStyle = '#C59B4E'; g.textAlign = 'center'; g.font = '800 110px Syne, sans-serif'; g.fillText('SMARTCOUTURE', 512, 130);
    g.font = '500 34px Figtree, sans-serif'; g.fillStyle = 'rgba(255,245,230,.7)'; g.fillText('ATELIER PRO', 512, 190);
    logoTex.needsUpdate = true;
  };
  drawLogo(); document.fonts?.ready.then(drawLogo);

  /* ---------- décor du studio ---------- */
  const matWall = new THREE.MeshStandardMaterial({ map: marble, roughness: 0.35, metalness: 0.2 });
  const matWood = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.6 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.22, metalness: 0.65 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wall = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matWall); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };
  wall(9, 4.2, 0, 2.1, -2.4, 0); wall(9, 4.2, -3.6, 2.1, 0, Math.PI / 2); wall(9, 4.2, 3.6, 2.1, 0, -Math.PI / 2);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true }));
  logo.position.set(0, 2.7, -2.38); scene.add(logo);

  const led = new THREE.MeshBasicMaterial({ color: 0xffc27a });
  const strip = (w, d, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), led); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };
  strip(8, 0.03, 0, 3.6, -2.38); strip(8, 0.03, 0, 0.05, -2.38); strip(8, 0.03, -3.58, 3.6, 0, Math.PI / 2); strip(8, 0.03, 3.58, 3.6, 0, Math.PI / 2);
  [[-2.5, 3.4, -2], [2.5, 3.4, -2], [0, 3.4, 1]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xffb866, 6, 7); l.position.set(x, y, z); scene.add(l); });

  scene.add(new THREE.HemisphereLight(0xdde4ee, 0x302820, 0.5));
  const key = new THREE.DirectionalLight(0xfff1dd, 2.2); key.position.set(2.5, 4, 3); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 3, bottom: -1, near: 1, far: 12 });
  scene.add(key);

  // étagères en bois + tissus pliés
  [1.1, 1.7, 2.3].forEach((y, i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.045, 0.4), matWood); b.position.set(-2.1, y, -2.15); scene.add(b);
    ['#6E2C23', '#C59B4E', '#e8e0d0', '#2c3e50', '#556b2f'].forEach((c, k) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12 + (k % 2) * 0.05, 0.3), new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }));
      f.position.set(-2.8 + k * 0.36, y + 0.09 + (k % 2) * 0.025, -2.15); scene.add(f);
    });
  });
  // portant avec vêtements
  const rack = new THREE.Group(); rack.position.set(2.2, 0, -1.9); scene.add(rack);
  const metal = new THREE.MeshStandardMaterial({ color: 0xb8a070, metalness: 0.9, roughness: 0.3 });
  [-0.7, 0.7].forEach((x) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.8, 12), metal); p.position.set(x, 0.9, 0); rack.add(p); });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.4, 12), metal); bar.rotation.z = Math.PI / 2; bar.position.y = 1.75; rack.add(bar);
  ['#6E2C23', '#e8e0d0', '#2c3e50', '#C59B4E', '#1f1f1f'].forEach((c, i) => {
    const gm = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.07), gm); body.position.set(-0.55 + i * 0.27, 1.28, 0); rack.add(body);
  });

  // socle rond en bois
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.06, 64), matWood);
  pedestal.position.y = 0.03; pedestal.receiveShadow = true; pedestal.castShadow = true; scene.add(pedestal);

  /* ---------- mannequin paramétrique (squelette articulé) ---------- */
  const MORPH = {
    homme: { H: 1.78, sh: 0.215, ch: 0.165, wa: 0.14, hi: 0.158, hd: 0.13, nk: 0.065 },
    femme: { H: 1.68, sh: 0.185, ch: 0.15, wa: 0.112, hi: 0.165, hd: 0.13, nk: 0.052 },
    enfant: { H: 1.25, sh: 0.13, ch: 0.098, wa: 0.092, hi: 0.1, hd: 0.165, nk: 0.045 },
  };
  const skin = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, roughness: 0.18, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.9 });
  let mannequin = null, J = null, morph = 'femme';

  const limb = (parent, x, y, len, r) => {
    const piv = new THREE.Group(); piv.position.set(x, y, 0); parent.add(piv);
    const g = new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 8, 16); g.translate(0, -len / 2, 0);
    const m = new THREE.Mesh(g, skin); m.castShadow = true; piv.add(m); return piv;
  };
  const lathe = (pts, mat, sz) => {
    const sp = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(60);
    const geo = new THREE.LatheGeometry(sp, 48); let len = 0, rm = 0; sp.forEach((q, i) => { rm = Math.max(rm, q.x); if (i) len += q.distanceTo(sp[i - 1]); }); uvScale(geo, TAU * rm, len);
    const m = new THREE.Mesh(geo, mat); m.scale.z = sz; m.castShadow = true; return m;
  };

  const TAU = Math.PI * 2;
  let MEAS = {}, FLAGS = [], ANCH = {}, curH = 1.7, lastKey = '';

  // mensurations (mm) -> paramètres du corps, bornés pour éviter les anatomies incohérentes
  function params(name) {
    const b = MORPH[name], g = (id) => (MEAS[id] ? MEAS[id] / 1000 : null);
    const L = (id, v, base, lo, hi) => { if (v == null) return base; const c = Math.min(base * hi, Math.max(base * lo, v)); if (Math.abs(c - v) > 1e-6) FLAGS.push(id); return c; };
    const d = (id, k) => (g(id) == null ? null : g(id) / k);
    const p = { ...b }; p.H = L('hauteur', g('hauteur'), b.H, 0.85, 1.12); const H = p.H;
    p.ch = L('poitrine', d('poitrine', 5.227), b.ch, 0.75, 1.35);
    p.wa = L('taille', d('taille', 5.227), b.wa, 0.75, 1.4);
    p.hi = L('hanches', d('hanches', 5.227), b.hi, 0.75, 1.35);
    p.nk = L('cou', d('cou', TAU), b.nk, 0.75, 1.3);
    p.sh = L('epaules', d('epaules', 2), b.sh, 0.75, 1.25);
    p.inseam = L('entrejambe', g('entrejambe'), 0.47 * H, 0.8, 1.2);
    p.tl = L('dos', g('dos'), 0.21 * H, 0.85, 1.2) / (0.21 * H);
    p.arm = L('manche', g('manche'), 0.33 * H, 0.8, 1.2);
    p.rUA = L('bras', d('bras', TAU), 0.027 * H, 0.7, 1.5);
    p.rFA = L('poignet', d('poignet', TAU / 1.25), 0.021 * H, 0.7, 1.5);
    p.rTh = L('cuisse', d('cuisse', TAU), 0.056 * H, 0.7, 1.4);
    p.rKn = L('genou', d('genou', TAU), 0.038 * H, 0.7, 1.4);
    p.rSh = L('mollet', d('mollet', TAU), 0.04 * H, 0.7, 1.4);
    const c0 = TAU * 0.86 * p.hd * H / 2; p.hs = L('tete', g('tete'), c0, 0.85, 1.15) / c0;
    return p;
  }

  /* ---------- tissu : matériau PBR partagé, motifs, photo ---------- */
  function uvScale(geo, w, h) {
    const uv = geo.attributes.uv, nu = Math.max(1, Math.round(w / 0.25)), nv = h / 0.25; // 1 motif = 25 cm, raccord sans couture
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * nu, uv.getY(i) * nv);
    return geo;
  }
  const fab = new THREE.MeshPhysicalMaterial({ color: '#2c4a7a', roughness: 0.7, side: THREE.DoubleSide, sheen: 0.15, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffffff) });
  const weave = tex(128, 128, (g) => { g.fillStyle = '#888'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) { g.fillStyle = ((x + y) / 4) % 2 ? '#aaa' : '#666'; g.fillRect(x, y, 3, 3); } });
  const PATS = {
    rayures: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#4a4a4a'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 12, 256); },
    pois: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#4a4a4a'; for (let x = 32; x < 256; x += 64) for (let y = 32; y < 256; y += 64) { g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); } },
    carreaux: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 256; i += 64) { g.fillRect(i, 0, 24, 256); g.fillRect(0, i, 256, 24); } },
    wax: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (const [cx, cy] of [[64, 64], [192, 192], [64, 192], [192, 64]]) for (let r = 56, k = 0; r > 4; r -= 9, k++) { g.fillStyle = k % 2 ? '#fff' : '#3a3a3a'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); } },
  };
  const patCache = {}, photoCache = {};
  const patTex = (n) => patCache[n] || (patCache[n] = tex(256, 256, PATS[n]));
  function photoTex(url) {
    if (!url) return null;
    if (url in photoCache) return photoCache[url];
    photoCache[url] = null; const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1024 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
      photoCache[url] = t; applyFabric();
    };
    img.src = url; return null;
  }
  let fabState = { color: null, pattern: 'uni', photo: '', scale: 50, rot: 0, rough: 70, gloss: 15, relief: 30 };
  function applyFabric() {
    const f = fabState, G = GAR[gKind] || {};
    const map = f.pattern === 'photo' ? photoTex(f.photo) : PATS[f.pattern] ? patTex(f.pattern) : null;
    fab.color.set(f.pattern === 'photo' ? '#ffffff' : (f.color || G.col || '#888888'));
    fab.map = map; fab.bumpMap = weave; fab.bumpScale = f.relief / 50;
    fab.roughness = 0.15 + 0.85 * f.rough / 100; fab.sheen = f.gloss / 100; fab.clearcoat = f.gloss / 100 * 0.3;
    const r = 50 / Math.max(10, f.scale), rot = f.rot * Math.PI / 180;
    [[map, r], [weave, r * 6]].forEach(([t, k]) => { if (t) { t.repeat.set(k, k); t.center.set(0.5, 0.5); t.rotation = rot; } });
    fab.needsUpdate = true;
  }

  /* ---------- catalogue de vêtements (une définition de coupe par modèle) ---------- */
  // l: bas du vêtement (fraction de H sous les hanches) · fl: évasement · e: aisance de base (m) · sl: manches · fit: buste ajusté
  const GAR = {
    chemise: { l: -0.09, fl: 0, e: 0.025, sl: 'long', col: '#e8e4da' },
    boubou: { l: -0.36, fl: 0.16, e: 0.07, sl: 'wide', col: '#2c4a7a' },
    blazer: { l: -0.11, fl: 0, e: 0.035, sl: 'long', col: '#23262b', lapel: true },
    robe: { l: -0.3, fl: 0.13, e: 0.012, sl: null, col: '#6E2C23', fit: true },
    pantalon: { legs: true, e: 0.02, col: '#3b3f46' },
  };
  let gKind = 'boubou', gEase = 50, showCloth = true, fitState = { len: 0, width: 0, flare: 0, cint: 50, sleeve: 0 };

  function addGarment(hips, j, p, up, sy, thL, shL, u, f) {
    const G = GAR[gKind]; if (!G || !showCloth) return;
    const H = p.H, F = fitState, ex = Math.max(0.004, G.e + (gEase - 50) / 50 * 0.03 + F.width / 100);
    const mat = fab; applyFabric();
    const tube = (r1, r2, len) => uvScale(new THREE.CylinderGeometry(r1, r2, len, 28, 1, true), TAU * Math.max(r1, r2), len);
    const mk = (geo, parent, x, y, z = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = true; parent.add(m); return m; };
    const map = (pts) => pts.map(([r, y]) => [r, up(y)]);
    if (G.legs) {
      hips.add(lathe(map([[p.hi * 0.88 + ex, -0.06 * H], [p.hi + ex, 0], [(p.hi + p.wa) / 2 + ex, 0.045 * H], [p.wa + ex, 0.1 * H]]), mat, 0.66));
      for (const k of ['R', 'L']) {
        mk(tube(p.rTh + ex + 0.01, p.rKn + ex * 0.6 + 0.008, thL), j['t' + k], 0, -thL / 2);
        const ls = Math.min(shL, Math.max(0.1, shL * 0.97 + F.len / 100));
        mk(tube(p.rKn + ex * 0.6 + 0.008, 0.032 * H + ex * 0.3 + Math.max(0, F.flare) / 100 * 0.06, ls), j['s' + k], 0, -ls / 2);
      }
      return;
    }
    const hem = Math.min(-0.03 * H, Math.max(-(p.inseam + 0.03 * H), G.l * H - F.len / 100)), fl = Math.max(0, G.fl + F.flare / 100 * 0.12) * H * 0.6, bf = (G.fit ? 0.3 : 1) * (1 - (F.cint - 50) / 50 * 0.8);
    hips.add(lathe(map([[p.hi + ex + fl, hem], [p.hi + ex + fl * 0.35, hem * 0.5], [p.hi + ex * (G.fit ? 0.5 : 1), 0], [p.wa + ex * bf, 0.09 * H], [(p.wa + p.ch) / 2 + ex * bf, 0.14 * H], [p.ch + ex * (G.fit ? 0.6 : 1), 0.19 * H], [p.sh * 0.8 + ex * 0.5, 0.25 * H], [p.nk * 1.5, 0.285 * H], [p.nk * 1.18, 0.3 * H]]), mat, 0.64));
    if (G.sl) {
      mk(tube(p.nk * 1.2, p.nk * 1.25, 0.04 * H), hips, 0, 0.315 * H + sy);
      const wide = G.sl === 'wide', r0 = p.rUA + ex + 0.008, rw = p.rFA + ex * 0.6 + 0.008, r1 = wide ? p.rFA * 3.4 + ex : rw;
      for (const k of ['R', 'L']) {
        mk(tube(r0 * (wide ? 1.5 : 1), wide ? r1 * 0.8 : rw + 0.004, u), j['a' + k], 0, -u / 2);
        const lf = Math.min(f * 1.02, Math.max(0.04, f * 0.98 + F.sleeve / 100));
        mk(tube(wide ? r1 * 0.8 : rw + 0.004, r1, lf), j['f' + k], 0, -lf / 2);
      }
    }
    if (G.lapel) for (const s of [1, -1]) mk(new THREE.BoxGeometry(0.05, 0.2 * H, 0.012), hips, s * 0.045, up(0.2 * H), p.ch * 0.66, s * 0.22);
  }

  function build(name) {
    if (mannequin) { scene.remove(mannequin); mannequin.traverse((o) => o.geometry?.dispose()); }
    FLAGS = []; ANCH = {};
    const p = params(name), H = p.H; curH = H;
    const sy = (p.tl - 1) * 0.21 * H, w = 0.09 * H, up = (y) => (y <= w ? y : w + (y - w) * p.tl);
    const g = new THREE.Group(); g.position.y = 0.06; scene.add(g);
    const hips = new THREE.Group(); hips.position.y = p.inseam + 0.06 * H; g.add(hips);
    const A = (id, parent, x, y, z, nx, ny, nz) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.userData.n = new THREE.Vector3(nx, ny, nz); parent.add(o); ANCH[id] = o; };
    hips.add(lathe([[p.hi * 0.86, -0.06], [p.hi, 0], [(p.hi + p.wa) / 2, 0.045], [p.wa, 0.09], [(p.wa + p.ch) / 2, 0.14], [p.ch, 0.19], [p.sh * 0.8, 0.25], [p.nk * 1.5, 0.285], [p.nk, 0.3]].map(([r, y]) => [r, up(y * H)]), skin, 0.62));
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(p.nk, p.nk * 1.05, 0.045 * H, 24), skin); neck.position.y = 0.32 * H + sy; neck.castShadow = true; hips.add(neck);
    const hr = p.hd * H / 2 * p.hs, head = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), skin);
    head.scale.set(hr * 0.8, hr, hr * 0.92); head.position.y = 0.34 * H + sy + hr; head.castShadow = true; hips.add(head);
    hips.add(lathe([[p.hi * 0.95, -0.075], [p.hi * 1.045, -0.02], [p.hi * 1.03, 0.035]].map(([r, y]) => [r, y * H]), white, 0.66));

    const u = 0.53 * p.arm, f = 0.47 * p.arm, legTot = p.inseam + 0.02 * H, thL = 0.52 * legTot, shL = 0.48 * legTot, j = {};
    for (const [s, k] of [[1, 'R'], [-1, 'L']]) {
      j['a' + k] = limb(hips, s * p.sh, 0.255 * H + sy, u, p.rUA);
      j['f' + k] = limb(j['a' + k], 0, -u, f, p.rFA);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.024 * H, 16, 12), skin); hand.position.y = -f; hand.castShadow = true; j['f' + k].add(hand);
      j['t' + k] = limb(hips, s * p.hi * 0.5, -0.02 * H, thL, p.rTh);
      j['s' + k] = limb(j['t' + k], 0, -thL, shL, p.rSh);
      const knee = new THREE.Mesh(new THREE.SphereGeometry(p.rKn, 16, 12), skin); knee.castShadow = true; j['s' + k].add(knee);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.042 * H, 0.03 * H, 0.14 * H), skin); foot.position.set(0, -shL, 0.03 * H); foot.castShadow = true; j['s' + k].add(foot);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(p.rTh * 1.15, p.rTh * 1.12, 0.13 * H, 24), white); sh.position.y = -0.065 * H; sh.castShadow = true; j['t' + k].add(sh);
    }
    // repères de mesure attachés aux os : ils suivent la morphologie et la pose
    A('cou', hips, 0, 0.32 * H + sy, p.nk, 0, 0, 1); A('epaules', hips, p.sh, 0.255 * H + sy, 0, 1, 0, 0);
    A('poitrine', hips, 0, up(0.19 * H), p.ch * 0.62, 0, 0, 1); A('taille', hips, 0, 0.09 * H, p.wa * 0.62, 0, 0, 1);
    A('hanches', hips, 0, 0, p.hi * 0.66, 0, 0, 1); A('dos', hips, 0, up(0.2 * H), -p.ch * 0.62, 0, 0, -1);
    A('entrejambe', hips, 0, -0.06 * H, p.hi * 0.3, 0, 0, 1); A('tete', hips, hr * 0.8, 0.34 * H + sy + hr, 0, 1, 0, 0);
    A('bras', j.aR, p.rUA, -u / 2, 0, 1, 0, 0); A('manche', j.fR, p.rFA, -f / 2, 0, 1, 0, 0); A('poignet', j.fR, p.rFA * 0.8, -f * 0.92, 0, 1, 0, 0);
    A('cuisse', j.tR, 0, -thL * 0.4, p.rTh, 0, 0, 1); A('genou', j.sR, 0, 0, p.rKn, 0, 0, 1); A('mollet', j.sR, p.rSh, -shL * 0.35, 0, 1, 0, 0);
    addGarment(hips, j, p, up, sy, thL, shL, u, f);
    mannequin = g; J = j; applyPose();
    pedestal.scale.set(H > 1.5 ? 1 : 0.8, 1, H > 1.5 ? 1 : 0.8);
    controls.target.set(0, 0.06 + H * 0.5, 0);
    return H;
  }

  /* ---------- repères de mesure (suivent le corps) ---------- */
  const mhost = document.createElement('div'); mhost.style.cssText = 'position:absolute;inset:0;z-index:11;pointer-events:none';
  host.parentElement.appendChild(mhost);
  const marks = {}; let showMarks = true; const v3 = new THREE.Vector3();
  function syncMarks() {
    const list = (typeof state !== 'undefined' && state.measures) || [];
    list.forEach((m) => {
      if (!ANCH[m.id]) return;
      let b = marks[m.id];
      if (!b) {
        b = marks[m.id] = document.createElement('button'); b.className = 'hotspot'; b.innerHTML = '<span class="tip"></span>';
        b.onclick = () => { state.focusMeasure = m.id; openMeasureModal(state.measures.find((x) => x.id === m.id)); };
        mhost.appendChild(b);
      }
      b.firstChild.textContent = `${m.label} · ${fmtMeasure(m.mm)}${FLAGS.includes(m.id) ? ' · limite 3D' : ''}`;
    });
  }
  function updateMarks() {
    const hide = !showMarks || (typeof state !== 'undefined' && state.photoUrl);
    mhost.style.display = hide ? 'none' : 'block'; if (hide) return;
    const w = host.clientWidth, h = host.clientHeight;
    for (const id in marks) {
      const a = ANCH[id], b = marks[id];
      if (!a) { b.style.display = 'none'; continue; }
      a.getWorldPosition(v3); const facing = a.userData.n.dot(cam.position.clone().sub(v3)) > 0;
      v3.project(cam);
      b.style.display = v3.z > 1 ? 'none' : 'flex'; b.style.left = `${(v3.x * 0.5 + 0.5) * w}px`; b.style.top = `${(-v3.y * 0.5 + 0.5) * h}px`;
      b.style.opacity = facing ? 1 : 0.3; b.classList.toggle('flip', v3.x > 0.1);
    }
  }
  function setMeasures(list) {
    MEAS = {}; (list || []).forEach((m) => { MEAS[m.id] = m.mm; });
    const key = JSON.stringify(MEAS);
    if (mannequin && key !== lastKey) { lastKey = key; build(morph); }
    syncMarks();
  }

  /* ---------- poses ---------- */
  const POSES = { 'Naturelle': { a: 0.1, f: -0.12, l: 0.035 }, 'Bras écartés': { a: 0.7, f: -0.05, l: 0.05 }, 'Bras levés': { a: 2.85, f: 0, l: 0.05 } };
  const poseNames = Object.keys(POSES); let poseIdx = 0; const cur = { ...POSES.Naturelle };
  function applyPose() {
    if (!J) return;
    J.aR.rotation.z = cur.a; J.aL.rotation.z = -cur.a;
    J.fR.rotation.x = J.fL.rotation.x = cur.f;
    J.tR.rotation.z = cur.l; J.tL.rotation.z = -cur.l;
  }

  /* ---------- caméra ---------- */
  let goal = null;
  const dist = () => curH * 2.15;
  function setView(name) {
    const az = { face: 0, profil: Math.PI / 2, dos: Math.PI }[name] ?? 0;
    controls.autoRotate = false; spinBtn()?.classList.remove('on');
    goal = { az, r: dist(), y: controls.target.y + 0.04 * curH };
  }
  const spinBtn = () => document.querySelector('[data-v3d="spin"]');
  function animateCam(k) {
    if (!goal) return;
    const t = controls.target, a0 = Math.atan2(cam.position.x - t.x, cam.position.z - t.z);
    const da = ((goal.az - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const r0 = Math.hypot(cam.position.x - t.x, cam.position.z - t.z);
    const a = a0 + da * k, r = r0 + (goal.r - r0) * k;
    cam.position.set(t.x + Math.sin(a) * r, cam.position.y + (goal.y - cam.position.y) * k, t.z + Math.cos(a) * r);
    if (Math.abs(da) < 0.002 && Math.abs(goal.r - r) < 0.01) goal = null;
  }

  /* ---------- API publique + UI ---------- */
  function setMorph(name) {
    if (!MORPH[name]) return;
    const changed = name !== morph || !mannequin; morph = name;
    if (!changed) return;
    build(name); syncMarks();
    const t = controls.target, a = Math.atan2(cam.position.x - t.x, cam.position.z - t.z);
    goal = { az: a, r: dist(), y: t.y + 0.04 * curH };
  }
  function cyclePose(reset) {
    poseIdx = reset ? 0 : (poseIdx + 1) % poseNames.length;
    const b = document.getElementById('btnPose3d'); if (b) b.textContent = poseNames[poseIdx];
    return poseNames[poseIdx];
  }
  const capture = (t = 'image/jpeg') => { renderer.render(scene, cam); return renderer.domElement.toDataURL(t, 0.85); };
  window.Studio3D = { capture, setFabric: (f) => { fabState = { ...fabState, ...f }; applyFabric(); }, setMorph, setMeasures, setGarment: (k, e, fit) => {
      const fc = fit && JSON.stringify({ ...fitState, ...fit }) !== JSON.stringify(fitState);
      if (!GAR[k] || (k === gKind && e === gEase && !fc)) return;
      gKind = k; gEase = e; if (fit) fitState = { ...fitState, ...fit }; if (mannequin) build(morph);
    },
    exportGLB: () => new GLTFExporter().parse(mannequin, (buf) => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' })); a.download = 'smartcouture-mannequin.glb'; a.click();
    }, (e) => console.error(e), { binary: true }), setView, cyclePose, setPose: (n) => { poseIdx = Math.max(0, poseNames.indexOf(n)); }, get morph() { return morph; } };

  document.querySelectorAll('[data-v3d]').forEach((b) => b.addEventListener('click', () => {
    const v = b.dataset.v3d;
    if (v === 'pose') cyclePose();
    else if (v === 'spin') { controls.autoRotate = !controls.autoRotate; controls.autoRotateSpeed = 3; goal = null; b.classList.toggle('on', controls.autoRotate); }
    else if (v === 'shot') { const a = document.createElement('a'); a.href = capture('image/png'); a.download = 'apercu-smartcouture.png'; a.click(); }
    else if (v === 'cloth') { showCloth = !showCloth; b.classList.toggle('on', showCloth); build(morph); }
    else if (v === 'marks') { showMarks = !showMarks; b.classList.toggle('on', showMarks); }
    else setView(v);
  }));
  document.getElementById('btnReset')?.addEventListener('click', () => { cyclePose(true); setView('face'); });

  const resize = () => {
    const w = host.clientWidth || 312, h = host.clientHeight || 622;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(host); resize();

  const first = document.querySelector('[data-morph].active')?.dataset.morph || 'femme';
  morph = first; if (typeof state !== 'undefined' && state.measures) state.measures.forEach((m) => { MEAS[m.id] = m.mm; });
  if (typeof state !== 'undefined') { if (GAR[state.garment]) gKind = state.garment; gEase = state.ease; if (state.fits?.[state.garment]) fitState = { ...fitState, ...state.fits[state.garment] }; if (state.fabric) fabState = { ...fabState, ...state.fabric }; }
  lastKey = JSON.stringify(MEAS); const H0 = build(first); syncMarks();
  cam.position.set(Math.sin(0.5) * H0 * 2.15, controls.target.y + 0.04 * H0, Math.cos(0.5) * H0 * 2.15);

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05), k = Math.min(1, dt * 6), tgt = POSES[poseNames[poseIdx]];
    for (const key2 in cur) cur[key2] += (tgt[key2] - cur[key2]) * k;
    applyPose(); animateCam(Math.min(1, dt * 4)); controls.update();
    renderer.render(scene, cam); updateMarks();
  });
}
