// AOM – Makine Otomasyonu: boru ekstrüzyon hattı simülasyonu
// Ölçek: 1 birim = 250 mm. Hat +x yönünde akar, boru ekseni y = E.
// Bütün hareketler tek bir t (saniye) değerinden hesaplanır; 16 saniyede sahne kendini tekrarlar.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

export const CEVRIM = 4;                       // saniye / kesim
export const DONGU = 16;                       // kusursuz döngü süresi (4 kesim)
const E = 4.4, HIZ = 1, BOY = HIZ * CEVRIM;    // boru ekseni, hat hızı, kesim boyu
const BR = 0.17;                               // boru yarıçapı
const X0 = 16;                                 // testere başlangıcı
const HATVE = 0.72, DEVIR = 0.75;              // vida hatvesi, devir/s
const YUVA = 0.9, YUVA_N = 5;                  // istif zinciri yuva aralığı

const kis = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const yum = (u, a, b) => { const k = kis((u - a) / (b - a)); return k * k * k * (k * (6 * k - 15) + 10); };
const mod = (a, n) => ((a % n) + n) % n;
const TAU = Math.PI * 2;

export function hatKur(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c4c8cb');
  scene.fog = new THREE.Fog('#c4c8cb', 40, 95);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.62;

  const gunes = new THREE.DirectionalLight('#fff6ea', 2.5);
  gunes.position.set(-6, 26, 20); gunes.target.position.set(4, 0, 0);
  gunes.castShadow = true; gunes.shadow.mapSize.set(4096, 2048);
  Object.assign(gunes.shadow.camera, { left: -25, right: 25, top: 14, bottom: -12, near: 1, far: 70 });
  gunes.shadow.bias = -0.0004; gunes.shadow.normalBias = 0.03; gunes.shadow.radius = 4;
  const arka = new THREE.DirectionalLight('#b9d2ff', 1.1); arka.position.set(16, 12, -14);
  scene.add(gunes, gunes.target, arka);

  const M = (color, metalness = 0, roughness = 0.55, ek = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...ek });
  const mal = {
    alu: M('#c3c7cc', 0.85, 0.36), celik: M('#9aa0a6', 0.95, 0.24), paslanmaz: M('#b4b9be', 0.85, 0.33), namlu: M('#8d949b', 0.9, 0.3),
    siyah: M('#1b1c1f', 0.2, 0.5), koyu: M('#34373c', 0.3, 0.5), motor: M('#26292e', 0.35, 0.42), krem: M('#ece8dd', 0, 0.55),
    kirmizi: M('#7d1419', 0.05, 0.5), beyaz: M('#f1f1ee', 0.05, 0.4), hortum: M('#1d7fe0', 0, 0.35), turuncu: M('#ef7a1a', 0, 0.45),
    rezistans: M('#c9a46a', 0.75, 0.38), pirinc: M('#d9a441', 0.9, 0.28), gri: M('#8b9096', 0.1, 0.6), sari: M('#F2B705', 0, 0.5),
    granul: M('#f4f1e6', 0, 0.35), lastik: M('#2a2d31', 0, 0.85),
    cam: M('#dfeef5', 0, 0.06, { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
  };
  const isik = (c, g = 1.6) => M(c, 0, 0.4, { emissive: c, emissiveIntensity: g });

  // ---------- yardımcılar ----------
  const ekle = (p, geo, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !m.transparent; p.add(o); return o;
  };
  const kutu = (p, w, h, d, m, x, y, z, r = 0.03) =>
    ekle(p, r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const sil = (p, r, h, m, x, y, z, eks = 'y', r2 = r, seg = 36) => {   // r2: +eksen ucundaki yarıçap
    const o = ekle(p, new THREE.CylinderGeometry(r2, r, h, seg), m, x, y, z);
    if (eks === 'x') o.rotation.z = -Math.PI / 2; if (eks === 'z') o.rotation.x = Math.PI / 2; return o;
  };
  const grup = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const boru = (p, n, r, m, seg = 28) => ekle(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(n.map(v => new THREE.Vector3(...v))), seg, r, 8), m);
  // x ekseni boyunca uzanan boru dilimi; açı +y'den +z'ye doğru ölçülür
  const dilim = (p, r1, r2, L, a0, a1, m, x, y = 0, z = 0) => {
    const s = new THREE.Shape(), n = Math.max(6, Math.ceil((a1 - a0) / 0.12));
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; s[i ? 'lineTo' : 'moveTo'](-Math.sin(a) * r2, Math.cos(a) * r2); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; s.lineTo(-Math.sin(a) * r1, Math.cos(a) * r1); }
    const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }); g.rotateY(Math.PI / 2);
    return ekle(p, g, m, x, y, z);
  };
  const cokluM = (p, geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; p.add(o); return o; };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  const yerlestir = (im, i, x, y, z, s = 1, q = null) => {
    if (typeof s === 'number') _s.setScalar(s); else _s.set(...s);
    im.setMatrixAt(i, _m.compose(_v.set(x, y, z), q || _q.identity(), _s));
  };
  const saplar = (p, R, n, eks, x, y, z, r = 0.05, h = 0.07, m = mal.koyu) => {  // cıvata çemberi (x ekseni)
    const im = cokluM(p, new THREE.CylinderGeometry(r, r, h, 6), m, n); const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
    for (let i = 0; i < n; i++) { const a = TAU * (i + 0.5) / n; yerlestir(im, i, x, y + Math.cos(a) * R, z + Math.sin(a) * R, 1, q); }
    return im;
  };
  let tohum = 7; const rnd = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };

  // ---------- zemin ve atölye ----------
  const zemin = ekle(scene, new THREE.CircleGeometry(110, 64), M('#a4a8ac', 0.05, 0.5), 3, 0, 0);
  zemin.rotation.x = -Math.PI / 2; zemin.castShadow = false;
  for (const [w, d, x, z] of [[49, 0.16, 4, 7.8], [49, 0.16, 4, -10.6], [0.16, 18.4, -20.5, -1.4], [0.16, 18.4, 28.5, -1.4]]) {
    const c = ekle(scene, new THREE.PlaneGeometry(w, d), mal.sari, x, 0.015, z); c.rotation.x = -Math.PI / 2; c.castShadow = false;
  }
  const dz = (w, h, d, m, x, y, z) => { const o = ekle(scene, new THREE.BoxGeometry(w, h, d), m, x, y, z); o.castShadow = false; return o; };
  const duvar = M('#7f868c', 0, 0.9), pencere = new THREE.MeshBasicMaterial({ color: '#f2f6f8' });
  dz(320, 26, 0.4, duvar, -60, 13, -19); dz(320, 0.5, 0.7, mal.gri, -60, 9.4, -18.6);
  for (let i = -18; i <= 10; i++) { dz(0.7, 26, 0.9, mal.gri, i * 7, 13, -18.6); for (const k of [-1.45, 1.45]) dz(2.7, 4.6, 0.1, pencere, i * 7 + 3.5 + k, 13.4, -18.7); }

  const hat = grup(scene);

  // ---------- vida ----------
  function vidaGeo(x0, L, r0, r1) {            // tek ağızlı helis kanat
    const tur = L / HATVE, n = Math.ceil(tur * 30), k = 0.04, P = [], I = [];
    const serit = (f) => { const b = P.length / 3; for (let i = 0; i <= n; i++) { const a = TAU * tur * i / n, x = x0 + L * i / n; for (const [dx, r] of f) P.push(x + dx, Math.cos(a) * r, Math.sin(a) * r); if (i) { const j = b + i * 2; I.push(j - 2, j - 1, j, j, j - 1, j + 1); } } };
    serit([[-k, r1], [k, r1]]); serit([[-k, r0], [-k, r1]]); serit([[k, r1], [k, r0]]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  const vidalar = [], graniller = [];

  // ---------- ekstruder (yerel: çıkış x = 0, eksen y = H) ----------
  function ekstruder(p, H, kesit, granul = mal.granul) {
    const g = grup(p), L = 7.4, tabanUst = H - 1.45, h = tabanUst - 0.45;
    // şase
    kutu(g, 14.0, h, 2.1, mal.krem, -7.9, 0.45 + h / 2, 0, 0.06);
    kutu(g, 14.1, 0.16, 2.2, mal.koyu, -7.9, tabanUst, 0, 0.02);
    for (let i = 0; i < 5; i++) for (const s of [1, -1]) {
      kutu(g, 2.5, h - 0.35, 0.05, mal.beyaz, -13.5 + i * 2.8, 0.45 + h / 2, s * 1.055, 0.02);
      kutu(g, 0.08, 0.34, 0.06, mal.siyah, -12.5 + i * 2.8, 0.45 + h / 2, s * 1.09, 0.01);
    }
    for (const x of [-14.4, -10, -5.6, -1.4]) for (const z of [-0.8, 0.8]) { sil(g, 0.1, 0.4, mal.celik, x, 0.3, z); sil(g, 0.3, 0.12, mal.siyah, x, 0.06, z); }
    // motor
    sil(g, 0.86, 2.7, mal.motor, -13.1, H, 0, 'x');
    const kanat = cokluM(g, new THREE.BoxGeometry(2.35, 0.16, 0.035), mal.motor, 40);
    for (let i = 0; i < 40; i++) { const a = TAU * i / 40; yerlestir(kanat, i, -13.05, H + Math.cos(a) * 0.92, Math.sin(a) * 0.92, 1, _q.setFromEuler(_e.set(a, 0, 0))); }
    sil(g, 0.98, 0.3, mal.motor, -14.5, H, 0, 'x'); sil(g, 0.72, 0.04, mal.koyu, -14.67, H, 0, 'x'); sil(g, 1.0, 0.2, mal.motor, -11.78, H, 0, 'x');
    kutu(g, 0.95, 0.5, 0.8, mal.motor, -12.9, H + 1.12, 0, 0.05); kutu(g, 2.0, 0.3, 1.7, mal.motor, -13.0, H - 1.0, 0); kutu(g, 2.6, 0.35, 1.9, mal.koyu, -13.0, H - 1.28, 0);
    boru(g, [[-12.9, H + 1.2, 0.4], [-12.9, H + 1.15, 0.8], [-12.6, H + 0.2, 1.2], [-12.5, tabanUst + 0.05, 0.95]], 0.075, mal.turuncu);
    // kaplin muhafazası + redüktör
    sil(g, 0.8, 1.0, mal.kirmizi, -11.2, H, 0, 'x'); kutu(g, 1.0, 1.3, 1.5, mal.kirmizi, -11.2, H - 0.75, 0, 0.05);
    kutu(g, 2.1, 2.7, 1.9, mal.krem, -9.65, H - 0.12, 0, 0.12); kutu(g, 2.2, 0.16, 2.0, mal.krem, -9.65, H + 0.05, 0, 0.04);
    for (let i = 0; i < 5; i++) for (const s of [1, -1]) kutu(g, 0.07, 0.95, 0.08, mal.krem, -10.4 + i * 0.37, H - 0.6, s * 0.97, 0.02);
    sil(g, 0.14, 0.08, mal.sari, -9.65, H + 0.6, 0.97, 'z'); sil(g, 0.55, 0.3, mal.krem, -8.5, H, 0, 'x');
    // besleme boğazı ve bunker
    kutu(g, 1.05, 1.35, 1.35, mal.paslanmaz, -7.85, H - 0.05, 0, 0.05);
    for (const y of [-0.3, 0.15]) boru(g, [[-7.7, H + y, 0.68], [-7.7, H + y, 0.95], [-7.9, H + y - 0.4, 1.12], [-8.0, tabanUst + 0.05, 0.95]], 0.05, mal.hortum);
    kutu(g, 0.8, 0.16, 0.8, mal.celik, -7.85, H + 0.72, 0, 0.02);
    sil(g, 0.27, 0.35, mal.paslanmaz, -7.85, H + 0.95, 0); sil(g, 0.27, 0.95, mal.paslanmaz, -7.85, H + 1.58, 0, 'y', 0.88);
    sil(g, 0.88, 1.15, mal.cam, -7.85, H + 2.62, 0).geometry = new THREE.CylinderGeometry(0.88, 0.88, 1.15, 48, 1, true);
    sil(g, 0.92, 0.08, mal.paslanmaz, -7.85, H + 2.05, 0); sil(g, 0.95, 0.12, mal.paslanmaz, -7.85, H + 3.22, 0);
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.6; sil(g, 0.035, 1.2, mal.celik, -7.85 + Math.cos(a) * 0.9, H + 2.62, Math.sin(a) * 0.9); }
    sil(g, 0.8, 0.72, granul, -7.85, H + 2.4, 0);
    const gr = cokluM(g, new THREE.IcosahedronGeometry(0.062, 1), granul, 420); gr.castShadow = false;
    for (let i = 0; i < 420; i++) { const a = rnd() * TAU, ust = i > 270, r = ust ? 0.8 * Math.sqrt(rnd()) : 0.81; yerlestir(gr, i, -7.85 + Math.cos(a) * r, H + (ust ? 2.77 + (0.8 - r) * 0.1 : 2.08 + rnd() * 0.68), Math.sin(a) * r, 0.8 + rnd() * 0.4); }
    // vakumlu yükleyici
    sil(g, 0.45, 0.3, mal.paslanmaz, -7.85, H + 3.4, 0, 'y', 0.6); sil(g, 0.6, 0.95, mal.paslanmaz, -7.85, H + 4.0, 0); sil(g, 0.6, 0.18, mal.kirmizi, -7.85, H + 4.55, 0); sil(g, 0.4, 0.35, mal.krem, -7.85, H + 4.8, 0);
    // namlu, rezistanslar, vida
    const a0 = kesit ? 1.95 : 0, a1 = kesit ? TAU + 0.22 : TAU;    // öndeki çeyrek açık (kesit)
    dilim(g, 0.37, 0.58, L, a0, a1, mal.namlu, -L, H);
    const zon = [];
    for (let i = 0; i < 5; i++) {
      const x = -L + 0.35 + i * 1.36; dilim(g, 0.585, 0.7, 1.14, a0, a1, mal.rezistans, x, H);
      for (const k of [0.1, 0.94]) dilim(g, 0.7, 0.73, 0.1, a0, a1, mal.celik, x + k, H);
      sil(g, 0.045, 0.4, mal.celik, x + 0.57, H + 0.75, -0.15);
      const led = sil(g, 0.05, 0.06, isik('#ffb020', 1.4), x + 0.57, tabanUst - 0.18, 1.1, 'z'); led.castShadow = false; zon.push(led);
      kutu(g, 0.7, 0.42, 0.5, mal.siyah, x + 0.57, H - 1.05, 0.1, 0.03);             // soğutma fanı
      const kb = i % 2 ? mal.siyah : mal.gri;
      boru(g, [[x + 0.4, H - 0.62, 0.35], [x + 0.35, H - 0.85, 0.75], [x + 0.2, H - 1.2, 0.95], [x + 0.25, tabanUst - 0.02, 0.8]], 0.035, kb, 16);
      boru(g, [[x + 0.75, H - 0.62, 0.35], [x + 0.85, H - 0.9, 0.7], [x + 0.9, H - 1.25, 0.9], [x + 0.8, tabanUst - 0.02, 0.8]], 0.035, mal.beyaz, 16);
    }
    if (kesit) {
      const v = grup(g, 0, H, 0); vidalar.push(v);
      sil(v, 0.17, L + 0.6, mal.celik, -L / 2 - 0.3, 0, 0, 'x', 0.24); ekle(v, vidaGeo(-L - 0.6, L + 0.55, 0.15, 0.352), M('#c8cdd2', 0.9, 0.22, { side: THREE.DoubleSide }));
      // eriyik: katı → erime → ölçme bölgesi renk geçişi
      const n = 60, eg = new THREE.CylinderGeometry(1, 1, 1, 40, n, true), ps = eg.attributes.position, rk = new Float32Array(ps.count * 3), c1 = new THREE.Color('#efe6cf'), c2 = new THREE.Color('#e8892b'), c3 = new THREE.Color('#d2540f'), c = new THREE.Color();
      for (let i = 0; i < ps.count; i++) { const s = 0.5 - ps.getY(i), r = 0.16 + 0.155 * yum(s, 0, 0.45), x = -5.3 + 5.25 * s; ps.setXYZ(i, x, ps.getX(i) * r, ps.getZ(i) * r); c.copy(c1).lerp(c2, yum(s, 0.05, 0.5)).lerp(c3, yum(s, 0.5, 1)); c.toArray(rk, i * 3); }
      eg.setAttribute('color', new THREE.BufferAttribute(rk, 3)); eg.computeVertexNormals();
      const er = ekle(g, eg, M('#ffffff', 0, 0.3, { vertexColors: true, emissive: '#c23c00', emissiveIntensity: 0.28, side: THREE.DoubleSide }), 0, H, 0); er.castShadow = false;
      const N = 9, K = 46, im = cokluM(g, new THREE.IcosahedronGeometry(0.052, 1), mal.granul, N * K); im.castShadow = false;
      const nk = Array.from({ length: K }, () => [rnd() * TAU, 0.14 + 0.72 * rnd(), 0.25 + 0.07 * rnd(), 0.8 + 0.5 * rnd()]);
      graniller.push({ im, nk, N, K, H, L });
    }
    // bordo namlu muhafazası: arka yarı sabit, ön kapak menteşeli
    const hx0 = -L + 0.2, hL = 6.75, R = 1.02;
    const kesM = mal.kirmizi, prof = (yon) => {
      const s = new THREE.Shape(), w = 1.0, t = 0.05, y0 = -0.72, y1 = 0.95, k = 0.35;
      const d = [[0, y1], [w - k, y1], [w, y1 - k], [w, y0], [w - t, y0], [w - t, y1 - k - 0.02], [w - k - 0.02, y1 - t], [0, y1 - t]];
      d.forEach(([z, y], i) => s[i ? 'lineTo' : 'moveTo'](-z * yon, y)); const e = new THREE.ExtrudeGeometry(s, { depth: hL, bevelEnabled: false }); e.rotateY(Math.PI / 2); return e;
    };
    ekle(g, prof(-1), kesM, hx0, H, 0);
    const kapak = grup(g, hx0, H + 0.95, 0), kg = prof(1); kg.translate(0, -0.95, 0); ekle(kapak, kg, kesM);
    for (const x of [1.2, 3.4, 5.6]) kutu(kapak, 0.5, 0.06, 0.12, mal.siyah, x, -0.9, 1.04, 0.02);
    for (const x of [0.6, 3.4, 6.2]) sil(g, 0.06, 0.4, mal.celik, hx0 + x, H + 0.97, 0, 'x');
    if (!kesit) for (const x of [hx0 + 0.02, hx0 + hL - 0.02]) kutu(g, 0.04, 1.6, 1.9, kesM, x, H + 0.05, 0, 0);
    // çıkış flanşı
    sil(g, 0.8, 0.22, mal.celik, -0.13, H, 0, 'x'); saplar(g, 0.68, 12, 'x', 0.02, H, 0);
    return { g, kapak, zon };
  }

  const ana = ekstruder(hat, E, true); ana.g.position.x = -1.35;
  const KS = 0.62, bordoG = M('#8f1a20', 0, 0.35), ko = ekstruder(hat, E / KS, false, bordoG); ko.g.scale.setScalar(KS); ko.g.rotation.y = -Math.PI / 2; ko.g.position.set(-0.75, 0, -0.6);

  // malzeme kapları ve emiş hortumları
  const kap = (x, z, m) => {
    const g = grup(hat, x, 0, z); kutu(g, 2.4, 0.22, 2.4, mal.koyu, 0, 0.11, 0); 
    for (const [w, d, a, b] of [[2.3, 0.08, 0, -1.1], [2.3, 0.08, 0, 1.1], [0.08, 2.2, -1.1, 0], [0.08, 2.2, 1.1, 0]]) kutu(g, w, 2.1, d, mal.gri, a, 1.25, b, 0.02);
    kutu(g, 2.14, 1.6, 2.14, m, 0, 1.0, 0, 0); const im = cokluM(g, new THREE.IcosahedronGeometry(0.075, 1), m, 500); im.castShadow = false;
    for (let i = 0; i < 500; i++) yerlestir(im, i, (rnd() - 0.5) * 2.1, 1.8 + rnd() * 0.05, (rnd() - 0.5) * 2.1); sil(g, 0.09, 1.6, mal.celik, 0.2, 2.3, 0.1); return g;
  };
  kap(-9.4, -4.6, mal.granul); kap(-5.0, -6.2, bordoG);
  boru(hat, [[-9.2, 3.0, -4.5], [-9.2, 5.5, -4.4], [-9.5, 8.4, -2.8], [-9.4, 8.6, -1.2], [-9.2, 8.4, -0.55]], 0.11, mal.beyaz, 50);
  boru(hat, [[-4.8, 3.0, -6.1], [-4.6, 5.6, -6.0], [-3.2, 7.3, -5.6], [-1.6, 7.1, -5.5], [-1.1, 6.95, -5.47]], 0.085, mal.beyaz, 50);

  // ---------- ko-ekstrüzyon kafası ----------
  const kafa = grup(hat, 0, E, 0);
  sil(kafa, 0.62, 0.35, mal.paslanmaz, -1.17, 0, 0, 'x', 0.72); sil(kafa, 0.72, 0.75, mal.rezistans, -0.72, 0, 0, 'x');
  for (const x of [-1.0, -0.42]) sil(kafa, 0.78, 0.09, mal.celik, x, 0, 0, 'x'); saplar(kafa, 0.66, 10, 'x', -0.35, 0, 0, 0.055, 0.09);
  sil(kafa, 0.55, 0.3, mal.paslanmaz, -0.25, 0, 0, 'x', 0.42); sil(kafa, 0.3, 0.12, mal.pirinc, -0.05, 0, 0, 'x', 0.24);
  sil(kafa, 0.3, 0.5, mal.celik, -0.75, 0, -0.75, 'z');
  kutu(kafa, 0.6, 3.1, 0.6, mal.koyu, -0.75, -2.3, 0); kutu(kafa, 1.0, 0.14, 1.3, mal.siyah, -0.75, -E + 0.07, 0);
  sil(kafa, 0.07, 0.75, mal.celik, -0.72, 0.95, 0.15); kutu(kafa, 0.22, 0.3, 0.22, mal.siyah, -0.72, 1.4, 0.15);
  [[mal.siyah, 0.2], [mal.beyaz, 0.05], [mal.gri, -0.1], [mal.siyah, -0.25], [mal.turuncu, 0.32]].forEach(([m, d], i) =>
    boru(kafa, [[-0.75 + d, -0.66, 0.3], [-0.65 + d, -1.1 - i * 0.08, 0.75], [-1.1 + d, -1.9 - i * 0.12, 1.15], [-2.0 + d, -1.7 - i * 0.1, 1.2], [-2.5 + d, -1.62, 0.9]], 0.035, m, 24));
  boru(kafa, [[-0.72, 1.5, 0.15], [-0.6, 1.9, 0], [-1.2, 2.0, -0.6], [-2.2, 1.4, -1.0], [-2.4, 0, -1.15], [-2.4, -1.5, -0.95]], 0.035, mal.siyah, 30);

  // ---------- boru ----------
  const doku = yazi => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#f3f2ee'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#8E1B20'; for (const y of [26, 154]) g.fillRect(0, y, 1024, 18);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.y = -1; t.offset.y = 0.66; t.anisotropy = 8;
    t.userData.ciz = () => { if (!yazi) return; g.fillStyle = '#f3f2ee'; g.fillRect(0, 60, 1024, 80); g.fillStyle = '#1E1F22'; g.font = '700 50px Saira, sans-serif'; for (const x of [40, 552]) { g.fillText('AOM', x, 118); g.font = '600 34px "IBM Plex Sans", sans-serif'; g.fillText('aomtechnology.tr', x + 120, 113); g.font = '700 50px Saira, sans-serif'; } t.needsUpdate = true; };
    t.userData.ciz(); return t;
  };
  const dDuz = doku(false), dYazi = doku(true);
  const mDuz = M('#ffffff', 0, 0.32, { map: dDuz }), mYazi = M('#ffffff', 0, 0.32, { map: dYazi }), ic = M('#c9c7c0', 0, 0.6, { side: THREE.BackSide }), kesik = M('#ffffff', 0, 0.5);
  // malzeme koordinatı ξ = x − HIZ·t; doku u = ξ / BOY olduğundan desen boruyla birlikte akar
  const boruGeo = (L, r = BR) => {
    const g = new THREE.CylinderGeometry(r, r, L, 32, 1, true); g.rotateZ(-Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv;
    const o = uv.clone(); for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + L / 2) / BOY, o.getX(i)); g.translate(L / 2, 0, 0); return g;
  };
  const boruParca = (p, L, m, r) => { const g = grup(p); ekle(g, boruGeo(L, r), m); ekle(g, boruGeo(L, BR * 0.8), ic); for (const x of [0, L]) { const h = ekle(g, new THREE.RingGeometry(BR * 0.8, r || BR, 32), kesik, x, 0, 0); h.rotation.y = x ? Math.PI / 2 : -Math.PI / 2; } return g; };
  const XB = 9.2;                              // markalama noktası
  const sicak = ekle(hat, boruGeo(XB), mDuz, 0, E, 0), markali = ekle(hat, boruGeo(X0 - XB - 0.02), mYazi, XB, E, 0);
  // kafadan çıkan sıcak bölge
  { const n = 30, g = new THREE.CylinderGeometry(BR * 1.12, BR * 1.12, 1.25, 32, n, true); g.rotateZ(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = (p.getX(i) + 0.625) / 1.25, r = 1.18 - 0.2 * yum(s, 0, 1); p.setY(i, p.getY(i) * r / 1.12); p.setZ(i, p.getZ(i) * r / 1.12); }
    const o = ekle(hat, g, new THREE.MeshStandardMaterial({ color: '#ffb878', roughness: 0.2, emissive: '#ff6a10', emissiveIntensity: 0.35, transparent: true, opacity: 0.55, depthWrite: false }), 0.63, E, 0); o.castShadow = false; }
  const uc = boruParca(hat, BOY, mYazi, BR * 1.004), kesilen = boruParca(hat, BOY, mYazi);
  const istifP = Array.from({ length: YUVA_N }, () => boruParca(hat, BOY, mYazi));

  // ---------- vakum kalibrasyon + soğutma havuzu ----------
  const B0 = 1.3, B1 = 8.2, bg = grup(hat), BL = B1 - B0, BX = (B0 + B1) / 2;
  kutu(bg, BL, 0.08, 1.9, mal.paslanmaz, BX, 3.45, 0, 0); kutu(bg, BL, 1.5, 0.07, mal.paslanmaz, BX, 4.2, -0.92, 0);
  kutu(bg, BL, 0.34, 0.07, mal.paslanmaz, BX, 3.6, 0.92, 0); ekle(bg, new THREE.BoxGeometry(BL, 1.1, 0.04), mal.cam, BX, 4.3, 0.92);
  for (const z of [-0.92, 0.92]) kutu(bg, BL + 0.1, 0.1, 0.18, mal.paslanmaz, BX, 4.95, z, 0.02);
  for (const x of [B0, 3.4, 5.8, B1]) kutu(bg, 0.1, 1.5, 0.12, mal.paslanmaz, x, 4.2, 0.92, 0.01);
  for (const x of [B0, B1]) dilimDelik(bg, x);
  function dilimDelik(p, x) { const s = new THREE.Shape(); s.moveTo(-0.92, -0.95); s.lineTo(0.92, -0.95); s.lineTo(0.92, 0.55); s.lineTo(-0.92, 0.55); s.closePath(); const d = new THREE.Path(); d.absarc(0, 0, 0.24, 0, TAU, true); s.holes.push(d); const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false, curveSegments: 24 }); g.rotateY(Math.PI / 2); ekle(p, g, mal.paslanmaz, x - 0.035, E, 0); const h = ekle(p, new THREE.TorusGeometry(0.25, 0.06, 10, 28), mal.siyah, x, E, 0); h.rotation.y = Math.PI / 2; }
  sil(bg, 0.32, 0.9, mal.pirinc, B0 + 0.55, E, 0, 'x'); for (let i = 0; i < 5; i++) sil(bg, 0.35, 0.05, mal.pirinc, B0 + 0.2 + i * 0.17, E, 0, 'x'); // kalibre
  for (const x of [3.4, 4.8, 6.2, 7.5]) { sil(bg, 0.13, 0.9, mal.beyaz, x, E - BR - 0.14, 0, 'z'); for (const z of [-0.5, 0.5]) kutu(bg, 0.12, 0.8, 0.06, mal.celik, x, E - 0.55, z, 0.01); }
  // su yüzeyi
  const suG = new THREE.PlaneGeometry(BL - 0.1, 1.76, 110, 26); suG.rotateX(-Math.PI / 2); suG.translate(BX, 0, 0);
  const suM = M('#4f9fc4', 0.1, 0.06, { transparent: true, opacity: 0.5, depthWrite: false }), su = ekle(bg, suG, suM, 0, 4.66, 0); su.renderOrder = 2; su.receiveShadow = true;
  ekle(bg, new THREE.PlaneGeometry(BL - 0.1, 0.9), M('#4f9fc4', 0, 0.2, { transparent: true, opacity: 0.2, depthWrite: false }), BX, 4.2, 0.88);
  // püskürtme hattı
  sil(bg, 0.06, BL - 0.6, mal.hortum, BX, 5.75, -0.6, 'x'); const mem = [];
  for (let i = 0; i < 6; i++) { const x = 2.7 + i * 0.95; boru(bg, [[x, 5.75, -0.6], [x, 5.85, -0.35], [x, 5.75, -0.05], [x, 5.6, 0]], 0.035, mal.celik, 10); sil(bg, 0.09, 0.14, mal.pirinc, x, 5.53, 0, 'y', 0.05); mem.push(x); }
  for (const x of [1.9, 4.75, 7.7]) kutu(bg, 0.1, 1.0, 0.1, mal.celik, x, 5.4, -0.75, 0.01);
  const damlaM = new THREE.MeshBasicMaterial({ color: '#e9f6fd', transparent: true, opacity: 0.6, depthWrite: false }), damla = cokluM(bg, new THREE.BoxGeometry(0.014, 0.13, 0.014), damlaM, 6 * 22); damla.castShadow = damla.receiveShadow = false; damla.renderOrder = 3;
  const dN = Array.from({ length: 6 * 22 }, () => [rnd() * TAU, Math.sqrt(rnd()), rnd()]);
  // kırmızı şase, pompa, vakum
  for (const z of [-0.8, 0.8]) { kutu(bg, BL, 0.24, 0.2, mal.kirmizi, BX, 3.28, z, 0.02); kutu(bg, BL, 0.18, 0.16, mal.kirmizi, BX, 0.8, z, 0.02); }
  for (const x of [B0 + 0.3, BX, B1 - 0.3]) for (const z of [-0.8, 0.8]) { kutu(bg, 0.22, 2.9, 0.22, mal.kirmizi, x, 1.75, z, 0.02); sil(bg, 0.2, 0.12, mal.siyah, x, 0.1, z); sil(bg, 0.07, 0.3, mal.celik, x, 0.25, z); }
  kutu(bg, 3.0, 0.08, 1.5, mal.koyu, 3.3, 0.92, 0, 0.01); sil(bg, 0.36, 0.9, mal.hortum, 2.9, 1.4, 0, 'x'); sil(bg, 0.42, 0.24, mal.koyu, 3.5, 1.4, 0, 'x'); sil(bg, 0.3, 0.8, mal.krem, 4.3, 1.4, 0);
  boru(bg, [[3.6, 1.7, 0], [3.7, 2.3, 0.2], [2.6, 2.7, 0.2], [2.2, 3.4, 0]], 0.09, mal.hortum); boru(bg, [[4.3, 1.8, 0], [4.5, 2.6, 0], [5.4, 2.9, 0], [6.4, 3.4, 0]], 0.09, mal.beyaz);
  const gosterge = (p, x, y, z) => { sil(p, 0.19, 0.08, mal.siyah, x, y, z, 'z'); sil(p, 0.165, 0.02, mal.beyaz, x, y, z + 0.045, 'z'); const i = grup(p, x, y, z + 0.06); kutu(i, 0.018, 0.13, 0.01, mal.kirmizi, 0, 0.055, 0, 0); return i; };
  const ibre = [gosterge(bg, 1.95, 3.62, 1.0), gosterge(bg, 2.5, 3.62, 1.0)];

  // ---------- markalama + lazer çap ölçümü ----------
  const ayak = (p, x, z, y) => { kutu(p, 0.24, y, 0.24, mal.alu, x, y / 2, z, 0.01); kutu(p, 0.9, 0.12, 0.9, mal.siyah, x, 0.06, z); };
  ayak(hat, XB, -0.75, 5.5); kutu(hat, 0.24, 0.24, 1.0, mal.alu, XB, 5.4, -0.4, 0.01); kutu(hat, 0.5, 0.8, 0.45, mal.koyu, XB, 5.15, 0.12); kutu(hat, 0.2, 0.2, 0.2, mal.celik, XB, 4.72, 0.12, 0.01);
  const markaLed = kutu(hat, 0.1, 0.1, 0.03, isik('#35e06f', 1.6), XB, 5.35, 0.36, 0); boru(hat, [[XB, 5.55, 0.1], [XB, 6.0, -0.1], [XB, 5.9, -0.7], [XB, 4.5, -0.92], [XB, 1.0, -0.92]], 0.05, mal.siyah);
  const OL = 10.25; ayak(hat, OL, 0, 3.5);
  { const s = new THREE.Shape(); s.absarc(0, 0, 0.85, 0, TAU); const d = new THREE.Path(); d.absarc(0, 0, 0.42, 0, TAU, true); s.holes.push(d); const g = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 40 }); g.rotateY(Math.PI / 2); ekle(hat, g, mal.krem, OL - 0.2, E, 0); }
  const olcuM = new THREE.MeshBasicMaterial({ color: '#ff2a2a', transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false });
  for (const a of [Math.PI / 4, -Math.PI / 4]) { const o = ekle(hat, new THREE.BoxGeometry(0.03, 0.86, 0.36), olcuM, OL, E, 0); o.rotation.x = a; o.castShadow = false; }
  const olcuC = document.createElement('canvas'); olcuC.width = 256; olcuC.height = 96; const olcuT = new THREE.CanvasTexture(olcuC); olcuT.colorSpace = THREE.SRGBColorSpace;
  kutu(hat, 0.9, 0.42, 0.14, mal.siyah, OL, 5.5, 0.1); const oe = ekle(hat, new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshBasicMaterial({ map: olcuT, toneMapped: false }), OL, 5.5, 0.175); oe.castShadow = false;

  // ---------- paletli çekici ----------
  const CK = grup(hat, 12.8, 0, 0), PN = 29, PH = 0.25, DUZ = 2.4, PR = (PN * PH - 2 * DUZ) / TAU, PK = 0.13;
  kutu(CK, 3.5, 2.3, 1.7, mal.krem, 0, 1.6, 0, 0.05); for (const x of [-1.72, 1.72]) kutu(CK, 0.2, 2.4, 1.8, mal.kirmizi, x, 1.6, 0, 0.04);
  for (const x of [-1.4, 1.4]) for (const z of [-0.6, 0.6]) { sil(CK, 0.1, 0.4, mal.celik, x, 0.3, z); sil(CK, 0.26, 0.1, mal.siyah, x, 0.05, z); }
  kutu(CK, 3.5, 4.2, 0.22, mal.krem, 0, 4.85, -0.78, 0.04); for (const x of [-1.72, 1.72]) kutu(CK, 0.2, 4.3, 0.34, mal.kirmizi, x, 4.85, -0.76, 0.04);
  const paletler = [], kasnaklar = [];
  for (const s of [1, -1]) {
    const y = s * (BR + PK + PR), g = grup(CK, 0, E + y, 0); kutu(g, DUZ, PR * 1.35, 0.42, mal.koyu, 0, 0, 0, 0.02);
    for (const x of [-DUZ / 2, DUZ / 2]) { const k = grup(g, x, 0, 0); sil(k, PR - 0.03, 0.44, mal.celik, 0, 0, 0, 'z'); sil(k, 0.12, 0.5, mal.siyah, 0, 0, 0, 'z'); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; sil(k, 0.045, 0.46, mal.siyah, Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0, 'z'); } kasnaklar.push([k, s]); }
    const im = cokluM(g, new RoundedBoxGeometry(PH * 0.86, PK, 0.5, 2, 0.03), mal.lastik, PN); im.userData.s = s; paletler.push(im);
    kutu(g, DUZ * 0.7, 0.16, 0.5, mal.celik, 0, 0, -0.42, 0.02);
  }
  for (const x of [-0.75, 0.75]) { sil(CK, 0.17, 0.9, mal.alu, x, 6.75, -0.44); sil(CK, 0.06, 1.3, mal.celik, x, 5.75, -0.44); kutu(CK, 0.42, 0.12, 0.42, mal.siyah, x, 7.2, -0.44); boru(CK, [[x, 7.02, -0.27], [x + 0.1, 7.08, 0], [x + 0.32, 6.85, -0.2], [x + 0.34, 6.6, -0.68]], 0.035, mal.hortum, 14); }
  kutu(CK, 2.6, 0.14, 1.0, mal.krem, 0, 7.05, -0.3, 0.03); kutu(CK, 0.6, 0.75, 0.6, mal.motor, -1.2, E - 0.55, -1.2); kutu(CK, 0.6, 0.75, 0.6, mal.motor, -1.2, E + 0.55, -1.2);
  // encoder tekeri
  const enk = grup(hat, 14.95, E + BR + 0.3, 0); sil(enk, 0.3, 0.12, mal.koyu, 0, 0, 0, 'z'); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; sil(enk, 0.06, 0.13, mal.sari, Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0, 'z'); }
  kutu(hat, 0.12, 0.7, 0.08, mal.celik, 14.95, E + 0.8, -0.14, 0.01); sil(hat, 0.17, 0.3, mal.siyah, 14.95, E + BR + 0.3, -0.3, 'z'); kutu(hat, 0.5, 0.12, 0.5, mal.celik, 14.75, E + 1.12, -0.3, 0.01);

  // ---------- uçan testere ----------
  const TS = grup(hat), T0 = 15.35, T1 = 19.5, TX = (T0 + T1) / 2, TL = T1 - T0;
  kutu(TS, TL, 1.9, 1.7, mal.krem, TX, 1.45, 0, 0.05); for (const x of [T0, T1]) kutu(TS, 0.2, 2.0, 1.8, mal.kirmizi, x, 1.45, 0, 0.04);
  for (const x of [T0 + 0.3, T1 - 0.3]) for (const z of [-0.6, 0.6]) { sil(TS, 0.1, 0.4, mal.celik, x, 0.3, z); sil(TS, 0.26, 0.1, mal.siyah, x, 0.05, z); }
  kutu(TS, TL, 0.16, 1.8, mal.koyu, TX, 2.48, 0, 0.02); for (const z of [-0.6, 0.35]) kutu(TS, TL - 0.3, 0.14, 0.16, mal.celik, TX, 2.63, z, 0.01);
  kutu(TS, TL - 0.4, 0.1, 0.1, mal.siyah, TX, 2.6, -0.12, 0); kutu(TS, 0.55, 0.5, 0.5, mal.motor, T0 + 0.05, 2.75, -1.1);
  const ar = grup(TS);                          // servo taşıyıcı (orijin = bıçak düzlemi)
  kutu(ar, 1.7, 0.16, 1.5, mal.alu, 0, 2.82, -0.1, 0.02); for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.35]) kutu(ar, 0.4, 0.14, 0.32, mal.koyu, x, 2.7, z, 0.02);
  kutu(ar, 0.95, 4.4, 0.16, mal.alu, 0, 5.05, -0.86, 0.03); for (const x of [-0.3, 0.3]) kutu(ar, 0.1, 3.0, 0.1, mal.celik, x, 5.7, -0.74, 0.01);
  sil(ar, 0.18, 1.1, mal.motor, 0, 7.75, -0.86); kutu(ar, 0.4, 0.5, 0.4, mal.siyah, 0, 8.3, -0.86);
  const ceneler = [-0.52, 0.52].map(x => { kutu(ar, 0.3, E - BR - 2.88 - 0.12, 0.46, mal.koyu, x, (2.88 + E - BR - 0.12) / 2, 0, 0.02); kutu(ar, 0.32, 0.12, 0.42, mal.turuncu, x, E - BR - 0.06, 0, 0.01); const j = grup(ar, x, 0, 0); kutu(j, 0.32, 0.12, 0.42, mal.turuncu, 0, 0.06, 0, 0.01); kutu(j, 0.3, 0.14, 0.9, mal.koyu, 0, 0.18, -0.2, 0.02); kutu(j, 0.14, 0.14, 0.3, mal.celik, 0, 0.18, -0.65, 0.01); return j; });
  const bas = grup(ar);                         // dalma ekseni
  kutu(bas, 0.8, 1.0, 0.16, mal.krem, 0, 0.5, -0.6, 0.03); kutu(bas, 0.26, 1.5, 0.3, mal.krem, 0.22, 0.45, -0.18, 0.03); sil(bas, 0.32, 0.85, mal.motor, 0.55, 1.05, -0.1, 'x'); kutu(bas, 0.3, 0.3, 0.3, mal.motor, 0.6, 1.4, -0.1);
  const bicak = grup(bas);
  { const s = new THREE.Shape(), n = 48; for (let i = 0; i < n; i++) { const a = i * TAU / n; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.85, Math.sin(a) * 0.85); s.lineTo(Math.cos(a + 0.09) * 0.79, Math.sin(a + 0.09) * 0.79); } for (let i = 0; i < 6; i++) { const a = i * TAU / 6, d = new THREE.Path(); d.absarc(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.07, 0, TAU, true); s.holes.push(d); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-0.015, 0, 0); ekle(bicak, g, M('#d5d9dd', 0.95, 0.18)); sil(bicak, 0.17, 0.12, mal.koyu, 0, 0, 0, 'x'); }
  dilim(bas, 0.9, 0.95, 0.3, -Math.PI * 0.55, Math.PI * 0.55, mal.kirmizi, -0.15); dilim(bas, 0, 0.95, 0.04, -Math.PI * 0.5, Math.PI * 0.42, mal.kirmizi, 0.12);
  // talaş
  const talas = cokluM(TS, new THREE.BoxGeometry(0.04, 0.012, 0.03), mal.beyaz, 70); talas.castShadow = false;
  const tN = Array.from({ length: 70 }, () => [rnd(), rnd() - 0.5, 0.6 + rnd(), rnd() * 2, rnd() * TAU]);
  // polikarbon koruma
  for (const x of [T0 - 0.05, T1 + 0.05]) for (const z of [-1.35, 1.3]) kutu(TS, 0.14, 6.2, 0.14, mal.kirmizi, x, 5.6, z, 0.02);
  for (const z of [-1.35, 1.3]) for (const y of [2.56, 8.64]) kutu(TS, TL + 0.2, 0.12, 0.12, mal.kirmizi, TX, y, z, 0.02);
  for (const x of [T0 - 0.05, T1 + 0.05]) kutu(TS, 0.12, 0.12, 2.6, mal.kirmizi, x, 8.64, 0, 0.02);
  const camOn = mal.cam.clone(); camOn.opacity = 0.09; for (const z of [-1.35, 1.3]) ekle(TS, new THREE.BoxGeometry(TL, 6, 0.03), camOn, TX, 5.6, z); kutu(TS, 0.1, 0.6, 0.12, mal.siyah, TX + 0.9, 5.4, 1.38, 0.02);

  // ---------- çıkış makaraları + istif zinciri ----------
  const R0 = 19.95, R1 = 25.2;
  for (const z of [-0.62, 0.62]) kutu(hat, R1 - R0, 0.2, 0.12, mal.alu, (R0 + R1) / 2, 3.85, z, 0.02);
  const makara = []; for (let x = R0 + 0.25; x < R1; x += 0.55) { const m = grup(hat, x, E - BR - 0.12, 0); sil(m, 0.12, 0.84, mal.celik, 0, 0, 0, 'z'); makara.push(m); for (const z of [-0.5, 0.5]) kutu(hat, 0.14, 0.34, 0.06, mal.koyu, x, 4.05, z, 0.01); }
  for (const x of [R0 + 0.3, R1 - 0.3]) for (const z of [-0.62, 0.62]) { kutu(hat, 0.2, 3.7, 0.16, mal.kirmizi, x, 1.95, z, 0.02); sil(hat, 0.2, 0.1, mal.siyah, x, 0.05, z); }
  kutu(hat, 0.08, 0.5, 0.7, mal.lastik, 24.72, E, 0, 0.02);
  const ZX = [21.5, 23.5], ZY = E - BR - 0.06, ZL = YUVA * 4.45, dis = [];
  for (const x of ZX) {
    kutu(hat, 0.22, 0.24, ZL + 0.5, mal.alu, x, ZY - 0.22, ZL / 2 - 0.25, 0.02); for (const z of [-0.5, ZL]) sil(hat, 0.13, 0.18, mal.koyu, x, ZY - 0.18, z, 'x');
    kutu(hat, 0.12, 0.06, ZL + 0.5, mal.siyah, x, ZY - 0.05, ZL / 2 - 0.25, 0); kutu(hat, 0.2, 3.8, 0.2, mal.kirmizi, x, 1.95, ZL - 0.4, 0.02); sil(hat, 0.2, 0.1, mal.siyah, x, 0.05, ZL - 0.4);
    const im = cokluM(hat, new THREE.BoxGeometry(0.14, 0.3, 0.09), mal.turuncu, 6); im.userData.x = x; dis.push(im);
  }
  kutu(hat, 2.0, 0.18, 0.18, mal.kirmizi, 22.5, 1.0, ZL - 0.4, 0.02); kutu(hat, 0.5, 0.5, 0.7, mal.motor, 22.0, ZY - 0.2, ZL - 0.7); sil(hat, 0.06, 2.0, mal.celik, 22.5, ZY - 0.18, ZL, 'x');
  const KZ = ZL + 0.95, ks = grup(hat, 22.6, 0, KZ);
  kutu(ks, 4.7, 0.2, 1.8, mal.koyu, 0, 0.3, 0); for (const [w, d, x, z] of [[4.7, 0.08, 0, -0.86], [4.7, 0.08, 0, 0.86], [0.08, 1.7, -2.3, 0], [0.08, 1.7, 2.3, 0]]) kutu(ks, w, 1.7, d, mal.kirmizi, x, 1.2, z, 0.02);
  for (let k = 0; k < 14; k++) { const s = Math.floor(k / 4), i = k % 4, b = boruParca(ks, BOY, mYazi); b.position.set(-2 + (rnd() - 0.5) * 0.2, 0.58 + s * 0.31, -0.58 + i * 0.36 + (s % 2) * 0.17); b.rotation.x = rnd() * 6; }

  // ---------- operatör panosu ----------
  const pn = grup(hat, -17.2, 0, 3.0); pn.rotation.y = 0.5;
  kutu(pn, 2.3, 0.3, 1.5, mal.koyu, 0, 0.15, 0); kutu(pn, 2.3, 4.0, 1.5, mal.krem, 0, 2.3, 0, 0.05); for (const s of [-1, 1]) kutu(pn, 0.16, 6.3, 1.6, mal.kirmizi, s * 1.14, 3.45, 0, 0.04);
  kutu(pn, 2.3, 2.5, 1.3, mal.krem, 0, 5.35, -0.1, 0.05); kutu(pn, 1.7, 2.6, 0.05, mal.beyaz, 0, 2.1, 0.76, 0.02); kutu(pn, 0.08, 0.5, 0.1, mal.siyah, 0.68, 2.4, 0.8, 0.02);
  const hmiC = document.createElement('canvas'); hmiC.width = 800; hmiC.height = 520; const hmiT = new THREE.CanvasTexture(hmiC); hmiT.colorSpace = THREE.SRGBColorSpace; hmiT.anisotropy = 8;
  kutu(pn, 2.0, 1.36, 0.1, mal.siyah, 0, 5.55, 0.58, 0.05); ekle(pn, new THREE.PlaneGeometry(1.84, 1.196), new THREE.MeshBasicMaterial({ map: hmiT, toneMapped: false }), 0, 5.55, 0.636).castShadow = false;
  const dg = (x, m, r = 0.1) => { sil(pn, r + 0.04, 0.06, mal.gri, x, 4.5, 0.57, 'z'); sil(pn, r, 0.12, m, x, 4.5, 0.62, 'z'); };
  dg(-0.75, isik('#2B7D46', 0.9)); dg(-0.38, mal.beyaz); dg(-0.02, mal.koyu); sil(pn, 0.25, 0.05, mal.sari, 0.6, 4.5, 0.57, 'z'); sil(pn, 0.16, 0.2, M('#d01e24', 0, 0.4), 0.6, 4.5, 0.67, 'z');
  sil(pn, 0.05, 0.5, mal.celik, -0.6, 6.85, 0); [['#3ad06b', 1.8], ['#8a6a10', 0.1], ['#7a1216', 0.1]].forEach(([c, g], i) => sil(pn, 0.16, 0.3, isik(c, g), -0.6, 7.2 + i * 0.32, 0)); sil(pn, 0.16, 0.06, mal.siyah, -0.6, 8.02, 0);
  kutu(hat, 0.5, 0.14, 2.6, mal.gri, -17.0, 0.08, 1.0, 0.02); kutu(hat, 2.2, 0.14, 0.5, mal.gri, -16.0, 0.08, 0, 0.02);

  const hx = hmiC.getContext('2d'), F = (w, p, f = 'IBM Plex Sans') => { hx.font = `${w} ${p}px "${f}", sans-serif`; };
  const tr = (n, d = 1) => n.toFixed(d).replace('.', ',');
  const dal = (t, i) => Math.sin(TAU * t / DONGU * (1 + i % 3) + i * 1.9);
  function hmiCiz(t, u, c) {
    const g = hx; g.textAlign = 'left'; g.fillStyle = '#F6F5F3'; g.fillRect(0, 0, 800, 520); g.fillStyle = '#1E1F22'; g.fillRect(0, 0, 800, 66); g.fillStyle = '#8E1B20'; g.fillRect(0, 66, 800, 6);
    g.fillStyle = '#fff'; F(700, 32, 'Saira'); g.fillText('Ekstruder hattı', 24, 45); g.textAlign = 'right'; F(600, 24); g.fillText('● OTOMATİK', 776, 43);
    ['Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'K1', 'K2', 'K3'].forEach((a, i) => {
      const x = 24 + i * 60, sv = [165, 175, 185, 190, 195, 195, 200, 200][i], pv = sv + dal(t, i) * 0.9, h = (sv - 120) * 1.6;
      g.fillStyle = '#e3e1dc'; g.fillRect(x, 92, 48, 150); g.fillStyle = '#c0632a'; g.fillRect(x, 242 - h - dal(t, i) * 2, 48, h + dal(t, i) * 2); g.fillStyle = '#1F5FA8'; g.fillRect(x - 3, 240 - h, 54, 3);
      g.fillStyle = '#1E1F22'; g.textAlign = 'center'; F(600, 21); g.fillText(a, x + 24, 266); F(600, 22); g.fillText(Math.round(pv), x + 24, 291);
    });
    [['Vida devri', '45', 'd/dk'], ['Eriyik basıncı', tr(182 + dal(t, 1) * 1.5, 0), 'bar'], ['Hat hızı', tr(15 + dal(t, 2) * 0.04, 2), 'm/dk'], ['Boru çapı', tr(75 + dal(t, 4) * 0.05, 2), 'mm']].forEach(([a, b, d], i) => {
      const y = 92 + i * 54; g.fillStyle = '#fff'; g.fillRect(520, y, 256, 48); g.fillStyle = '#55585e'; g.textAlign = 'left'; F(400, 18); g.fillText(a, 530, y + 30); g.fillStyle = '#1E1F22'; g.textAlign = 'right'; F(700, 24, 'Saira'); g.fillText(b, 718, y + 33); F(400, 16); g.fillStyle = '#55585e'; g.fillText(d, 770, y + 31);
    });
    // uçan testere: hat ve taşıyıcı hızı
    g.fillStyle = '#fff'; g.fillRect(24, 312, 752, 184); g.textAlign = 'left'; g.fillStyle = '#1E1F22'; F(600, 21); g.fillText('Uçan testere: hız senkronu', 38, 340);
    F(600, 18); g.fillStyle = '#1F5FA8'; g.fillText('Hat', 330, 340); g.fillStyle = '#8E1B20'; g.fillText('Taşıyıcı', 380, 340); g.fillStyle = '#1E1F22'; g.textAlign = 'right'; F(700, 24, 'Saira'); g.fillText('Kesim ' + (1240 + mod(c, 1000)), 762, 341);
    const px = s => 44 + 712 * s / CEVRIM, py = v => 410 - 46 * v; g.fillStyle = '#d9ebdf'; g.fillRect(px(0.4), 354, px(1.6) - px(0.4), 130);
    g.strokeStyle = '#b8b6b0'; g.lineWidth = 2; g.beginPath(); g.moveTo(44, 410); g.lineTo(756, 410); g.stroke(); g.strokeStyle = '#1F5FA8'; g.lineWidth = 3; g.beginPath(); g.moveTo(44, py(1)); g.lineTo(756, py(1)); g.stroke();
    g.strokeStyle = '#8E1B20'; g.lineWidth = 4; g.beginPath(); for (let s = 0; s <= u; s += 0.04) g.lineTo(px(s), py(kis((tasiyici(s + 0.02) - tasiyici(s - 0.02)) / 0.04, -1.55, 1.2))); g.stroke();
    hmiT.needsUpdate = true;
    const o = olcuC.getContext('2d'); o.fillStyle = '#101214'; o.fillRect(0, 0, 256, 96); o.fillStyle = '#ff4a3d'; o.font = '700 58px Saira, sans-serif'; o.textAlign = 'center'; o.fillText('Ø ' + tr(75 + dal(t, 4) * 0.05, 2), 128, 68); olcuT.needsUpdate = true;
  }
  // taşıyıcı konumu: 0,4 s hızlanma, 1,2 s senkron, 0,4 s yavaşlama, geri dönüş
  function tasiyici(u) {
    if (u < 0) return 0.2; if (u < 0.4) return 0.2 + 1.25 * u * u; if (u < 1.6) return u; if (u < 2.0) return 1.6 + (u - 1.6) - 1.25 * (u - 1.6) ** 2;
    return 1.8 - 1.6 * yum(u, 2.0, 3.7);
  }
  let hmiSon = -1, kapakHedef = 1, kapakAci = 1;

  // ========== t anındaki sahne ==========
  const _qx = new THREE.Quaternion(), EX = new THREE.Vector3(1, 0, 0), EZ = new THREE.Vector3(0, 0, 1);
  function ayarla(t, dt = 0) {
    const c = Math.floor(t / CEVRIM), u = t - c * CEVRIM, faz = -t * HIZ / BOY;
    // vida ve granül
    const dv = t * DEVIR; vidalar.forEach(v => { v.rotation.x = -TAU * mod(dv, 1); });
    graniller.forEach(({ im, nk, N, K, H, L }) => {
      const f = mod(dv, 1); for (let k = 0; k < N; k++) for (let j = 0; j < K; j++) {
        const [a, o, r, s] = nk[j], x = -L - 0.6 - HATVE + HATVE * (a / TAU + o + f + k), e = s * yum(x, -L - 0.5, -L - 0.1) * (1 - yum(x, -5.0, -2.9));
        yerlestir(im, k * K + j, x, H + Math.cos(a) * r, Math.sin(a) * r, Math.max(e, 0.0001));
      } im.instanceMatrix.needsUpdate = true;
    });
    kapakAci += (kapakHedef - kapakAci) * (dt ? 1 - Math.exp(-dt * 5) : 1); ana.kapak.rotation.x = -kapakAci * 2.75;
    ana.zon.concat(ko.zon).forEach((l, i) => { l.material.emissiveIntensity = Math.sin(TAU * t / DONGU * (4 + i % 3) + i * 1.3) > -0.2 ? 1.6 : 0.1; });
    // boru deseni
    dDuz.offset.x = mod(faz, 1); dYazi.offset.x = mod(faz + XB / BOY, 1);
    // su
    const p = suG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), w = TAU / DONGU * t; p.setY(i, 0.012 * Math.sin(3.1 * x - 14 * w + z * 1.3) + 0.009 * Math.sin(5.3 * z + 1.7 * x + 11 * w) + 0.006 * Math.sin(9 * x + 6 * z - 23 * w)); } p.needsUpdate = true; suG.computeVertexNormals();
    dN.forEach(([a, r, o], i) => { const s = mod(t * 2 + o, 1), y = 5.46 - 0.78 * s; yerlestir(damla, i, mem[i / 22 | 0] + Math.cos(a) * r * 0.42 * s, y, Math.sin(a) * r * 0.42 * s); }); damla.instanceMatrix.needsUpdate = true;
    ibre.forEach((g, i) => { g.rotation.z = -0.9 + i * 0.5 + dal(t, i) * 0.05; });
    markaLed.material.emissiveIntensity = mod(t * 2, 1) < 0.6 ? 1.8 : 0.1;
    // çekici paletleri
    paletler.forEach(im => { const s = im.userData.s, C = PN * PH; for (let i = 0; i < PN; i++) { let d = mod(i * PH + t * HIZ, C), x, y, a; const R = PR + PK / 2;   // boruya değen kol +x yönünde
      if (d < DUZ) { x = -DUZ / 2 + d; y = -R; a = 0; } else if ((d -= DUZ) < Math.PI * PR) { a = d / PR; x = DUZ / 2 + Math.sin(a) * R; y = -Math.cos(a) * R; } else if ((d -= Math.PI * PR) < DUZ) { x = DUZ / 2 - d; y = R; a = Math.PI; } else { a = Math.PI + (d - DUZ) / PR; x = -DUZ / 2 + Math.sin(a) * R; y = -Math.cos(a) * R; }
      yerlestir(im, i, x, y * s, 0, 1, _qx.setFromAxisAngle(EZ, a * s)); } im.instanceMatrix.needsUpdate = true; });
    kasnaklar.forEach(([k, s]) => { k.rotation.z = s * t * HIZ / PR; }); enk.rotation.z = -mod(t * HIZ / 0.3, TAU) ;
    // uçan testere
    const xs = X0 + tasiyici(u); ar.position.x = xs;
    const dal1 = yum(u, 0.42, 0.85) - yum(u, 1.05, 1.5), by = E + 2.0 - 1.36 * dal1; bas.position.y = by; bicak.rotation.x = -t * TAU * 3.0625;
    const sik = yum(u, 0.25, 0.42) - yum(u, 1.5, 1.66); ceneler.forEach(j => { j.position.y = E + BR + 0.3 * (1 - sik); });
    tN.forEach(([o, z, h, x, a], i) => { const d = u - 0.62 - o * 0.42, y = E - 0.1 + h * d * 1.2 - 4.5 * d * d; const v = d > 0 && y > 2.6; yerlestir(talas, i, X0 + 0.62 + o * 0.42 + z * 0.9 * d, y, 0.12 + x * d, v ? 1 : 0.0001, _qx.setFromAxisAngle(EX, a + d * 14)); }); talas.instanceMatrix.needsUpdate = true;
    // boru ucu, kesilen boy, istif
    uc.position.set(X0 + u - BOY, E, 0);
    const ek = u < 1.1 ? 0 : 3.6 * (1 - (1 - kis((u - 1.1) / 1.9)) ** 2 * (1 + 2 * kis((u - 1.1) / 1.9)));
    const it = yum(u, 3.1, 3.85), bx = u < 3 ? X0 + u + ek : X0 + 4.6 + 2;
    const son = X0 + 4.6; kesilen.position.set(Math.min(son, X0 + u + ek), E, it * YUVA);
    // desen kesilen parçada parçaya göre sabit: u=0 anındaki ξ
    istifP.forEach((b, k) => { let y = E, z = (k + 1 + it) * YUVA, r = 0; b.visible = true;
      if (k === YUVA_N - 2) { const d = kis(u - 3.45, 0, 1); y = E - Math.min(2.45, 9 * d * d); z = Math.min(z, ZL + 0.35) + 0.5 * kis(d * 2); r = d * 3; b.visible = u < 3.98; } if (k === YUVA_N - 1) b.visible = false;
      b.position.set(son, y, z); b.rotation.x = r; });
    dis.forEach(im => { for (let i = 0; i < 6; i++) { const z = (i - 0.5 + it) * YUVA - 0.0; yerlestir(im, i, im.userData.x, ZY + 0.1, z, z > ZL + 0.05 || z < -0.6 ? 0.0001 : 1); } im.instanceMatrix.needsUpdate = true; });
    makara.forEach(m => { m.rotation.z = -t * 4; });
    const h = Math.floor(t * 10); if (h !== hmiSon) { hmiSon = h; hmiCiz(t, u, c); }
    return { aktif: [true, true, true, true, u > 0.3 && u < 1.7, u > 3 && u < 3.9, true] };
  }
  // sabit uzunluktaki parçalarda desen: kendi dokusu (kaymaz)
  const dSabit = doku(true), mSabit = M('#ffffff', 0, 0.32, { map: dSabit });
  hat.traverse(o => { if (o.material === mYazi && o !== markali) o.material = mSabit; });

  const etiketler = [
    { ad: 'Operatör paneli', p: [-17.2, 8.2, 3] }, { ad: 'Ana ekstruder', p: [-11.0, 5.9, 0] }, { ad: 'Ko-ekstruder', p: [-0.75, 7.3, -5.5] },
    { ad: 'Vakumlu kalibrasyon ve soğutma', p: [4.8, 2.2, 0.9] }, { ad: 'Lazer çap ölçümü', p: [OL, 5.8, 0] }, { ad: 'Paletli çekici', p: [12.8, 7.3, 0] },
    { ad: 'Servo uçan testere', p: [17.4, 8.8, 0] }, { ad: 'Otomatik istif', p: [22.6, 4.7, 2.2] },
  ].map(e => ({ ad: e.ad, p: new THREE.Vector3(...e.p) }));

  return { scene, ayarla, etiketler, kapakAyar: acik => { kapakHedef = acik ? 1 : 0; }, yaziYenile: () => { dYazi.userData.ciz(); dSabit.userData.ciz(); hmiSon = -1; } };
}

// Kamera bakışları: [konum, hedef]
export const BAKIS = {
  genel: [[27.6, 12.6, 30.4], [6.3, 2.5, 0]],
  ekstruder: [[-2.6, 7.6, 8.2], [-5.2, 4.2, 0]],
  koekstruder: [[5.6, 9.4, 4.6], [-1.6, 4.6, -3.2]],
  sogutma: [[7.8, 8.2, 7.6], [4.0, 4.3, 0]],
  cekici: [[15.2, 7.0, 8.6], [12.2, 4.7, 0]],
  testere: [[20.6, 7.4, 9.4], [17.2, 4.9, 0]],
  istif: [[27.6, 9.6, 11.0], [21.8, 3.2, 1.6]],
  panel: [[-13.6, 6.6, 9.2], [-16.8, 4.9, 2.6]],
};

// Kart görünümü: 16 saniyede ekstruderden testereye gidip dönen kamera
const YOL = [[0, [6.6, 8.4, 12.6], [-3.4, 4.0, 0]], [3, [5.4, 8.0, 11.6], [-3.6, 4.1, 0]], [8, [22.6, 8.4, 12.4], [16.2, 4.4, 0]], [11, [23.4, 8.8, 12.6], [16.8, 4.2, 0.2]], [16, [6.6, 8.4, 12.6], [-3.4, 4.0, 0]]];
export function kartKamera(t, konum, hedef) {
  const u = mod(t, DONGU); let i = 0; while (u >= YOL[i + 1][0]) i++;
  const a = YOL[i], b = YOL[i + 1], k = yum(u, a[0], b[0]);
  konum.fromArray(a[1]).lerp(_h.fromArray(b[1]), k); hedef.fromArray(a[2]).lerp(_h.fromArray(b[2]), k);
}
const _h = new THREE.Vector3();
