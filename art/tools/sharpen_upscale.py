# 블록 그림을 선명하게 만드는 도구 (무료, 크레딧 사용 없음)
# 사용법: python3 art/tools/sharpen_upscale.py <입력.png> <출력.webp> [--undo-soften]
#   1) (--undo-soften) 예전 표준 보정 B의 "부드럽게" 단계를 되돌린다
#   2) 무료 공개 확대 모델(Real-ESRGAN anime 6B)로 4배 확대 후 2배 크기로 줄여 선을 또렷하게 한다
#   3) 색은 입력 그림의 색 분포에 다시 맞춘다 (승인된 물빠진 수채화 색감 유지)
# 준비: pip install torch spandrel scipy pillow
#       모델 파일: https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.2.4/RealESRGAN_x4plus_anime_6B.pth
#       → 환경변수 SR_MODEL 로 경로 지정 (기본: ./RealESRGAN_x4plus_anime_6B.pth)
import os, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(__file__))
import color_lock as cl


def undo_soften(rgba, mix=0.45, radius=1.0, steps=40):
    # 보정 B의 부드럽게(원본 55% + 흐린 그림 45%)를 반복 계산으로 되돌린다
    y = rgba[..., :3].astype(float)
    x = y.copy()
    for _ in range(steps):
        g = np.asarray(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))).astype(float)
        x += 0.6 * (y - (x * (1 - mix) + g * mix))
    out = rgba.astype(float).copy()
    out[..., :3] = np.clip(x, 0, 255)
    return out.round().astype(np.uint8)


def upscale(rgba, model_path, tile=384, pad=16):
    import torch
    from scipy import ndimage
    from spandrel import ModelLoader
    model = ModelLoader().load_from_file(model_path).eval()
    s = model.scale

    def run(img):
        h, w, _ = img.shape
        out = np.zeros((h * s, w * s, 3), np.float32)
        for y in range(0, h, tile):
            for x in range(0, w, tile):
                y0, x0 = max(y - pad, 0), max(x - pad, 0)
                y1, x1 = min(y + tile + pad, h), min(x + tile + pad, w)
                t = torch.from_numpy(np.ascontiguousarray(img[y0:y1, x0:x1])).permute(2, 0, 1)[None]
                with torch.no_grad():
                    o = model(t)[0].permute(1, 2, 0).clamp(0, 1).numpy()
                ye, xe = min(y + tile, h), min(x + tile, w)
                out[y * s:ye * s, x * s:xe * s] = o[(y - y0) * s:(ye - y0) * s, (x - x0) * s:(xe - x0) * s]
        return out

    f = rgba.astype(np.float32) / 255
    # 투명한 곳은 가장 가까운 그림 색으로 채워서 가장자리에 어두운 테두리가 생기지 않게 한다
    idx = ndimage.distance_transform_edt(~(f[..., 3] > 8 / 255), return_distances=False, return_indices=True)
    rgb = run(f[..., :3][idx[0], idx[1]])
    alpha = run(np.repeat(f[..., 3:4], 3, 2)).mean(-1)
    out = np.dstack([rgb, alpha])
    out[alpha < 0.02] = 0
    return Image.fromarray((out * 255).round().astype(np.uint8), 'RGBA')


def main(src, dst, undo=False):
    rgba = np.asarray(Image.open(src).convert('RGBA'))
    if undo:
        rgba = undo_soften(rgba)
    big = upscale(rgba, os.environ.get('SR_MODEL', 'RealESRGAN_x4plus_anime_6B.pth'))
    big = big.resize((rgba.shape[1] * 2, rgba.shape[0] * 2), Image.LANCZOS)
    with tempfile.TemporaryDirectory() as d:
        a, b = os.path.join(d, 'a.png'), os.path.join(d, 'b.png')
        big.save(a)
        cl.color_lock(src, a, b, soft_mix=0.0)  # 색만 맞추고 부드럽게는 하지 않는다
        Image.open(b).save(dst, quality=95, method=6)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], '--undo-soften' in sys.argv)
