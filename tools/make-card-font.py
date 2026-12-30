"""Make src/theme/fonts/card.ttf, the font the social preview image is drawn with.

    python3 make-card-font.py in.woff2 out.ttf wght=700 [wdth=112]

sharp cannot read woff2 and falls back to a system font without a word, so the card
uses a static .ttf whose family is always "Card": a missing font is then obvious.
Needs: pip install fonttools brotli
"""

import sys

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

source, target, *axes = sys.argv[1:]
font = TTFont(source)
wanted = {k: float(v) for k, v in (a.split("=") for a in axes)}
for axis in font["fvar"].axes:
    wanted.setdefault(axis.axisTag, axis.defaultValue)
font = instancer.instantiateVariableFont(font, wanted)
font.flavor = None
names = font["name"]
names.names = [n for n in names.names if n.nameID in (0, 13, 14)]
for name_id, value in ((1, "Card"), (2, "Regular"), (4, "Card"), (6, "Card-Regular")):
    names.setName(value, name_id, 3, 1, 0x409)
font["OS/2"].usWeightClass = 400
font["OS/2"].fsSelection = 0x40
font["head"].macStyle = 0
font.save(target)
