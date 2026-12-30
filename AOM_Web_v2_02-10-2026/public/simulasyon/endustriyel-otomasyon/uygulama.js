import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { hucreKur, BAKIS, CEVRIM } from './hucre.js';

const $ = i => document.getElementById(i), kap = $('sahne');
const kart = location.hash === '#kart';        // sitedeki küçük kart içine iframe ile gömme görünümü
document.body.classList.toggle('kart', kart);
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
catch { kap.insertAdjacentHTML('beforeend', '<p id="hata">Bu tarayıcıda 3D görüntüleme (WebGL) kapalı.</p>'); throw new Error('WebGL yok'); }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
kap.append(renderer.domElement);

const hucre = hucreKur(renderer, { retVar: !kart });
document.fonts?.load('700 27px Saira').then(hucre.hmiYenile, () => {});
const kam = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
const kont = new OrbitControls(kam, renderer.domElement);
Object.assign(kont, { enableZoom: false, enablePan: false, enableDamping: true, dampingFactor: 0.07, minPolarAngle: 0.5, maxPolarAngle: 1.45 });
renderer.domElement.style.touchAction = 'pan-y';

const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
let bakis = 'genel', gecis = 1, salinim = true, t = 60, hiz = 1, dur = azHareket, etiketAcik = true;
const p0 = new THREE.Vector3(), h0 = new THREE.Vector3(), p1 = new THREE.Vector3(), h1 = new THREE.Vector3(), v = new THREE.Vector3();
let salT = 0;

// Dar ekranda kadrajı korumak için kamerayı geri çeker
function hedefHesapla(ad) {
  const [p, h] = BAKIS[ad]; h1.fromArray(h); p1.fromArray(p).sub(h1);
  p1.multiplyScalar(Math.max(1, (ad === 'genel' ? 1.5 : 1.15) / kam.aspect));
  p1.applyAxisAngle(kam.up, Math.sin(salT * Math.PI / CEVRIM) * (ad === 'genel' ? 0.16 : 0.06)).add(h1);
}
function sec(ad) {
  bakis = ad; p0.copy(kam.position); h0.copy(kont.target); gecis = 0; salinim = true;
  document.querySelectorAll('#ist button').forEach(b => b.setAttribute('aria-pressed', b.dataset.ad === ad));
}
kont.addEventListener('start', () => { salinim = false; gecis = 1; });

const ISTASYON = [['genel', 'Genel görünüm'], ['besleme', 'Besleme'], ['yerlestirme', 'Yerleştirme'], ['pres', 'Presleme'], ['goruntu', 'Görüntü kontrolü'], ['ayirma', 'Uygun / ret ayırma'], ['panel', 'Operatör paneli']];
$('ist').innerHTML = ISTASYON.map(([a, b]) => `<button data-ad="${a}" aria-pressed="${a === 'genel'}">${b}</button>`).join('');
$('ist').onclick = e => { const b = e.target.closest('button'); if (b) sec(b.dataset.ad); };
const durYaz = () => $('durBtn').textContent = dur ? 'Oynat' : 'Duraklat';
$('durBtn').onclick = () => { dur = !dur; durYaz(); }; durYaz();
$('hizBtn').onclick = () => { hiz = { 1: 2, 2: 0.5, 0.5: 1 }[hiz]; $('hizBtn').textContent = `Hız ${String(hiz).replace('.', ',')}×`; };
$('etiketBtn').onclick = () => { etiketAcik = !etiketAcik; $('etiketBtn').textContent = etiketAcik ? 'Etiketleri gizle' : 'Etiketleri göster'; };
const etk = hucre.etiketler.map(e => { const s = document.createElement('span'); s.textContent = e.ad; $('etiket').append(s); return s; });

function boyut() {
  const w = kap.clientWidth || 1, h = kap.clientHeight || 1;
  renderer.setSize(w, h, false); kam.aspect = w / h;
  kam.updateProjectionMatrix();
}
new ResizeObserver(boyut).observe(kap); boyut();
hedefHesapla('genel'); kam.position.copy(p1); kont.target.copy(h1);

function ciz(dt) {
  if (!dur) t += dt * hiz;
  if (!dur && salinim) salT += dt;
  const d = hucre.ayarla(t);
  if (salinim) {
    gecis = Math.min(1, gecis + dt / 1.4); const k = gecis * gecis * (3 - 2 * gecis);
    hedefHesapla(bakis); kam.position.lerpVectors(p0, p1, gecis < 1 ? k : 1); kont.target.lerpVectors(h0, h1, gecis < 1 ? k : 1); kam.lookAt(kont.target);
  } else kont.update();
  const uzak = kam.position.distanceTo(kont.target); hucre.scene.fog.near = uzak + 8; hucre.scene.fog.far = uzak + 46;
  renderer.render(hucre.scene, kam);
  if (kart) return;
  const b = $('ist').children; d.aktif.forEach((a, i) => b[i + 1].classList.toggle('on', a));
  const goster = etiketAcik && bakis === 'genel' && gecis === 1, w = kap.clientWidth, h = kap.clientHeight;
  hucre.etiketler.forEach((e, i) => {
    v.copy(e.p).project(kam); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h, s = etk[i];
    s.style.visibility = goster && x > 70 && x < w - 70 && y > 50 && y < h - 10 && !(x < 420 && y < 130) ? 'visible' : 'hidden';
    s.style.transform = `translate(${x}px,${y}px) translate(-50%,calc(-100% - 20px))`;
  });
}
// Ekranda görünmüyorken çizim yapma
let gorunur = true, son = 0;
new IntersectionObserver(e => { gorunur = e[0].isIntersecting; }).observe(kap);
renderer.setAnimationLoop(ms => { const dt = Math.min(0.05, (ms - son) / 1000); son = ms; if (gorunur && !document.hidden) ciz(dt); });
