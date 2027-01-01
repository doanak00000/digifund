# Usage: python tools/showroom-cutout/cut_gemini.py  (cuts every PNG in assets/images/showroom/gemini -> cutout-gemini/*.webp)
import glob, os
from rembg import remove, new_session
from PIL import Image
src, dst = "assets/images/showroom/gemini", "assets/images/showroom/cutout-gemini"
ses = new_session("isnet-general-use")
for f in sorted(glob.glob(os.path.join(src, "*.png"))):
    n = os.path.splitext(os.path.basename(f))[0]
    out = remove(Image.open(f).convert("RGB"), session=ses)
    bb = out.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    if bb: out = out.crop(bb)
    out.thumbnail((640, 640))
    out.save(os.path.join(dst, n + ".webp"), "WEBP", quality=90, method=6)
    print(n, out.size, os.path.getsize(os.path.join(dst, n + ".webp")))
