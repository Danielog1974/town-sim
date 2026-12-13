// 격자 지도로 디오라마 땅 만들기
import * as THREE from 'three';
import * as T from './textures.js';

// G 잔디, P 돌길, W 강, C 높은 절벽, c 낮은 절벽
export const MAP = [
  'CCCGGGGGGWWCCC',
  'CCGGGGGGGWWCCC',
  'CGGGGGGGGWWGCC',
  'GGGPPPPPGWWGGc',
  'GGGPGGGPGWWGGG',
  'GGGPGGGPPWWPPG',
  'GGPPGGGPGWWGPG',
  'GGPGGGGPGWWGPG',
  'GGPPPPPPGWWGPG',
  'GGGGGGGPGWWGGG',
  'cGGGGGGPGWWGGG',
  'ccGGGGGPPWWGGG',
  'cccGGGGGGWWGGc',
  'ccccGGGGGWWGcc',
];
export const SIZE = MAP.length;
const BOTTOM = -2.2;
export const topOf = (ch) => ({ C: 1.5, c: 0.75, W: -0.55 }[ch] ?? 0);

export function buildTerrain() {
  const group = new THREE.Group();
  const stone = T.stoneWall(3);
  const sideCache = new Map();
  const sideMat = (h) => {
    if (!sideCache.has(h)) {
      const t = stone.clone(); t.needsUpdate = true; t.repeat.set(1, h / 1.2);
      sideCache.set(h, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
    }
    return sideCache.get(h);
  };
  const grassMat = new THREE.MeshStandardMaterial({ map: T.grassTop(5), roughness: 1 });
  const grassSide = new THREE.MeshStandardMaterial({ color: 0x6e9e3f, roughness: 1 });
  const cobbleMat = new THREE.MeshStandardMaterial({ map: T.cobbleTop(7), roughness: 0.95 });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x6f8f7a });
  const dark = new THREE.MeshStandardMaterial({ color: 0x4a4744 });

  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
    const ch = MAP[z][x];
    const top = topOf(ch);
    const h = +(top - BOTTOM).toFixed(2);
    const side = sideMat(h);
    const isWater = ch === 'W';
    const topMat = isWater ? bedMat : ch === 'P' ? cobbleMat : side;
    const col = new THREE.Mesh(new THREE.BoxGeometry(1, h, 1), [side, side, topMat, dark, side, side]);
    col.position.set(x + 0.5, BOTTOM + h / 2, z + 0.5);
    col.receiveShadow = true; col.castShadow = true;
    group.add(col);
    if (!isWater && ch !== 'P') {
      // 잔디 덮개: 살짝 넘치게 얹어서 디오라마 느낌
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 1.0), [grassSide, grassSide, grassMat, grassSide, grassSide, grassSide]);
      cap.position.set(x + 0.5, top + 0.0, z + 0.5);
      cap.receiveShadow = true;
      group.add(cap);
    }
  }
  return group;
}

// 강물과 폭포 (움직이는 텍스처)
export function buildWater() {
  const group = new THREE.Group();
  const wt = T.waterTex(); wt.repeat.set(1, 7);
  const water = new THREE.Mesh(
    new THREE.BoxGeometry(2, 0.4, SIZE),
    new THREE.MeshStandardMaterial({ map: wt, color: 0xbfe9ff, transparent: true, opacity: 0.9, roughness: 0.15, metalness: 0.05 })
  );
  water.position.set(10, -0.35, SIZE / 2);
  water.receiveShadow = true;
  group.add(water);

  const ft = T.fallTex(); ft.repeat.set(1, 1);
  const fallMat = new THREE.MeshStandardMaterial({ map: ft, transparent: true, opacity: 0.92, emissive: 0x9fd8ee, emissiveIntensity: 0.3 });
  for (const z of [0.6, 1.5]) {
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.75), fallMat);
    fall.position.set(10.98, 0.62, z);
    fall.rotation.y = -Math.PI / 2;
    group.add(fall);
  }
  // 물보라
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.12 + (i % 3) * 0.05, 8, 6), foamMat);
    f.scale.y = 0.4;
    f.position.set(10.75 - (i % 3) * 0.18, -0.15, 0.4 + i * 0.15);
    group.add(f);
  }
  return { group, tick: (dt) => { wt.offset.y -= dt * 0.12; ft.offset.y += dt * 0.9; } };
}
