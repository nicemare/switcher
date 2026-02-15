from PIL import Image, ImageDraw

def create_icon(size, filename):
    img = Image.new('RGB', (size, size), color=(73, 109, 137))
    d = ImageDraw.Draw(img)
    d.text((size/4, size/4), "IS", fill=(255, 255, 0))
    img.save(filename)

sizes = [16, 48, 128]
for size in sizes:
    create_icon(size, f"e:/ext/identity-sweeper/icons/icon{size}.png")
