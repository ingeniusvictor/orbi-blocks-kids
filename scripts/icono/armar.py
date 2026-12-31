# @license SPDX-License-Identifier: Apache-2.0
# Pone el fondo al dibujo de dibujar.py y escribe el ícono en todas sus medidas (web, app y Google Play).
#   python3 scripts/icono/armar.py capa.png [carpeta_para_google_play]
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
N = 1536  # el dibujo trae un margen: el ícono cuadrado es el centro, de 1024
TOP, MIDDLE, BOTTOM, GLOW = '#2b1fb0', '#7a2cff', '#ff4fb0', '#ff9ad5'  # el cielo de la portada

def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

def background():
    y, x = np.mgrid[0:N, 0:N] / N
    t = np.clip((y - .1) / .8, 0, 1)[..., None]
    c = np.where(t < .5, rgb(TOP) * (1 - t * 2) + rgb(MIDDLE) * t * 2, rgb(MIDDLE) * (2 - t * 2) + rgb(BOTTOM) * (t * 2 - 1))
    dx, dy = x - .5, y - .47
    r = np.hypot(dx, dy)
    rays = np.clip(np.sin(np.arctan2(dy, dx) * 14 + .4) * r * N / 6 + .5, 0, 1)
    c = c + (255 - c) * (rays * np.clip(.24 - .16 * r, 0, 1))[..., None]
    g = np.exp(-(r / .26) ** 2)[..., None] * .55
    return Image.fromarray(np.clip(c * (1 - g) + rgb(GLOW) * g, 0, 255).astype('uint8')).convert('RGBA')

def foreground(path):
    drawing = Image.open(path).convert('RGBA').resize((N, N), Image.LANCZOS)
    alpha = drawing.getchannel('A')
    drawing = ImageEnhance.Brightness(ImageEnhance.Color(drawing.convert('RGB')).enhance(1.14)).enhance(1.06)
    drawing.putalpha(alpha)
    soft = alpha.filter(ImageFilter.GaussianBlur(20))
    layer = Image.new('RGBA', (N, N))
    for color, strength, down in (((255, 255, 255), .3, 0), ((18, 10, 90), .55, 16)):
        shade = Image.new('RGBA', (N, N), color + (0,))
        shade.putalpha(soft.point(lambda v: int(v * strength)))
        layer.alpha_composite(shade, (0, down))
    layer.alpha_composite(drawing)
    return layer

def rounded(image, part):
    n = image.width
    mask = Image.new('L', (n * 4, n * 4))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), n * 4 * part, fill=255)
    out = image.convert('RGBA')
    out.putalpha(mask.resize((n, n), Image.LANCZOS))
    return out

def scaled(layer, part):
    small = layer.resize((round(N * part),) * 2, Image.LANCZOS)
    out = Image.new('RGBA', (N, N))
    out.alpha_composite(small, ((N - small.width) // 2,) * 2)
    return out

def save(image, path, size, **options):
    path = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    image.resize((size, size), Image.LANCZOS).save(path, **options)

if __name__ == '__main__':
    back, front = background(), foreground(sys.argv[1])
    whole = back.copy()
    whole.alpha_composite(front)
    square = whole.crop((N // 6, N // 6, N - N // 6, N - N // 6)).convert('RGB')
    # Web: normal, y con aire alrededor para los sistemas que lo recortan en círculo
    for size in (192, 512): save(rounded(square, .2), f'public/icono-{size}.png', size, optimize=True)
    maskable = back.copy()
    maskable.alpha_composite(scaled(front, .92))
    save(maskable.crop((160, 160, N - 160, N - 160)).convert('RGB'), 'public/icono-512-adaptable.png', 512, optimize=True)
    # App: Android 8 o posterior mueve y recorta dos capas; los anteriores usan una imagen
    res = 'android/res/drawable-xxxhdpi'
    save(back.convert('RGB'), f'{res}/icon_bg.webp', 432, quality=90)
    save(scaled(front, .92), f'{res}/icon_fg.webp', 432, quality=92)
    save(rounded(square, .2), f'{res}/icon.png', 192, optimize=True)
    save(rounded(square, .2), 'android/res/drawable-xxhdpi/logo.webp', 540, quality=90)
    if len(sys.argv) > 2:
        os.makedirs(sys.argv[2], exist_ok=True)
        square.resize((512, 512), Image.LANCZOS).save(os.path.join(sys.argv[2], 'ORBI_Blocks_Kids_icono_512.png'), optimize=True)
        square.save(os.path.join(sys.argv[2], 'ORBI_Blocks_Kids_icono_1024.png'), optimize=True)
