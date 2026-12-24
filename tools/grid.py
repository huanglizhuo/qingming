"""Zoomed crop of the bridge segment with a pixel grid, for annotation. usage: grid.py u0 v0 u1 v1 zoom out"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
u0,v0,u1,v1=map(int,sys.argv[1:5]); z=float(sys.argv[5])
im=Image.open('/Users/lizhuo/owork/qingming/source/bridge.jpg').crop((u0,v0,u1,v1)).resize((int((u1-u0)*z),int((v1-v0)*z)),3)
im=ImageEnhance.Brightness(im).enhance(1.35); d=ImageDraw.Draw(im); F=ImageFont.load_default(15)
for u in range(-(-u0//50)*50,u1,50):
    d.line([((u-u0)*z,0),((u-u0)*z,im.height)],fill=(255,60,60) if u%100==0 else (120,150,190),width=1)
    if u%100==0: d.text(((u-u0)*z+2,1),str(u),fill=(255,255,0),font=F)
for v in range(-(-v0//50)*50,v1,50):
    d.line([(0,(v-v0)*z),(im.width,(v-v0)*z)],fill=(255,60,60) if v%100==0 else (120,150,190),width=1)
    if v%100==0: d.text((2,(v-v0)*z+1),str(v),fill=(255,255,0),font=F)
im.save(sys.argv[6],quality=90)
