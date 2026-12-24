"""Cut Kamel out of the original photo: python3 src/cutout.py photo.jpeg mask.png
Edges are solved with closed-form matting; warm ear light and the green lens glare are toned down."""
import sys, cv2, numpy as np
from pymatting import estimate_alpha_cf, estimate_foreground_ml
im = cv2.cvtColor(cv2.resize(cv2.imread(sys.argv[1]), (1300, 1300), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB) / 255.
m = cv2.resize(cv2.imread(sys.argv[2], 0), (1300, 1300), interpolation=cv2.INTER_CUBIC) > 127
m = m.astype(np.uint8)
k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
pad = cv2.copyMakeBorder(m, 40, 40, 40, 40, cv2.BORDER_REPLICATE)
inner = cv2.erode(pad, k(23))[40:-40, 40:-40]; outer = cv2.dilate(pad, k(25))[40:-40, 40:-40]
tri = np.where(inner == 1, 1., np.where(outer == 0, 0., .5))
a = estimate_alpha_cf(im, tri)
f = estimate_foreground_ml(im, a)
a = np.clip((a - .1) / .84, 0, 1)
def soft(cx, cy, rx, ry, blur):
    z = np.zeros((1300, 1300), np.float32); cv2.ellipse(z, (cx, cy), (rx, ry), 0, 0, 360, 1, -1)
    return cv2.GaussianBlur(z, (0, 0), blur)[..., None]
f = np.clip(f, 0, 1).astype(np.float32)
hsv = cv2.cvtColor(f, cv2.COLOR_RGB2HSV)
ears = np.clip(soft(305, 565, 42, 125, 9) + soft(932, 545, 36, 120, 9), 0, 1)[..., 0]
h, s, v = cv2.split(hsv)
hot = ears * np.clip((s - .5) / .15, 0, 1)            # only the glowing parts
h2 = np.where(h > 180, h, h + (19 - h) * .75 * hot); s2 = s * (1 - .36 * hot); v2 = v * (1 - .16 * hot)
lens = np.clip(soft(520, 430, 100, 75, 10) + soft(775, 430, 100, 75, 10), 0, 1)[..., 0]
green = lens * ((h2 > 70) & (h2 < 200))
s2 = s2 * (1 - .85 * cv2.GaussianBlur(green.astype(np.float32), (0, 0), 2))
rim = (a < .97).astype(np.float32) * (np.arange(1300)[:, None] < 620)   # warm backlight fringe in the hair
s2 = s2 * (1 - .7 * cv2.GaussianBlur(rim.astype(np.float32), (0, 0), 2)); v2 = v2 * (1 - .25 * rim)
f = cv2.cvtColor(cv2.merge([h2.astype(np.float32), s2.astype(np.float32), v2.astype(np.float32)]), cv2.COLOR_HSV2RGB)
from PIL import Image
o = Image.fromarray((np.dstack([np.clip(f, 0, 1), a]) * 255).astype(np.uint8), 'RGBA')
o.save('assets/kamel-cutout.webp', quality=84, method=6); o.resize((760, 760), Image.LANCZOS).save('assets/kamel-cutout-760.webp', quality=82, method=6)
