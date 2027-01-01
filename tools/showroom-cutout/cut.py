# Usage: pip install "rembg[cpu]" pillow ; python tools/showroom-cutout/cut.py assets/images/showroom assets/images/showroom/cutout
import sys, glob, os
from rembg import remove, new_session
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
ses = new_session("isnet-general-use")
for f in sorted(glob.glob(os.path.join(src, "*.jpg"))):
    n = os.path.splitext(os.path.basename(f))[0]
    im = Image.open(f).convert("RGB")
    out = remove(im, session=ses, alpha_matting=False)
    bb = out.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    if bb: out = out.crop(bb)
    out.save(os.path.join(dst, n + ".webp"), "WEBP", quality=88, method=6)
    print(n, out.size, os.path.getsize(os.path.join(dst, n + ".webp")))
