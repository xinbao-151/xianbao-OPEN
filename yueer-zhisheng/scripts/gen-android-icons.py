from PIL import Image, ImageDraw
from pathlib import Path

root = Path(__file__).resolve().parent.parent
src = Image.open(root / 'build' / 'icon.png').convert('RGBA')
res = root / 'android' / 'app' / 'src' / 'main' / 'res'
sizes = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
foreground_sizes = {'mdpi': 108, 'hdpi': 162, 'xhdpi': 216, 'xxhdpi': 324, 'xxxhdpi': 432}
for density, size in sizes.items():
    folder = res / f'mipmap-{density}'
    folder.mkdir(parents=True, exist_ok=True)
    icon = src.resize((size, size), Image.LANCZOS)
    icon.save(folder / 'ic_launcher.png')
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    round_icon = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    round_icon.paste(icon, (0, 0), mask)
    round_icon.save(folder / 'ic_launcher_round.png')
    fg_size = foreground_sizes[density]
    inner = int(fg_size * 0.66)
    foreground = Image.new('RGBA', (fg_size, fg_size), (0, 0, 0, 0))
    artwork = src.resize((inner, inner), Image.LANCZOS)
    foreground.paste(artwork, ((fg_size - inner) // 2, (fg_size - inner) // 2), artwork)
    foreground.save(folder / 'ic_launcher_foreground.png')
print('android icons generated')
