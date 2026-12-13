import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 렌더러: 화면에 그림을 그리는 엔진
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

// 장면과 하늘
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa9d6f5);
scene.fog = new THREE.Fog(0xa9d6f5, 60, 140);

// 카메라
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(28, 24, 28);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2.3;
controls.minDistance = 12;
controls.maxDistance = 80;

// 조명: 부드러운 하늘빛 + 따뜻한 햇빛(그림자)
scene.add(new THREE.HemisphereLight(0xdff1ff, 0x6b8f4e, 1.2));
const sun = new THREE.DirectionalLight(0xffe2b8, 2.4);
sun.position.set(-20, 30, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 });
scene.add(sun);

// 물과 섬
const water = new THREE.Mesh(
  new THREE.CircleGeometry(200, 64),
  new THREE.MeshStandardMaterial({ color: 0x4fb3d9, roughness: 0.25, metalness: 0.1 })
);
water.rotation.x = -Math.PI / 2;
water.position.y = -0.6;
scene.add(water);

const island = new THREE.Mesh(
  new THREE.CylinderGeometry(20, 22, 1.2, 48),
  new THREE.MeshStandardMaterial({ color: 0x86c46a, flatShading: true })
);
island.receiveShadow = true;
scene.add(island);

// 건물과 나무 만들기
function house(x, z, wall, roof) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(3, 2.2, 3), new THREE.MeshStandardMaterial({ color: wall }));
  body.position.y = 1.7;
  const top = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.8, 4), new THREE.MeshStandardMaterial({ color: roof, flatShading: true }));
  top.position.y = 3.7;
  top.rotation.y = Math.PI / 4;
  g.add(body, top);
  g.traverse((m) => { m.castShadow = true; m.receiveShadow = true; });
  g.position.set(x, 0, z);
  scene.add(g);
}
function tree(x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.4), new THREE.MeshStandardMaterial({ color: 0x8a5a3b }));
  trunk.position.y = 1.3;
  const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), new THREE.MeshStandardMaterial({ color: 0x3f9b4b, flatShading: true }));
  leaves.position.y = 2.6;
  g.add(trunk, leaves);
  g.scale.setScalar(s);
  g.traverse((m) => { m.castShadow = true; });
  g.position.set(x, 0, z);
  scene.add(g);
}

house(-4, -3, 0xfff1dc, 0xd9644a);
house(3, -5, 0xf6e7ff, 0x5b7bd6);
house(5, 3, 0xfff8e1, 0xe09b3d);
house(-6, 5, 0xe8fff1, 0x9a5bd6);
for (let i = 0; i < 26; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 10 + Math.random() * 8;
  tree(Math.cos(a) * r, Math.sin(a) * r, 0.7 + Math.random() * 0.6);
}

// 화면 크기 바뀔 때
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 매 프레임 그리기
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
