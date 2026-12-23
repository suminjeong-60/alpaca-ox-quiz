import sys
from PIL import Image, ImageDraw, ImageFont
sps='alpaca,cat,bichon,bird,lizard,mole,penguin,fox,wolf,rabbit,kangaroo,camel,snake,turtle,squirrel'.split(',')
names='알파카,고양이,비숑,뱁새,도마뱀,두더지,펭귄,여우,늑대,토끼,캥거루,낙타,뱀,거북이,다람쥐'.split(',')
f=ImageFont.truetype('/home/user/fonts/Jua.ttf',26)
tiles=[]
for sp,nm in zip(sps,names):
    a=Image.open(f'/home/user/shot/out/acc-f-{sp}.png'); b=Image.open(f'/home/user/shot/out/acc-s-{sp}.png'); W,H=a.size
    cr=lambda im: im.crop((W//2-200,H//2-240,W//2+200,H//2+160)).resize((260,260))
    t=Image.new('RGB',(520,296),(255,255,255)); t.paste(cr(a),(0,36)); t.paste(cr(b),(260,36)); ImageDraw.Draw(t).text((10,4),nm,font=f,fill=(40,30,60)); tiles.append(t)
c=Image.new('RGB',(520*5,296*3),(255,255,255))
for i,t in enumerate(tiles): c.paste(t,((i%5)*520,(i//5)*296))
c.save(sys.argv[1])
