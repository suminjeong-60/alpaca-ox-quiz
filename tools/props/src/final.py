# 원본(왼쪽)과 모델(오른쪽)을 나란히: python3 final.py 결과.png 이름=제목 ...
import sys
from PIL import Image, ImageDraw, ImageFont
F=['/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc']
C=int(__import__('os').environ.get('COLS','2'))
W=1600; rows=[]
for a in sys.argv[2:]:
    n,t=a.split('=',1); im=Image.open(f'out/cmp_{n}.png').resize((W,W//2)); rows.append((t,im))
H=50; R=(len(rows)+C-1)//C; G=16; s=Image.new('RGB',((W+G)*C-G,(W//2+H)*R),(255,255,255)); d=ImageDraw.Draw(s); f=ImageFont.truetype(F[0],30)
for i,(t,im) in enumerate(rows): x,y=(i%C)*(W+G),(i//C)*(W//2+H); d.text((x+14,y+7),t+'  (윗줄 원본 그림, 아랫줄 3D 모델)',font=f,fill=(40,40,40)); s.paste(im,(x,y+H))
s=s.resize((s.width*3//4,s.height*3//4),Image.LANCZOS); s.save(sys.argv[1]); print(s.size)
