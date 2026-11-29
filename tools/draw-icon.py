# Draws the three app icons: python3 tools/draw-icon.py <folder>  (needs numpy and opencv-python)
# The My Writershelf icon: a page with four lines and a quill with two clean V notches, drawn at 4× and shrunk.
import cv2, numpy as np, sys
S = 4
# the feather's outline (in icon-512 units), traced from the first icon
OUTLINE = [[457.3900146484375, 98.16999816894531], [453.5, 95.94000244140625], [449.5, 94.83000183105469], [441.5, 95.16999816894531], [430.5, 98.05999755859375], [416.5, 104.94000244140625], [402.5, 114.72000122070312], [389.5, 125.5], [375.1700134277344, 139.1699981689453], [360.7200012207031, 155.5], [354.5, 164.38999938964844], [348.5, 171.5], [336.3900146484375, 189.5], [326.6099853515625, 207.5], [319.1700134277344, 224.5], [314.8299865722656, 237.5], [312.5, 251.5], [312.5, 258.5], [313.5, 265.5], [315.2799987792969, 269.5], [318.5, 273.1700134277344], [322.5, 275.94000244140625], [326.5, 277.6099853515625], [334.5, 277.7200012207031], [341.5, 276.3900146484375], [345.5, 275.05999755859375], [359.5, 267.94000244140625], [372.5, 259.1700134277344], [387.6099853515625, 247.05999755859375], [400.5, 234.5], [414.2799987792969, 219.5], [426.5, 203.5], [441.1700134277344, 181.5], [450.2799987792969, 164.5], [456.1700134277344, 151.5], [461.5, 136.5], [462.94000244140625, 129.5], [464.5, 116.5], [463.94000244140625, 111.5], [462.05999755859375, 104.5], [460.5, 101.5]]
BG, PAGE, LINE = (23,17,13), (243,230,200), (176,141,91)
FEATHER, SHAFT, NIB = (255,198,107), (138,90,30), (60,38,26)

def icon(size, k, glow=1.0):
    N = size * S
    f = size / 512 * S  # icon-512 units → pixels here
    c = 256
    P = lambda x, y: ((c + (x - c) * k) * f, (c + (y - c) * k) * f)  # the art, scaled k about the middle
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    img = np.empty((N, N, 3), np.float32); img[:] = BG
    r = np.hypot(xx - c*f, yy - c*f) / f
    img += glow * np.array([152, 120, 60], np.float32) * np.exp(-(r / 98) ** 2)[..., None]  # the warm glow behind
    def mask(draw):
        m = np.zeros((N, N), np.uint8); draw(m); return m.astype(np.float32)
    poly = lambda pts: (lambda m: cv2.fillPoly(m, [np.array([P(*p) for p in pts], np.float32).round().astype(np.int32)], 1))
    def shadow(m, dx, dy, blur, a):
        sh = cv2.GaussianBlur(np.roll(m, (int(dy*f*k), int(dx*f*k)), (0, 1)), (0, 0), blur * f * k)
        img[:] *= (1 - a * sh)[..., None]
    def paint(m, col):
        img[:] = img * (1 - m[..., None]) + np.array(col, np.float32) * m[..., None]
    # the page: a rounded rectangle turned 7° to the left
    pc, (pw, ph), ang, rad = (219.78, 259.72), (249.5, 319.5), -7.0, 13
    def page(m):
        rr = np.zeros((N, N), np.uint8)
        w, h = pw * f * k, ph * f * k; R = rad * f * k
        cx, cy = P(*pc)
        box = np.zeros((int(h) + 4, int(w) + 4), np.uint8)
        cv2.rectangle(box, (int(R), 0), (int(w - R), int(h)), 1, -1); cv2.rectangle(box, (0, int(R)), (int(w), int(h - R)), 1, -1)
        for x, y in [(R, R), (w - R, R), (R, h - R), (w - R, h - R)]: cv2.circle(box, (int(x), int(y)), int(R), 1, -1)
        M = cv2.getRotationMatrix2D((w / 2, h / 2), -ang, 1); M[0, 2] += cx - w / 2; M[1, 2] += cy - h / 2
        m[:] = cv2.warpAffine(box, M, (N, N), flags=cv2.INTER_NEAREST)
    pm = mask(page)
    shadow(pm, 0, 7, 9, 0.55)
    paint(pm, PAGE)
    # its lines: centre, length (round ends included), 10.7 thick, turned with the page
    t = np.radians(ang); ux, uy = np.cos(t), np.sin(t)
    for (lx, ly), ln in [((206.46, 171.18), 174.5), ((202.0, 217.06), 153.5), ((219.96, 260.21), 179.5), ((190.83, 309.11), 109.0)]:
        h = (ln - 10.7) / 2
        a, b = P(lx - ux * h, ly - uy * h), P(lx + ux * h, ly + uy * h)
        paint(mask(lambda m: cv2.line(m, tuple(np.round(a).astype(int)), tuple(np.round(b).astype(int)), 1, max(1, int(round(10.7 * f * k))), cv2.LINE_8)), LINE)
    # the quill: an oval feather with two V notches, its shaft and its nib
    def feather(m):
        cv2.fillPoly(m, [np.array([P(*p) for p in OUTLINE], np.float32).round().astype(np.int32)], 1)
        # each notch: the triangle from its tip to two corners on the edge, plus everything past the line between
        # those corners, so no sliver of the oval's edge is left across the notch
        for tip, a, b in [((339, 226), (354, 168), (333, 204)), ((384, 218), (433, 193), (405, 223))]:
            tip, a, b = np.array(tip, float), np.array(a, float), np.array(b, float)
            u = (b - a) / np.linalg.norm(b - a); out = np.array([-u[1], u[0]])
            if np.dot(tip - a, out) > 0: out = -out
            pts = [tip, a - u * 0.5, a - u * 0.5 + out * 12, b + u * 0.5 + out * 12, b + u * 0.5]
            cv2.fillPoly(m, [np.array([P(*p) for p in pts], np.float32).round().astype(np.int32)], 0)
    fm = mask(feather)
    d = np.array([0.6163, -0.7875]); n = np.array([0.7875, 0.6163])
    top, low = np.array([441.7, 116.7]), np.array([297.6, 302.2])
    sm = mask(poly([top + n * 5, top - n * 5, low - n * 5, low + n * 5]))
    tip = low - d * 44
    nm = mask(poly([low + n * 9.5, low - n * 9.5, tip]))
    shadow(np.maximum(np.maximum(fm, sm), nm), 5, 7, 7, 0.5)
    paint(fm, FEATHER); paint(sm, SHAFT); paint(nm, NIB)
    return cv2.resize(img, (size, size), interpolation=cv2.INTER_AREA)

for name, size, k, glow in [('icon-512', 512, 1.0, 1.0), ('icon-maskable-512', 512, 0.7376, 1.0), ('icon-192', 192, 1.0, 1.0)]:
    out = icon(size, k, glow)
    cv2.imwrite(sys.argv[1] + '/' + name + '.png', np.clip(out[..., ::-1], 0, 255).round().astype(np.uint8))
