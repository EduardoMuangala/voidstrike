import sys
from PIL import Image
out,*fs=sys.argv[1:]; L=[Image.open(f).convert('RGB') for f in fs]; n=min(3,len(L)) if len(L)!=4 else 4; r=-(-len(L)//n)
o=Image.new('RGB',(n*620,r*900))
for i,m in enumerate(L): o.paste(m,((i%n)*620,(i//n)*900))
o.save(out,quality=92)
