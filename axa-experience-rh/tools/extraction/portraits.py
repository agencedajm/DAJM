import cv2, numpy as np, sys, os, imagehash
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
cap = cv2.VideoCapture(src)
fps = cap.get(cv2.CAP_PROP_FPS)
n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
cands = []
step = int(round(fps/2))
for fi in range(0, n, step):
    cap.set(cv2.CAP_PROP_POS_FRAMES, fi)
    ok, fr = cap.read()
    if not ok: break
    t = fi/fps
    g = cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY)
    gb = cv2.medianBlur(g, 5)
    cs = cv2.HoughCircles(gb, cv2.HOUGH_GRADIENT, dp=1.2, minDist=60, param1=120, param2=38, minRadius=34, maxRadius=110)
    if cs is None: continue
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
    for x, y, r in np.round(cs[0]).astype(int):
        if x-r < 0 or y-r < 0 or x+r >= fr.shape[1] or y+r >= fr.shape[0]: continue
        mask = np.zeros(g.shape, np.uint8); cv2.circle(mask, (x, y), int(r*0.85), 255, -1)
        sat = hsv[..., 1][mask > 0].mean()
        std = g[mask > 0].std()
        if sat > 40 or std < 28: continue
        crop = fr[y-r:y+r, x-r:x+r]
        sharp = cv2.Laplacian(cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var()
        cands.append(dict(t=t, x=x, y=y, r=r, crop=crop, sharp=sharp))
print('candidates', len(cands))
groups = []
for c in cands:
    im = Image.fromarray(cv2.cvtColor(cv2.resize(c['crop'], (64, 64)), cv2.COLOR_BGR2RGB))
    c['h'] = imagehash.phash(im)
    for gp in groups:
        if gp['h'] - c['h'] <= 14:
            gp['items'].append(c)
            break
    else:
        groups.append(dict(h=c['h'], items=[c]))
print('groups', len(groups))
for i, gp in enumerate(groups):
    best = max(gp['items'], key=lambda c: c['r']*1000 + min(c['sharp'], 999))
    ts = sorted(set(round(c['t']) for c in gp['items']))
    cv2.imwrite(f"{out}/p{i:03d}_t{int(best['t'])}_r{best['r']}_n{len(gp['items'])}.png", cv2.resize(best['crop'], (220, 220), interpolation=cv2.INTER_LANCZOS4))
    print(i, 'n', len(gp['items']), 'r', best['r'], 'times', ts[:12])
