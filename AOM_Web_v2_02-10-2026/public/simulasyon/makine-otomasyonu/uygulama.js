import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { hatKur, kartKamera, BAKIS } from './hat.js';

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

const hat = hatKur(renderer);
document.fonts?.load('700 27px Saira').then(() => document.fonts.load('600 27px "IBM Plex Sans"')).then(hat.yaziYenile, () => {});
const kam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
const kont = new OrbitControls(kam, renderer.domElement);
Object.assign(kont, { enableZoom: false, enablePan: false, enableDamping: true, dampingFactor: 0.07, minPolarAngle: 0.5, maxPolarAngle: 1.45, minAzimuthAngle: -1.5, maxAzimuthAngle: 1.5 });
renderer.domElement.style.touchAction = 'pan-y';

const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
let bakis = 'genel', gecis = 1, salinim = true, t = 64, hiz = 1, dur = azHareket, etiketAcik = true, kapakAcik = true;
const p0 = new THREE.Vector3(), h0 = new THREE.Vector3(), p1 = new THREE.Vector3(), h1 = new THREE.Vector3(), v = new THREE.Vector3();
let salT = 0;

// Dar ekranda kadrajı korumak için kamerayı geri çeker
function hedefHesapla(ad) {
  if (ad === 'genel' && kam.aspect < 1.1) {      // telefonda genel görünüm: hat boyunca gezen kamera
    kartKamera(t, p1, h1); p1.sub(h1).multiplyScalar(Math.min(1.7, 1.3 / kam.aspect)).add(h1); return;
  }
  const [p, h] = BAKIS[ad]; h1.fromArray(h); p1.fromArray(p).sub(h1);
  p1.multiplyScalar(Math.max(1, (ad === 'genel' ? 1.95 : 1.3) / kam.aspect));
  p1.applyAxisAngle(kam.up, Math.sin(salT * Math.PI / 6) * (ad === 'genel' ? 0.07 : 0.06)).add(h1);
}
function sec(ad) {
  bakis = ad; p0.copy(kam.position); h0.copy(kont.target); gecis = 0; salinim = true;
  document.querySelectorAll('#ist button').forEach(b => b.setAttribute('aria-pressed', b.dataset.ad === ad));
}
kont.addEventListener('start', () => { salinim = false; gecis = 1; });

const ISTASYON = [['genel', 'Genel görünüm'], ['ekstruder', 'Vida ve namlu'], ['koekstruder', 'Ko-ekstruder'], ['sogutma', 'Soğutma'], ['cekici', 'Ölçüm ve çekici'], ['testere', 'Uçan testere'], ['istif', 'İstif'], ['panel', 'Operatör paneli']];
$('ist').innerHTML = ISTASYON.map(([a, b]) => `<button data-ad="${a}" aria-pressed="${a === 'genel'}">${b}</button>`).join('');
$('ist').onclick = e => { const b = e.target.closest('button'); if (b) sec(b.dataset.ad); };
const durYaz = () => $('durBtn').textContent = dur ? 'Oynat' : 'Duraklat';
$('durBtn').onclick = () => { dur = !dur; durYaz(); }; durYaz();
$('hizBtn').onclick = () => { hiz = { 1: 2, 2: 0.5, 0.5: 1 }[hiz]; $('hizBtn').textContent = `Hız ${String(hiz).replace('.', ',')}×`; };
$('etiketBtn').onclick = () => { etiketAcik = !etiketAcik; $('etiketBtn').textContent = etiketAcik ? 'Etiketleri gizle' : 'Etiketleri göster'; };
$('kapakBtn').onclick = () => { kapakAcik = !kapakAcik; hat.kapakAyar(kapakAcik); $('kapakBtn').textContent = kapakAcik ? 'Kapağı kapat' : 'Kapağı aç'; if (bakis !== 'ekstruder') sec('ekstruder'); };
const etk = hat.etiketler.map(e => { const s = document.createElement('span'); s.textContent = e.ad; $('etiket').append(s); return s; });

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
  const d = hat.ayarla(t, dt);
  if (kart && salinim) { kartKamera(t, kam.position, kont.target); kam.position.sub(kont.target).multiplyScalar(Math.max(1, 1.3 / kam.aspect)).add(kont.target); kam.lookAt(kont.target); }
  else if (salinim) {
    gecis = Math.min(1, gecis + dt / 1.4); const k = gecis * gecis * (3 - 2 * gecis);
    hedefHesapla(bakis); kam.position.lerpVectors(p0, p1, gecis < 1 ? k : 1); kont.target.lerpVectors(h0, h1, gecis < 1 ? k : 1); kam.lookAt(kont.target);
  } else kont.update();
  const uzak = kam.position.distanceTo(kont.target); hat.scene.fog.near = uzak + 14; hat.scene.fog.far = uzak + 70;
  renderer.render(hat.scene, kam);
  if (kart) return;
  const b = $('ist').children; d.aktif.forEach((a, i) => b[i + 1].classList.toggle('on', a));
  const goster = etiketAcik && bakis === 'genel' && gecis === 1, w = kap.clientWidth, h = kap.clientHeight;
  const dolu = [];                              // çakışan etiketleri gizle
  hat.etiketler.forEach((e, i) => {
    v.copy(e.p).project(kam); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h, s = etk[i];
    const en = s.offsetWidth / 2 + 4, bos = !dolu.some(([a, b, c]) => Math.abs(a - x) < c + en && Math.abs(b - y) < 34);
    const gor = goster && bos && x > 70 && x < w - 70 && y > 50 && y < h - 10 && !(x < 420 && y < 130);
    s.style.visibility = gor ? 'visible' : 'hidden'; if (gor) dolu.push([x, y, en]);
    s.style.transform = `translate(${x}px,${y}px) translate(-50%,calc(-100% - 20px))`;
  });
}
// Ekranda görünmüyorken çizim yapma
let gorunur = true, son = 0;
new IntersectionObserver(e => { gorunur = e[0].isIntersecting; }).observe(kap);
renderer.setAnimationLoop(ms => { const dt = Math.min(0.05, (ms - son) / 1000); son = ms; if (gorunur && !document.hidden) ciz(dt); });
