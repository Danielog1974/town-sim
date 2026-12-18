// 원본 그림 한 장 위에 폭포와 강물 움직임만 입히는 테스트
import * as THREE from 'three';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const tex = await new THREE.TextureLoader().loadAsync('/assets/hd/diorama-block.webp');
tex.magFilter = THREE.LinearFilter;
tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
const W = 880, H = 1168; // 위치 계산 기준 크기 (그림 파일은 2배 해상도)

// 그림 속 위치(픽셀): 폭포 두 줄기와 물이 있는 영역
const mat = new THREE.ShaderMaterial({
  transparent: true,
  uniforms: {
    map: { value: tex },
    size: { value: new THREE.Vector2(W, H) },
    time: { value: 0 },
    amount: { value: 1 },
    fall1: { value: new THREE.Vector4(612, 362, 637, 512) },
    fall2: { value: new THREE.Vector4(679, 382, 707, 548) },
    water: { value: new THREE.Vector4(470, 468, 845, 935) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `
    uniform sampler2D map; uniform vec2 size; uniform float time; uniform float amount;
    uniform vec4 fall1; uniform vec4 fall2; uniform vec4 water;
    varying vec2 vUv;
    vec4 px(vec2 p){ return texture2D(map, vec2(p.x / size.x, 1. - p.y / size.y)); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    bool inR(vec2 p, vec4 r){ return p.x > r.x && p.x < r.z && p.y > r.y && p.y < r.w; }
    bool isWater(vec3 c){ c *= 255.; return (c.b - c.r > 38. && c.b > 90.) || (c.r > 195. && c.g > 210. && c.b > 210.); }
    bool isFall(vec3 c){ c *= 255.; return c.b >= c.r && (c.r + c.g + c.b) > 330.; }

    vec4 flowFall(vec2 p, vec4 r, vec4 base){
      float h = r.w - r.y; float t = time * 90.;
      float ph1 = fract(time * .6), ph2 = fract(time * .6 + .5);
      vec2 q1 = vec2(p.x, r.y + mod(p.y - r.y - ph1 * 60., h));
      vec2 q2 = vec2(p.x, r.y + mod(p.y - r.y - ph2 * 60., h));
      vec4 a = px(q1), b = px(q2);
      float w = abs(ph1 - .5) * 2.;
      vec4 s = mix(a, b, w);
      if (!isFall(s.rgb)) s = base;
      float streak = noise(vec2(p.x * .35, (p.y - t) * .04));
      s.rgb += (streak - .5) * .18;
      return s;
    }

    void main(){
      vec2 p = vec2(vUv.x * size.x, (1. - vUv.y) * size.y);
      vec4 base = px(p);
      vec4 col = base;
      if (amount > .5) {
        if ((inR(p, fall1) || inR(p, fall2)) && isFall(base.rgb)) {
          col = flowFall(p, inR(p, fall1) ? fall1 : fall2, base);
        } else if (inR(p, water) && isWater(base.rgb)) {
          vec2 off = vec2(sin(p.y * .09 + time * 2.2) * 1.6, cos(p.x * .07 + time * 1.7) * .9);
          vec4 s = px(p + off);
          if (isWater(s.rgb)) col = s;
          float n = noise(vec2(p.x * .045 + time * .35, p.y * .12 - time * .2));
          col.rgb += smoothstep(.72, .9, n) * .22;
        }
      }
      gl_FragColor = col;
    }`,
});
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
scene.add(quad);

function resize() {
  // 그림 비율을 지키며 화면에 맞추기
  const vw = window.innerWidth, vh = window.innerHeight;
  const s = Math.min(vw / W, vh / H) * 0.95;
  const w = Math.round(W * s), h = Math.round(H * s);
  renderer.setSize(w, h);
  renderer.domElement.style.margin = `${Math.round((vh - h) / 2)}px auto 0`;
}
resize();
window.addEventListener('resize', resize);
document.getElementById('on').addEventListener('change', (e) => { mat.uniforms.amount.value = e.target.checked ? 1 : 0; });

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  mat.uniforms.time.value = clock.getElapsedTime();
  renderer.render(scene, camera);
});
