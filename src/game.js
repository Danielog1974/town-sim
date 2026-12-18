// 블록 그림을 아이소메트릭 격자 위에 배치하는 게임 적용 테스트
import * as THREE from 'three';
import { makeBlockMaterial, prepareBlockTexture } from './world/blockShader.js';

// 블록 그림의 바닥 기준점(880x1168 그림 안의 픽셀): 바닥 마름모 중심과 크기
const IMG = { w: 880, h: 1168, cx: 437, cy: 769, halfW: 382, halfH: 221 };
const GRID = 4;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();

let zoom = 0.34;
const view = { x: 0, y: (GRID - 1) * IMG.halfH };
const camera = new THREE.OrthographicCamera();
function updateCamera() {
  const w = window.innerWidth / zoom, h = window.innerHeight / zoom;
  camera.left = view.x - w / 2; camera.right = view.x + w / 2;
  camera.top = -view.y + h / 2; camera.bottom = -view.y - h / 2;
  camera.near = -10; camera.far = 10;
  camera.updateProjectionMatrix();
}

// 격자 칸 (i, j)의 바닥 중심 (화면 아래쪽이 +y)
const cellCenter = (i, j) => ({ x: (i - j) * IMG.halfW, y: (i + j) * IMG.halfH });

const loader = new THREE.TextureLoader();
// 기본은 선명한 2배 해상도 그림. 주소 끝에 ?art=old 를 붙이면 예전 그림으로 비교해 볼 수 있다
const OLD = new URLSearchParams(location.search).get('art') === 'old';
const load = async (name) => {
  const tex = await loader.loadAsync(OLD ? `/assets/${name}.png` : `/assets/hd/${name}.webp`);
  return OLD ? tex : prepareBlockTexture(tex, renderer);
};
const textures = { house: await load('diorama-block'), inn: await load('diorama-block-inn') };

// 빈 칸 표시용 마름모 선
const diamond = (c, color, opacity) => {
  const g = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(c.x, -(c.y - IMG.halfH), 0), new THREE.Vector3(c.x + IMG.halfW, -c.y, 0),
    new THREE.Vector3(c.x, -(c.y + IMG.halfH), 0), new THREE.Vector3(c.x - IMG.halfW, -c.y, 0),
    new THREE.Vector3(c.x, -(c.y - IMG.halfH), 0),
  ]);
  return new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthTest: false }));
};

const cells = [];
for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
  const c = cellCenter(i, j);
  const outline = diamond(c, 0x7a6a55, 0.35);
  outline.renderOrder = -1;
  scene.add(outline);
  cells.push({ i, j, c, kind: 'none', mesh: null, mat: null });
}

function setCell(cell, kind) {
  if (cell.mesh) { scene.remove(cell.mesh); cell.mat.dispose(); cell.mesh = null; }
  cell.kind = kind;
  if (kind === 'none') return;
  cell.mat = makeBlockMaterial(textures[kind]);
  cell.mesh = new THREE.Mesh(new THREE.PlaneGeometry(IMG.w, IMG.h), cell.mat);
  // 그림의 바닥 중심이 칸의 중심에 오도록
  cell.mesh.position.set(cell.c.x - IMG.cx + IMG.w / 2, -(cell.c.y - IMG.cy + IMG.h / 2), 0);
  cell.mesh.renderOrder = cell.i + cell.j; // 뒤쪽 칸부터 그려서 앞 블록이 위에 오게
  scene.add(cell.mesh);
}

// 시작 배치
const at = (i, j) => cells.find((c) => c.i === i && c.j === j);
setCell(at(1, 1), 'house');
setCell(at(2, 1), 'inn');
setCell(at(1, 2), 'inn');
setCell(at(2, 2), 'house');

// 화면 좌표 → 격자 칸
function pickCell(px, py) {
  const wx = view.x + (px - window.innerWidth / 2) / zoom;
  const wy = view.y + (py - window.innerHeight / 2) / zoom;
  const u = wx / IMG.halfW, v = wy / IMG.halfH;
  const i = Math.round((u + v) / 2), j = Math.round((v - u) / 2);
  return cells.find((c) => c.i === i && c.j === j) || null;
}

let selected = 'house';
document.querySelectorAll('#bar button').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('#bar button').forEach((x) => x.classList.remove('on'));
  b.classList.add('on');
  selected = b.dataset.kind;
}));

// 마우스: 드래그 이동, 클릭 배치, 휠 확대, 올려두면 강조
const hover = diamond({ x: 0, y: 0 }, 0xd0663f, 0.9);
hover.renderOrder = 999;
hover.visible = false;
scene.add(hover);
let drag = null;
renderer.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false }; });
window.addEventListener('pointermove', (e) => {
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    view.x = drag.vx - dx / zoom; view.y = drag.vy - dy / zoom;
    updateCamera();
  }
  const cell = pickCell(e.clientX, e.clientY);
  hover.visible = !!cell;
  if (cell) hover.position.set(cell.c.x, -cell.c.y, 0);
  for (const c of cells) if (c.mat) c.mat.uniforms.highlight.value = c === cell ? 1 : 0;
});
window.addEventListener('pointerup', (e) => {
  if (drag && !drag.moved) {
    const cell = pickCell(e.clientX, e.clientY);
    if (cell) setCell(cell, selected);
  }
  drag = null;
});
renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoom = Math.min(2, Math.max(0.12, zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
  updateCamera();
}, { passive: false });
window.addEventListener('resize', () => { renderer.setSize(window.innerWidth, window.innerHeight); updateCamera(); });
updateCamera();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  for (const c of cells) if (c.mat) c.mat.uniforms.time.value = t;
  renderer.render(scene, camera);
});
