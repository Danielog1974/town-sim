// 손그림 느낌의 텍스처를 코드로 그려서 만드는 곳
import * as THREE from 'three';

// 같은 결과가 나오도록 고정된 난수
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shade(hex, amt) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amt);
  return `#${c.getHexString()}`;
}

function make(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// 절벽 옆면: 크고 작은 돌 벽돌
export function stoneWall(seed = 3) {
  const r = rng(seed);
  return make(256, 256, (g, w, h) => {
    g.fillStyle = '#6b665e'; g.fillRect(0, 0, w, h);
    const rows = 6; const rh = h / rows;
    for (let y = 0; y < rows; y++) {
      let x = -r() * 40;
      while (x < w) {
        const bw = 40 + r() * 50;
        const base = ['#9a968c', '#8c897f', '#a7a294', '#878479'][Math.floor(r() * 4)];
        g.fillStyle = shade(base, (r() - 0.5) * 0.06);
        const px = x + 3, py = y * rh + 3, pw = bw - 6, ph = rh - 6;
        g.beginPath(); g.roundRect(px, py, pw, ph, 6); g.fill();
        g.fillStyle = 'rgba(255,255,240,0.18)'; g.fillRect(px + 2, py + 2, pw - 4, 4);
        g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(px + 2, py + ph - 5, pw - 4, 4);
        x += bw;
      }
    }
  });
}

// 잔디 윗면: 얼룩진 초록 + 작은 꽃
export function grassTop(seed = 5) {
  const r = rng(seed);
  return make(256, 256, (g, w, h) => {
    g.fillStyle = '#7fb24a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = ['#8cc154', '#74a443', '#93c65e', '#6d9c3e'][Math.floor(r() * 4)];
      g.globalAlpha = 0.5;
      g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 16, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 18; i++) {
      g.fillStyle = ['#fff6d8', '#ffd66b', '#f59fb0'][Math.floor(r() * 3)];
      g.beginPath(); g.arc(r() * w, r() * h, 2.5, 0, Math.PI * 2); g.fill();
    }
  });
}

// 돌길 윗면: 둥근 판석
export function cobbleTop(seed = 7) {
  const r = rng(seed);
  return make(256, 256, (g, w, h) => {
    g.fillStyle = '#8f8574'; g.fillRect(0, 0, w, h);
    const n = 5;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const cx = (x + 0.5 + (r() - 0.5) * 0.3) * (w / n), cy = (y + 0.5 + (r() - 0.5) * 0.3) * (h / n);
      g.fillStyle = shade(['#d9cfb8', '#cfc4aa', '#e2d8c2'][Math.floor(r() * 3)], (r() - 0.5) * 0.05);
      g.beginPath(); g.roundRect(cx - 22, cy - 20, 44 + r() * 6, 40 + r() * 6, 10); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(cx - 16, cy - 16, 26, 4);
    }
  });
}

// 붉은 기와
export function roofTiles(seed = 9) {
  const r = rng(seed);
  return make(256, 256, (g, w, h) => {
    g.fillStyle = '#8f3524'; g.fillRect(0, 0, w, h);
    const rows = 8, cols = 8, tw = w / cols, th = h / rows;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols + 1; x++) {
      const ox = (y % 2) * tw * 0.5;
      g.fillStyle = shade(['#c9573a', '#d4643f', '#bf4f35'][Math.floor(r() * 3)], (r() - 0.5) * 0.06);
      g.beginPath(); g.roundRect(x * tw - ox + 2, y * th + 1, tw - 4, th - 2, [0, 0, 10, 10]); g.fill();
      g.fillStyle = 'rgba(255,220,180,0.25)'; g.fillRect(x * tw - ox + 5, y * th + 3, tw - 12, 3);
    }
  });
}

// 반목조 벽: 크림색 벽 + 진갈색 기둥 + 창문
export function timberWall(seed = 11, windows = 2) {
  return make(256, 256, (g, w, h) => {
    g.fillStyle = '#efe2c4'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(160,130,90,0.12)';
    for (let i = 0; i < 40; i++) g.fillRect((i * 53) % w, (i * 97) % h, 30, 10);
    g.strokeStyle = '#5a3a26'; g.lineWidth = 12;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(w, h * 0.5); g.stroke();
    const step = w / (windows + 1);
    for (let i = 1; i <= windows; i++) {
      const x = step * i;
      g.fillStyle = '#5a3a26'; g.fillRect(x - 26, 40, 52, 72);
      g.fillStyle = '#7fb0c8'; g.fillRect(x - 19, 47, 38, 58);
      g.fillStyle = '#5a3a26'; g.fillRect(x - 2, 47, 4, 58); g.fillRect(x - 19, 74, 38, 4);
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x - 16, 50, 10, 18);
      g.fillStyle = '#e8746a'; g.beginPath(); g.ellipse(x, 116, 24, 6, 0, 0, Math.PI * 2); g.fill();
    }
    g.lineWidth = 10;
    for (let i = 0; i <= windows; i++) {
      const x = step * i + step / 2;
      g.beginPath(); g.moveTo(x - step / 2 + 10, h - 10); g.lineTo(x, h * 0.5 + 6); g.lineTo(x + step / 2 - 10, h - 10); g.stroke();
    }
  });
}

// 나무 판자
export function planks(seed = 13) {
  const r = rng(seed);
  return make(128, 128, (g, w, h) => {
    for (let y = 0; y < 8; y++) {
      g.fillStyle = shade('#a2563a', (r() - 0.5) * 0.08);
      g.fillRect(0, y * 16, w, 15);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y * 16 + 15, w, 1);
    }
  });
}

// 흐르는 물 무늬
export function waterTex() {
  const r = rng(21);
  return make(256, 256, (g, w, h) => {
    g.fillStyle = '#3f9ec4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(220,245,255,0.55)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      const x = r() * w, y = r() * h, l = 10 + r() * 30;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 4, x + l, y); g.stroke();
    }
  });
}

// 폭포 줄기
export function fallTex() {
  const r = rng(31);
  return make(128, 256, (g, w, h) => {
    g.fillStyle = '#bfe7f5'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = ['rgba(255,255,255,0.8)', 'rgba(120,190,220,0.6)'][i % 2];
      g.fillRect(r() * w, r() * h, 3 + r() * 5, 30 + r() * 80);
    }
  });
}

// 하늘 배경
export function skyTex() {
  const t = make(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#6fb6e0');
    gr.addColorStop(0.6, '#bfe2f2');
    gr.addColorStop(1, '#fbf3e4');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
