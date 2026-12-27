// AOM – Endüstriyel Otomasyon: döner tablalı montaj hücresi simülasyonu
// Ölçek: 1 birim = 100 mm. Bütün hareketler tek bir t (saniye) değerinden hesaplanır,
// bu yüzden sahne durdurulabilir, hızlandırılabilir ve kusursuz döngülü video alınabilir.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

export const CEVRIM = 6;                       // saniye / parça
const ADIM = Math.PI / 3;                      // 6 istasyon, 60°
const TABLA = { x: 0.9, z: 1.0, r: 2.0 };
const PARCA_Y = 1.72, KALDIR = 1.25;
const AL_X = -3.2, BIRAK_X = TABLA.x, GANTRI_Z = -1.0;
const KOL = { x: -2.0, z: 3.0, r: 1.54 };
const KOL_AL = Math.atan2(-1, 1.17), KOL_OK = -Math.PI - KOL_AL, KOL_RET = -Math.PI - 0.42;
const HATVE = 1.1;

const kis = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const yum = (u, a, b) => { const k = kis((u - a) / (b - a)); return k * k * k * (k * (6 * k - 15) + 10); };
const mod = (a, n) => ((a % n) + n) % n;

export function hucreKur(renderer, { retVar = true } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c4c8cb');
  scene.fog = new THREE.Fog('#c4c8cb', 26, 62);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.62;

  const gunes = new THREE.DirectionalLight('#fff6ea', 2.5);
  gunes.position.set(-7, 15, 10); gunes.target.position.set(0, 0, 0);
  gunes.castShadow = true; gunes.shadow.mapSize.set(2048, 2048);
  Object.assign(gunes.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 1, far: 40 });
  gunes.shadow.bias = -0.0004; gunes.shadow.normalBias = 0.03; gunes.shadow.radius = 4;
  const arka = new THREE.DirectionalLight('#b9d2ff', 1.1); arka.position.set(9, 8, -10);
  scene.add(gunes, gunes.target, arka);

  const M = (color, metalness = 0, roughness = 0.55, ek = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...ek });
  const mal = {
    alu: M('#c3c7cc', 0.85, 0.36), celik: M('#9aa0a6', 0.95, 0.24), plaka: M('#a9adb2', 0.75, 0.42),
    siyah: M('#1b1c1f', 0.2, 0.5), koyu: M('#34373c', 0.3, 0.5), krem: M('#ece8dd', 0, 0.55),
    kirmizi: M('#7d1419', 0.05, 0.5), beyaz: M('#f1f1ee', 0.05, 0.4), mavi: M('#1757c9', 0.05, 0.38),
    hortum: M('#1d7fe0', 0, 0.35), turuncu: M('#ef7a1a', 0, 0.45), bant: M('#25282c', 0, 0.85),
    pirinc: M('#d9a441', 0.9, 0.28), gri: M('#8b9096', 0.1, 0.6), sari: M('#F2B705', 0, 0.5),
  };

  // ---------- yardımcılar ----------
  const ekle = (p, geo, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o;
  };
  const kutu = (p, w, h, d, m, x, y, z, r = 0.03) =>
    ekle(p, r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const sil = (p, r, h, m, x, y, z, eks = 'y', r2 = r) => {
    const o = ekle(p, new THREE.CylinderGeometry(r2, r, h, 32), m, x, y, z);
    if (eks === 'x') o.rotation.z = Math.PI / 2; if (eks === 'z') o.rotation.x = Math.PI / 2; return o;
  };
  const grup = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

  // T-kanallı sigma profil
  function profil(p, w, h, boy, nw, nh, eks, x, y, z, m = mal.alu) {
    const s = new THREE.Shape(), k = 0.055, d = 0.1, pts = [];
    const kenar = (x0, y0, dx, dy, L, n) => {
      const nx = -dy, ny = dx; pts.push([x0, y0]);
      for (let i = 0; i < n; i++) {
        const c = L * (i + 0.5) / n;
        for (const [a, b] of [[-k, 0], [-k, d], [k, d], [k, 0]]) pts.push([x0 + dx * (c + a) + nx * b, y0 + dy * (c + a) + ny * b]);
      }
    };
    kenar(-w / 2, -h / 2, 1, 0, w, nw); kenar(w / 2, -h / 2, 0, 1, h, nh);
    kenar(w / 2, h / 2, -1, 0, w, nw); kenar(-w / 2, h / 2, 0, -1, h, nh);
    pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b));
    const g = new THREE.ExtrudeGeometry(s, { depth: boy, bevelEnabled: false }); g.translate(0, 0, -boy / 2);
    if (eks === 'x') g.rotateY(Math.PI / 2); if (eks === 'y') g.rotateX(Math.PI / 2);
    return ekle(p, g, m, x, y, z);
  }
  const boru = (p, noktalar, r, m, seg = 28) => ekle(p, new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(noktalar.map(n => new THREE.Vector3(...n))), seg, r, 8), m);

  const makine = grup(scene);

  // ---------- zemin ----------
  const zemin = ekle(scene, new THREE.CircleGeometry(60, 64), M('#a4a8ac', 0.05, 0.5), 0, -4.4, 0);
  zemin.rotation.x = -Math.PI / 2; zemin.castShadow = false;
  for (const [w, d, x, z] of [[24, 0.14, 0, 7.6], [24, 0.14, 0, -7.6], [0.14, 15.2, -12, 0], [0.14, 15.2, 12, 0]]) {
    const c = ekle(scene, new THREE.PlaneGeometry(w, d), mal.sari, x, -4.385, z); c.rotation.x = -Math.PI / 2; c.castShadow = false;
  }

  // sade atölye duvarı: kolonlar ve pencere bandı
  const duvar = M('#7f868c', 0, 0.9), cam = new THREE.MeshBasicMaterial({ color: '#f2f6f8' });
  const dz = (w, h, d, m, x, y, z) => { const o = ekle(scene, new THREE.BoxGeometry(w, h, d), m, x, y, z); o.castShadow = false; return o; };
  dz(80, 22, 0.4, duvar, 0, 6.6, -17);
  for (let i = -5; i <= 5; i++) { dz(0.7, 22, 0.9, mal.gri, i * 7, 6.6, -16.6); for (const y of [9.2]) for (const k of [-1.45, 1.45]) dz(2.7, 4.2, 0.1, cam, i * 7 + 3.5 + k, y, -16.7); }
  dz(80, 0.5, 0.7, mal.gri, 0, 5.4, -16.6);

  // ---------- şase ----------
  const X0 = -6.5, X1 = 6.5, Z0 = -4.4, Z1 = 4.7, W = X1 - X0, D = Z1 - Z0, ZC = (Z0 + Z1) / 2;
  kutu(makine, W - 0.4, 0.16, D - 0.4, mal.plaka, 0, -0.08, ZC, 0);
  for (const z of [Z0, Z1]) { profil(makine, 0.45, 0.45, W + 0.45, 1, 1, 'x', 0, -0.2, z); profil(makine, 0.45, 0.45, W, 1, 1, 'x', 0, -3.75, z); }
  for (const x of [X0, X1]) { profil(makine, 0.45, 0.45, D - 0.45, 1, 1, 'z', x, -0.2, ZC); profil(makine, 0.45, 0.45, D - 0.45, 1, 1, 'z', x, -3.75, ZC); }
  for (const x of [X0, 0, X1]) for (const z of [Z0, Z1]) {
    profil(makine, 0.45, 0.45, 3.1, 1, 1, 'y', x, -1.975, z);
    sil(makine, 0.1, 0.3, mal.celik, x, -4.1, z); sil(makine, 0.3, 0.1, mal.siyah, x, -4.33, z);
  }
  for (const x of [-4.9, -1.65, 1.65, 4.9]) {
    kutu(makine, 2.92, 3.0, 0.1, mal.kirmizi, x, -1.975, Z1 - 0.02);
    kutu(makine, 2.3, 2.36, 0.08, mal.krem, x, -1.975, Z1 + 0.04);
    kutu(makine, 0.12, 0.5, 0.14, mal.siyah, x + (Math.abs(x) > 3 ? -Math.sign(x) : Math.sign(x)) * 1.3, -1.7, Z1 + 0.1);
  }
  for (const s of [-1, 1]) for (const z of [-2.1, 2.4]) {
    kutu(makine, 0.1, 3.0, 4.0, mal.kirmizi, s * 6.48, -1.975, z); kutu(makine, 0.08, 2.36, 3.4, mal.krem, s * 6.54, -1.975, z);
  }

  // ---------- çevre kabinler ----------
  const kabin = (x, y0, y1, z0, z1, w) => {
    const h = y1 - y0, d = z1 - z0, g = grup(makine, x, (y0 + y1) / 2, (z0 + z1) / 2);
    kutu(g, w - 0.1, h, d - 0.1, mal.krem, 0, 0, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) kutu(g, 0.34, h + 0.12, 0.34, mal.kirmizi, a * (w / 2 - 0.1), 0, b * (d / 2 - 0.1));
    return g;
  };
  kabin(-8.1, -4.3, 3.1, -2.9, 3.4, 2.5);
  const sag = kabin(8.3, -4.3, 6.4, -4.4, 1.4, 2.9);
  const sagOn = 2.9;                           // kabinin ön yüzü (yerel z)
  kutu(sag, 1.9, 1.3, 0.16, mal.siyah, 0, 2.5, sagOn + 0.02, 0.05);
  const hmiC = document.createElement('canvas'); hmiC.width = 640; hmiC.height = 416;
  const hmiT = new THREE.CanvasTexture(hmiC); hmiT.colorSpace = THREE.SRGBColorSpace; hmiT.anisotropy = 8;
  const ekran = ekle(sag, new THREE.PlaneGeometry(1.7, 1.105), new THREE.MeshBasicMaterial({ map: hmiT, toneMapped: false }), 0, 2.5, sagOn + 0.106);
  ekran.castShadow = false;
  const dugme = (x, m, r = 0.12) => { sil(sag, r + 0.05, 0.06, mal.gri, x, 1.4, sagOn, 'z'); return sil(sag, r, 0.12, m, x, 1.4, sagOn + 0.06, 'z'); };
  const isik = (c, g = 1.6) => M(c, 0, 0.4, { emissive: c, emissiveIntensity: g });
  dugme(-0.6, isik('#2B7D46', 0.9)); dugme(-0.15, mal.beyaz);
  sil(sag, 0.26, 0.05, mal.sari, 0.5, 1.4, sagOn, 'z'); sil(sag, 0.17, 0.2, M('#d01e24', 0, 0.4), 0.5, 1.4, sagOn + 0.12, 'z');
  // ışık kulesi
  sil(sag, 0.07, 0.6, mal.celik, -0.8, 5.65, 2.2);
  const kule = [['#3ad06b', 1.8], ['#8a6a10', 0.1], ['#7a1216', 0.1]].map(([c, g], i) => sil(sag, 0.2, 0.34, isik(c, g), -0.8, 6.1 + i * 0.36, 2.2));
  sil(sag, 0.2, 0.08, mal.siyah, -0.8, 7.02, 2.2);

  // ---------- gantri ----------
  for (const x of [-5.1, 4.9]) {
    profil(makine, 0.9, 0.9, 4.75, 2, 2, 'y', x, 2.375, -1.95);
    for (const s of [-1, 1]) { const k = kutu(makine, 0.5, 0.5, 0.7, mal.siyah, x + s * 0.62, 0.25, -1.95); k.scale.x = 0.7; }
    profil(makine, 0.45, 0.9, 1.6, 1, 2, 'z', x, 4.2, -3.1);
    profil(makine, 0.45, 0.45, 4.2, 1, 1, 'y', x, 2.1, -3.8);
  }
  profil(makine, 0.8, 0.95, 10.1, 2, 3, 'x', -0.1, 5.2, -1.95);
  kutu(makine, 0.55, 1.12, 1.0, mal.siyah, -5.4, 5.2, -1.95, 0.06); kutu(makine, 0.55, 1.12, 1.0, mal.siyah, 5.2, 5.2, -1.95, 0.06);
  kutu(makine, 0.9, 0.62, 0.62, mal.koyu, -6.1, 5.2, -1.95, 0.05); kutu(makine, 0.12, 0.66, 0.66, mal.celik, -5.72, 5.2, -1.95);
  for (const y of [4.92, 5.48]) kutu(makine, 9.6, 0.12, 0.1, mal.celik, -0.1, y, -1.5, 0.01);
  kutu(makine, 5.6, 0.05, 0.56, mal.koyu, 1.6, 5.71, -2.05, 0);

  const araba = grup(makine, 0, 0, 0);
  kutu(araba, 1.5, 1.5, 0.16, mal.beyaz, 0, 5.2, -1.38, 0.04);
  for (const y of [4.92, 5.48]) for (const x of [-0.5, 0.5]) kutu(araba, 0.4, 0.26, 0.14, mal.koyu, x, y, -1.5, 0.02);
  kutu(araba, 0.5, 1.1, 0.1, mal.beyaz, 0.45, 6.25, -1.6); kutu(araba, 0.5, 0.08, 0.7, mal.beyaz, 0.45, 6.74, -1.9);
  kutu(araba, 0.36, 0.5, 0.5, mal.koyu, 0.92, 5.4, -1.15); // valf adası
  for (let i = 0; i < 4; i++) sil(araba, 0.05, 0.12, mal.pirinc, 1.14, 5.24 + (i % 2) * 0.3, -1.27 + (i >> 1) * 0.24, 'x');
  for (const [a, b] of [[4.86, -1.22], [5.02, -1.05]]) boru(araba, [[0.7, a, b], [1.15, a - 0.1, b + 0.1], [1.45, a + 0.35, b - 0.1], [1.2, 6.1, -1.5], [0.6, 6.68, -1.7]], 0.05, mal.turuncu);

  const zEks = grup(araba, 0, 0, GANTRI_Z);    // orijin = taşınan parçanın tabanı
  profil(zEks, 0.8, 0.5, 3.3, 3, 2, 'y', 0, 3.2, 0);
  kutu(zEks, 0.86, 0.12, 0.56, mal.siyah, 0, 4.9, 0);
  kutu(zEks, 0.5, 0.7, 0.44, mal.koyu, 0, 5.3, 0, 0.05); sil(zEks, 0.14, 0.12, mal.celik, 0, 5.68, 0);
  kutu(zEks, 1.16, 1.25, 0.2, mal.beyaz, 0, 2.2, 0.33, 0.04);
  for (const x of [-0.4, 0.4]) for (const y of [1.8, 2.6]) sil(zEks, 0.045, 0.03, mal.koyu, x, y, 0.435, 'z');
  kutu(zEks, 0.9, 0.12, 0.62, mal.celik, 0, 1.5, 0.05); kutu(zEks, 0.86, 0.46, 0.5, mal.koyu, 0, 1.21, 0, 0.04);
  kutu(zEks, 0.98, 0.08, 0.2, mal.celik, 0, 0.95, 0, 0.01);
  const parmak = [-1, 1].map(s => {
    const g = grup(zEks); kutu(g, 0.2, 0.3, 0.34, mal.celik, s * 0.1, 0.8, 0, 0.02); kutu(g, 0.11, 0.62, 0.26, mal.celik, s * 0.055, 0.42, 0, 0.02);
    kutu(g, 0.05, 0.24, 0.24, mal.siyah, s * 0.012, 0.2, 0, 0.01); g.userData.s = s; return g;
  });
  // esnek pnömatik hortumlar (Z konumu değiştikçe yeniden örülür)
  const hortumlar = Array.from({ length: 4 }, () => { const o = ekle(araba, new THREE.BufferGeometry(), mal.hortum); return o; });
  let hortumY = null;
  const hortumGuncelle = y => {
    if (hortumY !== null && Math.abs(hortumY - y) < 0.004) return; hortumY = y;
    hortumlar.forEach((o, i) => {
      const yb = 5.24 + (i % 2) * 0.3, zb = -1.27 + (i >> 1) * 0.24, ust = i < 2;
      const son = ust ? [0.36, y + 4.78, -0.9 + i * 0.12] : [0.43, y + 1.15 + (i - 2) * 0.16, -0.9];
      const p = [[1.2, yb, zb], [1.55 + i * 0.05, yb + (ust ? 0.25 : -0.25), zb + 0.1],
        [1.3 + i * 0.06, (yb + son[1]) / 2 + (ust ? 0.55 : -0.35), -0.85], [0.85, son[1] + (ust ? 0.4 : 0.02), son[2]], son];
      o.geometry.dispose();
      o.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(n => new THREE.Vector3(...n))), 26, 0.036, 7);
    });
  };
  // kablo zinciri
  const ZR = 0.46, ZN = 30, ZC0 = 4.4, zincir = new THREE.InstancedMesh(new RoundedBoxGeometry(0.175, 0.2, 0.44, 2, 0.04), mal.siyah, ZN);
  zincir.castShadow = true; zincir.frustumCulled = false; makine.add(zincir);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _1 = new THREE.Vector3(1, 1, 1), _z = new THREE.Vector3(0, 0, 1);
  const zincirGuncelle = xm => {
    const xf = 1.0, xb = (ZC0 + xf + xm) / 2, y0 = 5.84, top = ZC0 + Math.PI * ZR;
    for (let i = 0; i < ZN; i++) {
      let s = top * (i + 0.5) / ZN, a = 0;
      if (s < xb - xf) _v.set(xf + s, y0, -2.05);
      else if ((s -= xb - xf) < Math.PI * ZR) { a = s / ZR; _v.set(xb + Math.sin(a) * ZR, y0 + ZR - Math.cos(a) * ZR, -2.05); }
      else { a = Math.PI; _v.set(xb - (s - Math.PI * ZR), y0 + 2 * ZR, -2.05); }
      zincir.setMatrixAt(i, _m.compose(_v, _q.setFromAxisAngle(_z, a), _1));
    }
    zincir.instanceMatrix.needsUpdate = true;
  };

  // ---------- döner indeks tablası ----------
  sil(makine, 0.95, 0.35, mal.koyu, TABLA.x, 0.17, TABLA.z); sil(makine, 0.62, 0.8, mal.celik, TABLA.x, 0.7, TABLA.z);
  sil(makine, 1.0, 0.16, mal.celik, TABLA.x, 1.12, TABLA.z);
  const tabla = grup(makine, TABLA.x, 0, TABLA.z);
  {
    const s = new THREE.Shape();               // altı kollu tabla plakası
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + i * ADIM, c = Math.cos(a), n = Math.sin(a), g = 0.5, R = 2.62, ic = 1.05;
      const nk = [[ic, -g], [R - 0.12, -g], [R, -g + 0.12], [R, g - 0.12], [R - 0.12, g], [ic, g]].map(([u, v]) => [u * c - v * n, u * n + v * c]);
      nk.forEach(([x, y], j) => i + j ? s.lineTo(x, y) : s.moveTo(x, y));
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 });
    g.rotateX(Math.PI / 2); ekle(tabla, g, mal.plaka, 0, 1.44, 0);
    sil(tabla, 0.5, 0.2, mal.celik, 0, 1.52, 0); sil(tabla, 0.3, 0.12, mal.siyah, 0, 1.67, 0);
    for (let i = 0; i < 6; i++) {
      sil(tabla, 0.04, 0.03, mal.koyu, 0.4 * Math.cos(i * ADIM), 1.63, 0.4 * Math.sin(i * ADIM));
      const f = grup(tabla); f.rotation.y = -i * ADIM; const h = grup(f, 0, 0, -TABLA.r);
      kutu(h, 0.86, 0.2, 0.96, mal.koyu, 0, 1.56, 0, 0.02);
      for (const z of [-1, 1]) kutu(h, 0.42, 0.34, 0.12, mal.celik, 0, 1.76, z * 0.37, 0.02);
      for (const x of [-1, 1]) for (const z of [-1, 1]) sil(h, 0.035, 0.02, mal.celik, x * 0.35, 1.67, z * 0.41);
    }
  }

  // ---------- parça (mavi gövde + preslenen pim) ----------
  const govdeG = (() => {
    const s = new THREE.Shape(); const w = 0.32, d = 0.28;
    s.moveTo(-w, -d); s.lineTo(w, -d); s.lineTo(w, d); s.lineTo(-w, d); s.closePath();
    const d1 = new THREE.Path(); d1.absarc(0, 0, 0.1, 0, Math.PI * 2, true); s.holes.push(d1);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 20 });
    g.rotateX(-Math.PI / 2); g.translate(0, 0.03, 0); return g;
  })();
  const bilezikG = new THREE.TorusGeometry(0.17, 0.045, 10, 28).rotateX(Math.PI / 2), pimG = new THREE.CylinderGeometry(0.085, 0.085, 0.42, 20);
  const parca = (p = makine) => {
    const g = grup(p); ekle(g, govdeG, mal.mavi); ekle(g, bilezikG, mal.mavi, 0, 0.3, 0);
    for (const x of [-1, 1]) kutu(g, 0.1, 0.14, 0.4, mal.mavi, x * 0.24, 0.34, 0, 0.02);
    const pim = ekle(g, pimG, mal.pirinc, 0, 0.27, 0); g.userData.pim = pim; return g;
  };
  const pimAyar = (g, var_, hatali) => { const p = g.userData.pim; p.visible = var_; p.position.y = hatali ? 0.44 : 0.27; p.rotation.z = hatali ? 0.3 : 0; };

  // ---------- konveyörler ----------
  const izler = [];
  const konveyor = (x0, x1, z, w) => {
    const L = x1 - x0, xc = (x0 + x1) / 2;
    kutu(makine, L, 0.2, w - 0.16, mal.bant, xc, PARCA_Y - 0.1, z, 0.08);
    for (const s of [-1, 1]) profil(makine, 0.14, 0.36, L - 0.15, 1, 1, 'x', xc, PARCA_Y - 0.16, z + s * (w / 2));
    for (const x of [x0 + 0.7, x1 - 0.6]) { profil(makine, 0.3, 0.3, 1.2, 1, 1, 'y', x, 0.75, z); kutu(makine, 0.6, 0.12, w, mal.siyah, x, 0.08, z); kutu(makine, 0.3, 0.14, w, mal.koyu, x, 1.36, z); }
    sil(makine, 0.11, w + 0.02, mal.celik, x1 - 0.1, PARCA_Y - 0.12, z, 'z');
    const n = Math.floor(L / 0.275), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.012, w - 0.2), mal.koyu, n);
    im.userData = { x0, n, z, L }; makine.add(im); izler.push(im); im.frustumCulled = false; return im;
  };
  const besleme = konveyor(-7.2, -2.6, GANTRI_Z, 0.84), cikis = konveyor(-7.2, -2.55, 2.0, 0.9);
  const izGuncelle = (im, kay) => {
    const { x0, n, z } = im.userData; _q.identity();
    for (let i = 0; i < n; i++) im.setMatrixAt(i, _m.compose(_v.set(x0 + 0.1 + mod(i * 0.275 + kay, n * 0.275), PARCA_Y + 0.001, z), _q, _1));
    im.instanceMatrix.needsUpdate = true;
  };
  kutu(makine, 0.1, 0.34, 0.5, mal.celik, -2.72, PARCA_Y + 0.14, GANTRI_Z, 0.01); // stoper
  // sensör
  kutu(makine, 0.12, 0.9, 0.12, mal.celik, AL_X, 1.6, -0.4); kutu(makine, 0.2, 0.2, 0.26, mal.siyah, AL_X, 1.98, -0.44);
  const sensLed = sil(makine, 0.03, 0.02, isik('#ffb020', 2), AL_X, 2.09, -0.4);

  // ---------- pres istasyonu ----------
  const ist = k => { const a = -Math.PI / 2 + k * ADIM; return [TABLA.x + TABLA.r * Math.cos(a), TABLA.z + TABLA.r * Math.sin(a)]; };
  const [px, pz] = ist(1), [kx, kz] = ist(2), [ax, az] = ist(4);
  profil(makine, 0.6, 0.6, 4.1, 1, 1, 'y', px + 1.35, 2.05, pz - 0.15); kutu(makine, 1.0, 0.16, 1.1, mal.siyah, px + 1.35, 0.08, pz - 0.15);
  kutu(makine, 2.0, 0.26, 0.76, mal.beyaz, px + 0.62, 3.75, pz - 0.05, 0.04); kutu(makine, 0.7, 0.7, 0.1, mal.beyaz, px + 1.0, 3.4, pz + 0.2, 0.02);
  kutu(makine, 0.66, 1.25, 0.66, mal.alu, px, 4.5, pz, 0.05); kutu(makine, 0.72, 0.14, 0.72, mal.siyah, px, 5.15, pz); kutu(makine, 0.72, 0.14, 0.72, mal.siyah, px, 3.93, pz);
  for (const y of [4.15, 4.95]) sil(makine, 0.06, 0.14, mal.pirinc, px, y, pz + 0.38, 'z');
  boru(makine, [[px, 4.95, pz + 0.44], [px + 0.35, 5.0, pz + 0.75], [px + 0.95, 4.6, pz + 0.5], [px + 1.35, 4.12, pz + 0.05]], 0.036, mal.hortum);
  boru(makine, [[px, 4.15, pz + 0.44], [px + 0.4, 4.25, pz + 0.7], [px + 0.9, 4.35, pz + 0.4], [px + 1.3, 4.12, pz]], 0.036, mal.hortum);
  const koc = grup(makine, px, 0, pz);         // orijin = koç ucu
  sil(koc, 0.13, 1.7, mal.celik, 0, 1.15, 0); kutu(koc, 0.62, 0.14, 0.42, mal.celik, 0, 0.5, 0); sil(koc, 0.2, 0.24, mal.koyu, 0, 0.36, 0); sil(koc, 0.12, 0.26, mal.celik, 0, 0.13, 0);
  for (const s of [-1, 1]) sil(koc, 0.045, 1.5, mal.celik, s * 0.24, 1.2, 0);
  const kocPim = ekle(koc, pimG, mal.pirinc, 0, -0.21, 0);

  // ---------- görüntü işleme istasyonu ----------
  profil(makine, 0.45, 0.45, 4.3, 1, 1, 'y', kx + 1.55, 2.15, kz + 0.1); kutu(makine, 0.8, 0.14, 0.8, mal.siyah, kx + 1.55, 0.07, kz + 0.1);
  profil(makine, 0.3, 0.3, 1.5, 1, 1, 'x', kx + 0.7, 4.1, kz + 0.1); kutu(makine, 0.4, 0.7, 0.12, mal.beyaz, kx, 4.0, kz - 0.02);
  kutu(makine, 0.42, 0.6, 0.42, mal.koyu, kx, 3.95, kz - 0.28, 0.04);
  sil(makine, 0.17, 0.34, mal.siyah, kx, 3.5, kz - 0.28); sil(makine, 0.13, 0.03, M('#28406a', 0.4, 0.05), kx, 3.32, kz - 0.28);
  const halkaM = M('#ffffff', 0, 0.4, { emissive: '#ffffff', emissiveIntensity: 0 });
  const halkaGovde = ekle(makine, new THREE.TorusGeometry(0.36, 0.09, 12, 40), mal.siyah, kx, 3.12, kz - 0.14); halkaGovde.rotation.x = Math.PI / 2;
  const halka = ekle(makine, new THREE.TorusGeometry(0.36, 0.065, 12, 40), halkaM, kx, 3.06, kz - 0.14); halka.rotation.x = Math.PI / 2; halka.castShadow = false;
  kutu(makine, 0.1, 0.9, 0.06, mal.celik, kx + 0.34, 3.5, kz - 0.1);
  const koniM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const koni = ekle(makine, new THREE.CylinderGeometry(0.3, 0.52, 1.35, 40, 1, true), koniM, kx, 2.38, kz - 0.06); koni.castShadow = koni.receiveShadow = false;
  const cizgiM = new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0, toneMapped: false });
  const cizgi = ekle(makine, new THREE.BoxGeometry(0.75, 0.012, 0.025), cizgiM, kx, 2.13, kz); cizgi.castShadow = false;

  // ---------- boşaltma kolu + ret kutusu ----------
  sil(makine, 0.45, 0.2, mal.siyah, KOL.x, 0.1, KOL.z); sil(makine, 0.3, 1.7, mal.beyaz, KOL.x, 1.0, KOL.z); sil(makine, 0.34, 0.12, mal.celik, KOL.x, 1.9, KOL.z);
  const kol = grup(makine, KOL.x, 0, KOL.z);   // y = kaldırma, dönüş = salınım
  sil(kol, 0.13, 1.7, mal.celik, 0, PARCA_Y + 0.3, 0); kutu(kol, 0.5, 0.36, 0.5, mal.koyu, 0, PARCA_Y + 1.15, 0, 0.06);
  kutu(kol, KOL.r, 0.2, 0.24, mal.beyaz, KOL.r / 2, PARCA_Y + 1.15, 0, 0.04);
  sil(kol, 0.17, 0.42, mal.koyu, KOL.r, PARCA_Y + 1.1, 0); sil(kol, 0.06, 0.3, mal.celik, KOL.r, PARCA_Y + 0.8, 0);
  const vakum = grup(kol, KOL.r, PARCA_Y, 0);
  kutu(vakum, 0.6, 0.08, 0.2, mal.celik, 0, 0.66, 0); for (const x of [-0.24, 0.24]) { sil(vakum, 0.045, 0.16, mal.pirinc, x, 0.56, 0); sil(vakum, 0.085, 0.09, mal.siyah, x, 0.455, 0, 'y', 0.05); }
  boru(kol, [[KOL.r, PARCA_Y + 1.32, 0], [KOL.r - 0.3, PARCA_Y + 1.62, 0.05], [0.4, PARCA_Y + 1.55, 0.05], [0, PARCA_Y + 1.34, 0]], 0.036, mal.hortum);
  const rx = KOL.x + KOL.r * Math.cos(KOL_RET), rz = KOL.z + KOL.r * Math.sin(KOL_RET), bin = grup(makine, rx, 0, rz);
  for (const [w, d, x, z] of [[1.25, 0.06, 0, -0.5], [1.25, 0.06, 0, 0.5], [0.06, 1.0, -0.6, 0], [0.06, 1.0, 0.6, 0]]) kutu(bin, w, 1.1, d, mal.kirmizi, x, 0.55, z, 0.01);
  kutu(bin, 1.2, 0.05, 1.0, mal.siyah, 0, 0.03, 0, 0);
  const kutuParca = [[-0.2, 0.08, 0.1, 0.4], [0.22, 0.12, -0.15, 1.3]].map(([x, y, z, a]) => { const p = parca(bin); p.position.set(x, y, z); p.rotation.y = a; pimAyar(p, true, true); return p; });
  kutuParca.forEach(p => p.visible = retVar);

  // ---------- açık kumanda panosu ----------
  const pano = grup(makine, 5.35, 0, 0.0); pano.position.z = -0.9;
  kutu(pano, 1.7, 3.5, 0.1, mal.gri, 0.05, 2.0, 0, 0.02); kutu(pano, 1.8, 0.2, 0.7, mal.koyu, 0.05, 0.12, 0);
  for (const x of [-0.68, 0.78]) { kutu(pano, 0.2, 3.2, 0.24, mal.gri, x, 2.0, 0.16, 0.01); for (let i = 0; i < 21; i++) kutu(pano, 0.21, 0.05, 0.02, mal.koyu, x, 0.55 + i * 0.145, 0.285, 0); }
  const ledler = [];
  for (const [y, n, renk] of [[3.2, 5, mal.siyah], [2.25, 4, mal.beyaz], [1.3, 6, mal.koyu]]) {
    kutu(pano, 1.2, 0.08, 0.08, mal.celik, 0.05, y, 0.08, 0);
    for (let i = 0; i < n; i++) {
      const w = 1.12 / n, x = 0.05 - 0.56 + w * (i + 0.5); kutu(pano, w - 0.02, 0.56, 0.3, renk, x, y, 0.24, 0.02);
      if (y > 2) { const l = ekle(pano, new THREE.BoxGeometry(0.05, 0.05, 0.02), isik('#35e06f', 1.5), x, y + 0.18, 0.4); l.castShadow = false; ledler.push(l); }
    }
  }
  for (let i = 0; i < 4; i++) boru(pano, [[-0.35 + i * 0.25, 2.92, 0.36], [-0.3 + i * 0.22, 2.75, 0.44], [-0.4 + i * 0.27, 2.55, 0.36]], 0.024, i % 2 ? mal.turuncu : mal.hortum, 10);
  boru(makine, [[5.2, 3.75, -0.85], [5.1, 4.5, -0.8], [5.3, 5.2, -1.2], [5.25, 5.75, -1.8], [4.4, 5.75, -2.05]], 0.06, mal.turuncu);

  // ---------- hareketli parçalar ----------
  const beslP = Array.from({ length: 5 }, () => parca()), cikP = Array.from({ length: 5 }, () => parca()), tabP = Array.from({ length: 5 }, () => parca());
  const elP = parca(), kolP = parca();
  [...beslP, elP].forEach(p => pimAyar(p, false));

  const hatali = n => retVar && mod(n, 9) === 4;

  // ---------- HMI ekranı ----------
  const hx = hmiC.getContext('2d');
  function hmiCiz(d) {
    const g = hx; g.fillStyle = '#F6F5F3'; g.fillRect(0, 0, 640, 416); g.fillStyle = '#1E1F22'; g.fillRect(0, 0, 640, 58); g.fillStyle = '#8E1B20'; g.fillRect(0, 58, 640, 5);
    g.fillStyle = '#fff'; g.font = '700 27px Saira, sans-serif'; g.textAlign = 'left'; g.fillText('Montaj hücresi', 22, 39);
    g.font = '600 21px "IBM Plex Sans", sans-serif'; g.textAlign = 'right'; g.fillText('● OTOMATİK', 618, 38);
    g.textAlign = 'left'; ['Besleme', 'Yerleştirme', 'Presleme', 'Görüntü', 'Ayırma'].forEach((a, i) => {
      const y = 82 + i * 63, on = d.aktif[i]; g.fillStyle = on ? '#2B7D46' : '#dcdad5'; g.fillRect(20, y, 188, 52);
      g.fillStyle = on ? '#fff' : '#1E1F22'; g.font = '600 23px "IBM Plex Sans", sans-serif'; g.fillText(a, 34, y + 34);
    });
    g.fillStyle = '#fff'; g.fillRect(228, 82, 392, 232); g.fillStyle = '#1E1F22'; g.font = '600 20px "IBM Plex Sans", sans-serif'; g.fillText('Pres kuvvet – yol eğrisi', 242, 108);
    g.strokeStyle = '#1E1F22'; g.lineWidth = 2; g.beginPath(); g.moveTo(256, 122); g.lineTo(256, 292); g.lineTo(606, 292); g.stroke();
    const f = x => 0.06 + 0.24 * yum(x, 0.25, 0.6) + 0.6 * yum(x, 0.72, 1), P = x => [256 + 340 * x, 292 - 160 * f(x)];
    g.fillStyle = '#d9ebdf'; g.beginPath(); for (let x = 0.6; x <= 1; x += 0.02) { const [a, b] = P(x); g.lineTo(a, b - 15); } for (let x = 1; x >= 0.6; x -= 0.02) { const [a, b] = P(x); g.lineTo(a, b + 15); } g.fill();
    g.strokeStyle = '#1F5FA8'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= d.pres + 1e-6; x += 0.01) g.lineTo(...P(x)); g.stroke();
    const s = d.sonuc; g.fillStyle = s === 1 ? '#2B7D46' : s === 2 ? '#8E1B20' : '#dcdad5'; g.fillRect(228, 334, 392, 52);
    g.fillStyle = s ? '#fff' : '#1E1F22'; g.font = '700 24px Saira, sans-serif'; g.textAlign = 'center'; g.fillText(s === 1 ? '✓ UYGUN' : s === 2 ? '✕ UYGUN DEĞİL → RET' : 'Görüntü kontrolü', 424, 369);
    hmiT.needsUpdate = true;
  }
  let hmiSon = '';

  // ========== t anındaki sahne ==========
  function ayarla(t) {
    const c = Math.floor(t / CEVRIM), u = t - c * CEVRIM;
    // indeks tablası
    const e = yum(u, 0, 0.9); tabla.rotation.y = -(c - 1 + e) * ADIM;
    // gantri: bırak → al → bırak
    const gx = u < 3.3 ? BIRAK_X + (AL_X - BIRAK_X) * yum(u, 2.15, 3.2) : AL_X + (BIRAK_X - AL_X) * yum(u, 4.45, 5.6);
    const asagi = yum(u, 1.0, 1.5) - yum(u, 1.7, 2.2) + yum(u, 3.2, 3.7) - yum(u, 3.95, 4.45), gy = PARCA_Y + KALDIR * (1 - asagi);
    araba.position.x = gx; zEks.position.y = gy; hortumGuncelle(gy); zincirGuncelle(gx + 0.45);
    const kapali = 1 - yum(u, 1.5, 1.68) + yum(u, 3.72, 3.92); parmak.forEach(p => p.position.x = p.userData.s * (0.36 + 0.13 * (1 - kapali)));
    elP.visible = u < 1.6 || u >= 3.85; elP.position.set(gx, gy, GANTRI_Z);
    // besleme bandı (stoperli, adımlı)
    const bk = yum(u, 4.5, 5.5); beslP.forEach((p, i) => { p.visible = i > 0 || u < 3.85; p.position.set(AL_X - HATVE * (u < 3.85 ? i : i - bk), PARCA_Y, GANTRI_Z); });
    izGuncelle(besleme, (c + bk) * HATVE); sensLed.material.emissiveIntensity = u < 3.85 || u > 5.4 ? 2.2 : 0.1;
    // tabla üzerindeki parçalar (k = istasyon)
    tabP.forEach((p, k) => {
      const a = -(k - 1 + e) * ADIM, n = c - k; p.visible = k === 0 ? u >= 1.6 : k === 4 ? u < 1.45 : true;
      const aci = k === 0 ? 0 : a; p.position.set(TABLA.x + Math.sin(-aci) * TABLA.r, PARCA_Y, TABLA.z - Math.cos(aci) * TABLA.r); p.rotation.y = aci;
      pimAyar(p, k > 1 || (k === 1 && u >= 2.35), hatali(n));
    });
    // pres
    kocPim.visible = u < 2.35 || u > 3.3; kocPim.scale.setScalar(u > 3.3 ? 0.01 + 0.99 * yum(u, 3.3, 3.7) : 1);
    const pres = u < 1.2 ? 0 : yum(u, 1.2, 2.2);
    koc.position.y = PARCA_Y + 0.48 + 1.0 * (1 - yum(u, 1.1, 1.7) * 0.72 - yum(u, 1.7, 2.3) * 0.28 + yum(u, 2.5, 3.05));
    // görüntü kontrolü (istasyon 2)
    const tara = yum(u, 1.2, 1.35) * (1 - yum(u, 2.7, 2.85)), kotu = hatali(c - 2), sonuc = u > 2.85 && u < 5.7 ? (kotu ? 2 : 1) : 0;
    halkaM.emissive.set(sonuc === 1 ? '#27d060' : sonuc === 2 ? '#ff2a2a' : '#ffffff'); halkaM.emissiveIntensity = sonuc ? 1.1 : tara * 2.6; halkaM.color.set(sonuc ? '#101010' : '#ffffff');
    koniM.opacity = tara * 0.13; cizgiM.opacity = tara; cizgi.position.z = kz + 0.33 * Math.sin((u - 1.2) * 4.2);
    kule[0].material.emissiveIntensity = sonuc === 2 ? 0.15 : 1.8; kule[2].material.emissiveIntensity = sonuc === 2 ? 2.6 : 0.1;
    // boşaltma kolu
    const r = hatali(c - 4), hedef = r ? KOL_RET : KOL_OK, git = yum(u, 1.75, 2.65) - yum(u, 3.3, 4.2), ac = KOL_AL + (hedef - KOL_AL) * git;
    kol.rotation.y = -ac; kol.position.y = 0.95 * (1 - yum(u, 1.05, 1.4) + yum(u, 1.45, 1.8) - yum(u, 2.65, 2.95) + yum(u, 3.0, 3.35));
    const parY = -(4 * ADIM) + (-Math.PI + 4 * ADIM) * git; vakum.rotation.y = parY - kol.rotation.y;
    // ret parçası kutuya düşer
    const dus = r ? kis(u - 2.95, 0, 0.5) : 0, tut = u >= 1.45 && u < 2.95;
    kolP.visible = tut || (r && dus > 0 && dus < 0.5); kolP.position.set(KOL.x + KOL.r * Math.cos(ac), PARCA_Y + (tut ? kol.position.y : -Math.min(1.35, 9 * dus * dus)), KOL.z + KOL.r * Math.sin(ac));
    if (r && dus > 0) kolP.position.set(rx, PARCA_Y - Math.min(1.35, 9 * dus * dus), rz);
    kolP.rotation.y = parY; pimAyar(kolP, true, r);
    // çıkış bandı
    const ck = yum(u, 4.1, 5.1), dx = KOL.x + KOL.r * Math.cos(KOL_OK);
    cikP.forEach((p, i) => { const n = c - 4 - i; p.visible = !hatali(n) && (i > 0 || u >= 2.95); p.position.set(dx - HATVE * (i + ck), PARCA_Y, 2.0); p.rotation.y = Math.PI; });
    izGuncelle(cikis, -(c + ck) * HATVE);
    ledler.forEach((l, i) => l.material.emissiveIntensity = mod(Math.floor(t * 4 + i * 1.7), 3) ? 1.6 : 0.15);
    const durum = { cevrim: c, u, pres, sonuc, aktif: [u > 4.4 && u < 5.6, (u > 1 && u < 2.2) || (u > 3.2 && u < 5.6), u > 1.1 && u < 3.05, u > 1.2 && u < 3.4, u > 1.05 && u < 3.4], ret: r };
    const im = [durum.aktif, pres.toFixed(2), sonuc].join(); if (im !== hmiSon) { hmiSon = im; hmiCiz(durum); }
    return durum;
  }

  const etiketler = [
    { ad: 'Parça besleme bandı', p: [-4.6, 2.1, -1.0] }, { ad: 'Servo X–Z ekseni', p: [-1.4, 5.6, -1.5] }, { ad: 'Kuvvet izlemeli pres', p: [px, 5.2, pz] },
    { ad: 'Görüntü işleme kamerası', p: [kx + 0.7, 4.3, kz] }, { ad: 'Servo indeks tablası', p: [TABLA.x, 1.3, TABLA.z + 2.6] }, { ad: 'Uygun / ret ayırma', p: [KOL.x, 1.2, KOL.z + 0.3] },
    { ad: 'Operatör paneli', p: [8.3, 4.2, 1.5] },
  ].map(e => ({ ad: e.ad, p: new THREE.Vector3(...e.p) }));

  return { scene, ayarla, etiketler, hmiYenile: () => { hmiSon = ''; } };
}

// Kamera bakışları: [konum, hedef]
export const BAKIS = {
  genel: [[-6.3, 8.9, 18.6], [0.55, 2.5, 0]],
  besleme: [[-6.4, 5.2, 5.6], [-3.0, 2.3, -1.0]],
  yerlestirme: [[-1.6, 4.6, 5.4], [0.2, 2.9, -0.8]],
  pres: [[0.0, 4.4, 5.2], [2.6, 2.7, 0]],
  goruntu: [[0.2, 4.2, 7.4], [2.7, 2.6, 1.9]],
  ayirma: [[-4.2, 5.4, 8.6], [-2.0, 1.8, 2.4]],
  panel: [[6.6, 5.0, 7.0], [8.1, 3.4, 1.4]],
};
