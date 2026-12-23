import sys
import numpy as np
from PIL import Image, ImageFilter
gen = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.int16)
inp = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(np.int16)
H = inp.shape[0]
# find vertical offset (and check scale) using the unchanged lower-right region
best = None
for dy in range(0, gen.shape[0]-H+1):
    for dx in range(-6, 7):
        g = np.roll(gen[dy:dy+H], dx, axis=1)
        d = np.abs(g[700:1000, 500:820] - inp[700:1000, 500:820]).mean()
        if best is None or d < best[0]: best = (d, dy, dx)
print('best diff, dy, dx', best)
_, dy, dx = best
g = np.roll(gen[dy:dy+H], dx, axis=1).astype(np.float32)
r, gr, b = g[..., 0], g[..., 1], g[..., 2]
# magenta-ness: how far green sits below min(r,b)
key = np.clip((np.minimum(r, b) - gr) / 255.0, 0, 1)
alpha = np.clip((0.55 - key) / 0.35, 0, 1)   # key>=0.55 -> 0, key<=0.2 -> 1
# despill on semi-transparent pixels: pull r,b toward green
spill = np.clip(np.minimum(r, b) - gr, 0, None) * (alpha < 1)
out = g.copy()
out[..., 0] = r - spill * (r >= b) - np.minimum(spill, np.clip(r - gr, 0, None)) * (r < b)
out[..., 2] = b - spill * (b >= r) - np.minimum(spill, np.clip(b - gr, 0, None)) * (b < r)
a = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
rgba = np.dstack([np.clip(out, 0, 255).astype(np.uint8), np.asarray(a)])
Image.fromarray(rgba, 'RGBA').save(sys.argv[3])
print('alpha coverage', (np.asarray(a) > 128).mean())
