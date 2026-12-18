# 사용법: python3 art/tools/color_lock.py <참고그림> <입력> <출력>
# 표준 보정 "B" (2026-12-12 확정):
#  1) 입력 그림의 색 분포(R,G,B 각각)를 참고 그림의 색 분포에 그대로 맞춘다 (히스토그램 매칭)
#  2) 선과 경계를 살짝 부드럽게 해서 원본의 물빠진 수채화 느낌을 낸다
# 투명 배경은 그대로 유지한다.
import sys
import numpy as np
from PIL import Image, ImageFilter

SOFT_RADIUS = 1.0   # 부드럽게 하는 정도
SOFT_MIX = 0.45     # 부드러운 버전을 섞는 비율


def load(path):
    return np.asarray(Image.open(path).convert('RGBA')).astype(float)


def content_mask(a):
    # 불투명하고 흰 배경이 아닌 픽셀만 색 분포 계산에 사용
    return (a[..., 3] > 200) & ~((a[..., :3] > 235).all(-1))


def match_channel(src, ref):
    sv, sc = np.unique(src.round(), return_counts=True)
    rv, rc = np.unique(ref.round(), return_counts=True)
    sq = np.cumsum(sc) / src.size
    rq = np.cumsum(rc) / ref.size
    return np.interp(np.arange(256), sv, np.interp(sq, rq, rv))


def color_lock(ref_path, in_path, out_path, soft_mix=None):
    # soft_mix=0 이면 색만 맞추고 선은 그대로 둔다 (선명한 2배 그림용)
    soft_mix = SOFT_MIX if soft_mix is None else soft_mix
    ref, src = load(ref_path), load(in_path)
    mr, ms = content_mask(ref), content_mask(src)
    out = src.copy()
    for c in range(3):
        lut = match_channel(src[..., c][ms], ref[..., c][mr])
        out[..., c] = lut[np.clip(src[..., c].round().astype(int), 0, 255)]
    rgb = Image.fromarray(np.clip(out[..., :3], 0, 255).astype(np.uint8))
    blur = np.asarray(rgb.filter(ImageFilter.GaussianBlur(SOFT_RADIUS))).astype(float)
    out[..., :3] = out[..., :3] * (1 - soft_mix) + blur * soft_mix
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA').save(out_path)


if __name__ == '__main__':
    color_lock(*sys.argv[1:4])
