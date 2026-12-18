// 블록 그림 한 장에 폭포와 강물 움직임을 입히는 재질
import * as THREE from 'three';

// 그림 속 위치(픽셀, 880x1168 기준): 폭포 두 줄기와 물 영역
export const BLOCK_ANIM = {
  fall1: [612, 362, 637, 512],
  fall2: [679, 382, 707, 548],
  water: [470, 468, 845, 935],
};

// 그림 파일이 2배 해상도여도 위치 계산은 항상 이 기준 크기로 한다
export const BLOCK_SIZE = { w: 880, h: 1168 };

// 그림을 선명하게 보여주기 위한 설정 (축소 시 뭉개짐 줄이기)
export function prepareBlockTexture(tex, renderer) {
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.needsUpdate = true;
  return tex;
}

export function makeBlockMaterial(tex, anim = BLOCK_ANIM) {
  const W = BLOCK_SIZE.w, H = BLOCK_SIZE.h;
  return new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    uniforms: {
      map: { value: tex },
      size: { value: new THREE.Vector2(W, H) },
      time: { value: 0 },
      amount: { value: 1 },
      highlight: { value: 0 },
      fall1: { value: new THREE.Vector4(...anim.fall1) },
      fall2: { value: new THREE.Vector4(...anim.fall2) },
      water: { value: new THREE.Vector4(...anim.water) },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec2 size; uniform float time; uniform float amount; uniform float highlight;
      uniform vec4 fall1; uniform vec4 fall2; uniform vec4 water;
      varying vec2 vUv;
      // -0.6: 축소해서 볼 때 한 단계 더 선명한 그림을 쓰도록 하는 값
      vec4 px(vec2 p){ return texture2D(map, vec2(p.x / size.x, 1. - p.y / size.y), -0.6); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      bool inR(vec2 p, vec4 r){ return p.x > r.x && p.x < r.z && p.y > r.y && p.y < r.w; }
      bool isWater(vec3 c){ c *= 255.; return (c.b - c.r > 38. && c.b > 90.) || (c.r > 195. && c.g > 210. && c.b > 210.); }
      bool isFall(vec3 c){ c *= 255.; return c.b >= c.r && (c.r + c.g + c.b) > 330.; }
      vec4 flowFall(vec2 p, vec4 r, vec4 base){
        float h = r.w - r.y;
        float ph1 = fract(time * .6), ph2 = fract(time * .6 + .5);
        vec4 a = px(vec2(p.x, r.y + mod(p.y - r.y - ph1 * 60., h)));
        vec4 b = px(vec2(p.x, r.y + mod(p.y - r.y - ph2 * 60., h)));
        vec4 s = mix(a, b, abs(ph1 - .5) * 2.);
        if (!isFall(s.rgb)) s = base;
        s.rgb += (noise(vec2(p.x * .35, (p.y - time * 90.) * .04)) - .5) * .18;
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
            col.rgb += smoothstep(.72, .9, noise(vec2(p.x * .045 + time * .35, p.y * .12 - time * .2))) * .22;
          }
        }
        col.rgb += highlight * .12;
        gl_FragColor = col;
      }`,
  });
}
