# Offline artwork generator. Requires fontTools, Pillow, NumPy, and OpenCV.
# Fonts: DejaVu, Liberation, and GNU FreeFont. The Barber emblem uses the existing portfolio asset.
from pathlib import Path
import os
import json, math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from PIL import Image
import cv2
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
F=Path(os.environ.get('SIGN_FONT_ROOT','/usr/share/fonts/truetype'))
fonts={'sans':F/'dejavu/DejaVuSans-Bold.ttf','thin':F/'liberation/LiberationSans-Regular.ttf','condensed':F/'liberation/LiberationSansNarrow-Bold.ttf','italic':F/'freefont/FreeSerifBoldItalic.ttf','serif':F/'liberation/LiberationSerif-Bold.ttf','serifitalic':F/'liberation/LiberationSerif-Italic.ttf','mono':F/'dejavu/DejaVuSansMono-Bold.ttf','free':F/'freefont/FreeSansBold.ttf','slant':F/'liberation/LiberationSans-BoldItalic.ttf'}
cache={}
def text(word,font,rect,tracking=0):
    if font not in cache:cache[font]=TTFont(fonts[font])
    ft=cache[font];gs=ft.getGlyphSet();cmap=ft.getBestCmap();positions=[];advance=0
    for ch in word:
        name=cmap[ord(ch)];pen=BoundsPen(gs);gs[name].draw(TransformPen(pen,(1,0,0,1,advance,0)))
        if pen.bounds:positions.append((name,advance,pen.bounds))
        advance+=gs[name].width+tracking
    bounds=[min(p[2][0] for p in positions),min(p[2][1] for p in positions),max(p[2][2] for p in positions),max(p[2][3] for p in positions)]
    x,y,w,h=rect;scale=min(w/(bounds[2]-bounds[0]),h/(bounds[3]-bounds[1]));ox=x+(0 if x>=200 else (w-(bounds[2]-bounds[0])*scale)/2)-bounds[0]*scale;oy=y+(h-(bounds[3]-bounds[1])*scale)/2-bounds[1]*scale
    pen=SVGPathPen(gs,ntos=lambda v:f'{v:.2f}'.rstrip('0').rstrip('.'))
    for name,position,_ in positions:gs[name].draw(TransformPen(pen,(scale,0,0,scale,ox+position*scale,oy)))
    return pen.getCommands()
def rect(x,y,w,h):return f'M{x} {y}h{w}v{h}h{-w}Z'
def poly(points):return 'M'+'L'.join(f'{x} {y}' for x,y in points)+'Z'
def circle(x,y,r):return f'M{x-r} {y}a{r} {r} 0 1 0 {r*2} 0a{r} {r} 0 1 0 {-r*2} 0Z'
def ring(x,y,r,t):return circle(x,y,r)+circle(x,y,r-t)
def line(x,y,x2,y2,w):
 d=math.hypot(x2-x,y2-y);dx=(y2-y)*w/(2*d);dy=-(x2-x)*w/(2*d);return poly([(round(x+dx,2),round(y+dy,2)),(round(x2+dx,2),round(y2+dy,2)),(round(x2-dx,2),round(y2-dy,2)),(round(x-dx,2),round(y-dy,2))])
# Sign-specific graphic marks, designed for the in-game facades.
chart=''.join(rect(48+i*36,46,23,35+i*31) for i in range(4))
chain=ring(93,113,52,17)+ring(153,113,52,17)+rect(105,105,36,16)
pos=''.join(rect(x,y,37,37) for x in (61,113) for y in (72,124))
vent=''.join(poly([(42+i*37,53),(58+i*37,53),(102+i*37,168),(86+i*37,168)]) for i in range(4))
engineering=poly([(48,64),(48,156),(94,156),(94,139),(65,139),(65,81),(152,81),(152,116),(170,116),(170,64)])+poly([(92,105),(109,105),(109,139),(153,139),(153,156),(92,156)])
finance=''.join(rect(54+i*38,47,24,41+i*29) for i in range(3))+rect(43,38,125,9)
leaf='M68 48Q37 98 69 163Q128 168 153 179Q157 94 108 65Q95 52 68 48Z M77 59Q99 110 140 159L132 166Q91 123 69 63Z'
photo=rect(49,73,122,85)+rect(60,84,100,63)+ring(110,115,27,7)+rect(85,158,50,16)
tag=poly([(50,54),(50,152),(128,178),(177,130),(112,54)])+circle(122,145,12)
# Use the actual supplied gold emblem for Barber Brothers, simplified for clean extrusion.
source=ROOT/'public/images/barber/hero-logo.webp'
im=np.asarray(Image.open(source).convert('RGB'));mask=((im[:,:,0]>130)&(im[:,:,1]>100)&(im[:,:,0]>im[:,:,2]*1.12)).astype(np.uint8)*255
contours,hierarchy=cv2.findContours(mask,cv2.RETR_TREE,cv2.CHAIN_APPROX_SIMPLE);valid=[c for c in contours if cv2.contourArea(c)>18];pts=np.concatenate(valid,axis=0).reshape(-1,2);lo=pts.min(0);hi=pts.max(0);sc=min(170/(hi[0]-lo[0]),185/(hi[1]-lo[1]));barber=''
for c in valid:
 p=cv2.approxPolyDP(c,1.35,True).reshape(-1,2);barber+=poly([(round(37+(x-lo[0])*sc,2),round(22+(hi[1]-y)*sc,2)) for x,y in p])
# Each facade gets its own composition, material and LED tone rather than a shared template.
D={}
def add(id,path,front,light,back,plate='paint'):D[id]={'path':path,'face':front,'light':light,'back':back,'finish':plate}
add('nisigma-onchain',chart+text('NISIGMA','mono',(244,110,710,72),30)+text('ONCHAIN','thin',(249,34,640,50),135),'#263d49','#8ed9e8','#a8b6bb')
add('chainlogic',chain+text('ChainLogic','sans',(234,40,710,140),-20),'#243b4a','#76e5d6','#c1cbd0')
add('malera-pos',pos+text('malera','free',(220,42,506,145),-45)+text('POS','condensed',(755,72,200,86),110),'#28312f','#ffe0a1','#c2b89f')
add('duo-bar',text('DUO','serif',(100,50,570,154),85)+text('BAR','thin',(678,60,250,104),170)+rect(80,28,844,6),'#e5ca8e','#ffcb79','#483531','metal')
add('la-sicilia',text('La Sicilia','italic',(40,44,920,156),-45)+poly([(85,29),(875,29),(945,36),(875,43),(80,38)]),'#323e25','#ffd18a','#b99071')
add('besiana-photography',photo+text('Besiana','serifitalic',(220,88,726,125),-20)+text('PHOTOGRAPHY','thin',(230,26,708,43),80),'#44353e','#ffe2e9','#d4c5c5')
add('leonita-bajrami',text('Leonita Bajrami','italic',(42,48,913,157),-20)+poly([(60,26),(355,35),(640,26),(945,31),(644,15),(350,25)]),'#452d36','#ffd6a1','#d1c5ae')
add('alvento',vent+text('ALVENTO','sans',(234,46,725,144),95),'#c6d0d0','#c1e6ff','#374741','metal')
add('gramoz-shala',engineering+text('GRAMOZ','mono',(235,113,701,76),50)+text('SHALA','mono',(235,31,505,59),95),'#293d44','#d8edc7','#c5bca8')
add('albion-selmanaj',finance+text('ALBION','serif',(225,106,727,92),70)+text('SELMANAJ','thin',(230,30,722,51),105),'#344e41','#ffdb93','#b9b6a3')
add('barber-brothers',barber+text('BARBER','condensed',(232,108,714,94),65)+text('BROTHERS','condensed',(236,28,715,65),95),'#e0c28a','#ffd493','#293737','metal')
add('hixhame-tina',leaf+text('Hixhame','serifitalic',(205,91,760,100),0)+text('TINA','thin',(216,24,740,52),200),'#644753','#ffe1df','#d5bcb2')
add('besastore',tag+text('BesaStore','slant',(210,51,750,144),-35),'#4b3230','#ffca92','#be927d')
add('atelier',text('ENIS QETAJ','sans',(55,91,890,105),50)+text('ATELIER','thin',(245,24,510,50),160),'#e5d6ad','#ffda87','#303d3d','metal')
output=ROOT/'game3d/src/generated/project-wordmarks.json'
output.write_text(json.dumps(D,separators=(',',':'))+'\n')
print(len(D),output.stat().st_size)
