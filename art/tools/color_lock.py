# 사용법: python3 art/tools/color_lock.py <참고그림> <입력> <출력>
# AI가 만든 그림의 채도와 밝기를 참고 그림에 맞춰 물빠진 수채화 색감으로 고정한다.
# Watercolor color-lock: match saturation and luminance stats of the reference
import sys, numpy as np
from PIL import Image
def arr(im): return np.asarray(im.convert('RGBA')).astype(float)
def mask(a): return (a[...,3]>200) & ~((a[...,:3]>235).all(-1))
def luma(a): return a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
def sat(a):
    mx=a[...,:3].max(-1); mn=a[...,:3].min(-1); return (mx-mn)/np.maximum(mx,1)
ref=arr(Image.open(sys.argv[1])); src=arr(Image.open(sys.argv[2]))
mr=mask(ref); ms=mask(src)
k=sat(ref)[mr].mean()/sat(src)[ms].mean()
Ls=luma(src); g=Ls[...,None]
rgb=g+(src[...,:3]-g)*k
L2=luma(rgb); lr=luma(ref)[mr]
rgb=(rgb-L2[...,None]) + (((L2-L2[ms].mean())/L2[ms].std())*lr.std()+lr.mean())[...,None]
rgb=rgb*0.93+16
out=np.concatenate([np.clip(rgb,0,255),src[...,3:]],-1).astype(np.uint8)
Image.fromarray(out,'RGBA').save(sys.argv[3]); print('sat scale',round(k,3))
