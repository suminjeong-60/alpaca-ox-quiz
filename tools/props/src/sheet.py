import sys
from PIL import Image
n=sys.argv[2:]; ims=[Image.open(f'out/cmp_{x}.png').resize((1500,750)) for x in n]
s=Image.new('RGB',(1500,750*len(n))); [s.paste(i,(0,750*j)) for j,i in enumerate(ims)]; s.save(sys.argv[1])
