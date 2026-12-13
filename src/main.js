import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MAP, SIZE, topOf, buildTerrain, buildWater } from './world/terrain.js';
import * as P from './world/props.js';
import { rng, skyTex } from './world/textures.js';

// 렌더러
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = skyTex();

// 쿼터뷰(아이소메트릭) 카메라
const VIEW = 11;
const aspect = () => window.innerWidth / window.innerHeight;
const camera = new THREE.OrthographicCamera(-VIEW * aspect(), VIEW * aspect(), VIEW, -VIEW, -100, 200);
camera.position.set(-20, 17, 20);
camera.zoom = 1;
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, -0.5, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.minPolarAngle = 0.75;
controls.maxPolarAngle = 1.1;
controls.minZoom = 0.7;
controls.maxZoom = 3;

// 따뜻한 햇빛 + 부드러운 하늘빛
scene.add(new THREE.HemisphereLight(0xfff3dc, 0x5d6b4a, 1.25));
const sun = new THREE.DirectionalLight(0xffdcae, 2.6);
sun.position.set(-16, 22, -4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
scene.add(sun);
const fill = new THREE.DirectionalLight(0xb9d8ff, 0.5);
fill.position.set(14, 8, -10);
scene.add(fill);

// 디오라마
const world = new THREE.Group();
world.position.set(-SIZE / 2, 0, -SIZE / 2);
scene.add(world);
world.add(buildTerrain());
const water = buildWater();
world.add(water.group);

const at = (obj, x, z, y) => {
  const ch = MAP[Math.floor(z)]?.[Math.floor(x)] ?? 'G';
  obj.position.set(x, y ?? topOf(ch) + 0.07, z);
  world.add(obj);
  return obj;
};

at(P.house({ w: 2.6, d: 2.0, wallH: 1.15, floors: 2 }), 5.5, 5.5);
at(P.house({ w: 1.8, d: 1.5, wallH: 1.1, rot: Math.PI / 2 }), 12.5, 10.4);
at(P.house({ w: 2.0, d: 1.5, wallH: 1.1 }), 4.0, 10.4);
at(P.tower(), 1.0, 1.0);
const br = P.bridge(3.3, 0.85);
at(br, 10, 5.5, 0.02);

const r = rng(42);
const treeSpots = [
  [12.4, 0.7], [13.4, 1.6], [12.8, 2.5], [0.5, 2.5], [2.2, 0.6],
  [0.6, 12.6], [1.5, 13.4], [0.5, 10.5], [2.8, 13.3],
  [8.4, 1.2], [6.5, 1.5], [4.5, 0.7], [8.4, 9.6], [8.5, 12.7], [6.2, 12.9],
  [13.3, 4.5], [13.5, 7.5], [11.5, 12.7], [13.2, 13.4], [1.2, 5.2], [0.6, 7.8],
];
for (const [x, z] of treeSpots) at(P.tree(r, 0.85 + r() * 0.35), x, z);
const bushSpots = [[3.6, 4.3], [7.2, 4.6], [3.4, 7.4], [6.6, 7.4], [11.6, 4.3], [13.4, 6.3], [9.0, 4.3], [1.7, 9.2], [6.5, 9.6]];
for (const [x, z] of bushSpots) at(P.bush(r), x, z);

// 구름
const clouds = [];
for (let i = 0; i < 7; i++) {
  const c = P.cloud(r);
  const a = (i / 7) * Math.PI * 2;
  c.position.set(Math.cos(a) * (17 + r() * 4), -6 + r() * 2 + (i % 2) * 9, Math.sin(a) * (17 + r() * 4));
  c.userData.speed = 0.1 + r() * 0.15;
  scene.add(c);
  clouds.push(c);
}

// 화면 크기
function resize() {
  const a = aspect();
  camera.left = -VIEW * a; camera.right = VIEW * a; camera.top = VIEW; camera.bottom = -VIEW;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  water.tick(dt);
  for (const c of clouds) {
    c.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * c.userData.speed * 0.1);
  }
  controls.update();
  renderer.render(scene, camera);
});
