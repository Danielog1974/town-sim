// 집, 탑, 다리, 나무, 구름 같은 소품 만들기
import * as THREE from 'three';
import * as T from './textures.js';

const tex = {
  stone: T.stoneWall(3),
  roof: T.roofTiles(9),
  wall2: T.timberWall(11, 2),
  wall1: T.timberWall(12, 1),
  plank: T.planks(13),
};
const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });
const M = {
  stone: mat({ map: tex.stone }),
  roof: mat({ map: tex.roof }),
  wall2: mat({ map: tex.wall2 }),
  wall1: mat({ map: tex.wall1 }),
  wood: mat({ map: tex.plank }),
  beam: mat({ color: 0x5a3a26 }),
  trunk: mat({ color: 0x7a4b2e }),
  leafA: mat({ color: 0x4f9a3c, flatShading: true }),
  leafB: mat({ color: 0x6cb24a, flatShading: true }),
  leafC: mat({ color: 0x3d8135, flatShading: true }),
  cloud: new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdfe8ef, emissiveIntensity: 0.35 }),
};

function shadows(obj) {
  obj.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return obj;
}

// 박공지붕: 기와 두 판 + 양쪽 삼각 벽
function gableRoof(len, span, rise, wallMat) {
  const g = new THREE.Group();
  const slope = Math.hypot(span / 2, rise);
  const ang = Math.atan2(rise, span / 2);
  for (const s of [-1, 1]) {
    const t = M.roof.map.clone(); t.needsUpdate = true; t.repeat.set(len / 1.2, slope / 1.2);
    const p = new THREE.Mesh(new THREE.BoxGeometry(len + 0.3, 0.1, slope + 0.25), [M.roof, M.roof, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), M.roof, M.roof, M.roof]);
    p.position.set(0, rise / 2, (s * span) / 4);
    p.rotation.x = s * ang;
    g.add(p);
  }
  const tri = new THREE.Shape([new THREE.Vector2(-span / 2, 0), new THREE.Vector2(span / 2, 0), new THREE.Vector2(0, rise)]);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), wallMat);
    m.rotation.y = Math.PI / 2 * s;
    m.position.x = (s * len) / 2;
    g.add(m);
  }
  return g;
}

export function house({ w = 2.6, d = 2, wallH = 1.3, floors = 1, rot = 0 } = {}) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.4, d + 0.1), M.stone);
  base.position.y = 0.2;
  g.add(base);
  let y = 0.4;
  for (let f = 0; f < floors; f++) {
    const mats = [M.wall1, M.wall1, M.beam, M.beam, M.wall2, M.wall2];
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), mats);
    body.position.y = y + wallH / 2;
    g.add(body);
    y += wallH;
  }
  const roof = gableRoof(w, d + 0.1, d * 0.6, M.wall1);
  roof.position.y = y;
  g.add(roof);
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.9, 0.35), M.stone);
  chim.position.set(w * 0.28, y + d * 0.45, -d * 0.18);
  g.add(chim);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.75, 0.05), M.wood);
  door.position.set(-w * 0.25, 0.4 + 0.375, d / 2 + 0.03);
  g.add(door);
  g.rotation.y = rot;
  return shadows(g);
}

export function tower() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 1.2), M.stone);
  base.position.y = 0.8;
  const mid = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 1.0), M.wall1);
  mid.position.y = 2.2;
  const t = M.roof.map.clone(); t.needsUpdate = true; t.repeat.set(2, 1.5);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.6, 4), mat({ map: t, flatShading: true }));
  cap.position.y = 3.6; cap.rotation.y = Math.PI / 4;
  g.add(base, mid, cap);
  return shadows(g);
}

// 나무 아치 다리 (x 방향으로 놓임)
export function bridge(len = 3.2, width = 0.9) {
  const g = new THREE.Group();
  const n = 12, rise = 0.45;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = (t - 0.5) * len;
    const y = Math.sin(t * Math.PI) * rise;
    const p = new THREE.Mesh(new THREE.BoxGeometry(len / n + 0.02, 0.1, width), M.wood);
    p.position.set(x, y, 0);
    p.rotation.z = Math.cos(t * Math.PI) * 0.4;
    g.add(p);
    if (i % 3 === 0 || i === n - 1) {
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.08), M.beam);
        post.position.set(x, y + 0.2, (s * width) / 2);
        g.add(post);
      }
    }
  }
  // 아치 받침
  for (const s of [-1, 1]) {
    const curve = new THREE.EllipseCurve(0, -0.35, len / 2, 0.75, 0, Math.PI);
    const pts = curve.getPoints(20).map((p) => new THREE.Vector3(p.x, p.y, (s * width) / 2.4));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.07, 6), mat({ color: 0xa2563a }));
    g.add(tube);
    // 난간
    const rail = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      return new THREE.Vector3((t - 0.5) * len, Math.sin(t * Math.PI) * rise + 0.4, (s * width) / 2);
    }));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(rail, 30, 0.04, 5), M.beam));
  }
  return shadows(g);
}

export function tree(rand, scale = 1) {
  const g = new THREE.Group();
  const h = 0.7 + rand() * 0.4;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, h, 6), M.trunk);
  trunk.position.y = h / 2;
  g.add(trunk);
  const leaves = [M.leafA, M.leafB, M.leafC];
  const blobs = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < blobs; i++) {
    const r = 0.32 + rand() * 0.25;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leaves[Math.floor(rand() * 3)]);
    b.position.set((rand() - 0.5) * 0.5, h + 0.15 + rand() * 0.45, (rand() - 0.5) * 0.5);
    g.add(b);
  }
  g.scale.setScalar(scale);
  g.rotation.y = rand() * Math.PI * 2;
  return shadows(g);
}

export function bush(rand) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14 + rand() * 0.08, 1), [M.leafA, M.leafB][i % 2]);
    b.position.set((rand() - 0.5) * 0.3, 0.12, (rand() - 0.5) * 0.3);
    g.add(b);
  }
  return shadows(g);
}

export function cloud(rand) {
  const g = new THREE.Group();
  const n = 5 + Math.floor(rand() * 4);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 + rand() * 0.7, 2), M.cloud);
    s.position.set(i * 0.7 - n * 0.35, rand() * 0.4, (rand() - 0.5) * 0.8);
    s.scale.y = 0.7;
    g.add(s);
  }
  return g;
}
