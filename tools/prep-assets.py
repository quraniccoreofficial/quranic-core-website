# One-off asset prep: copies supplied posters, makes thumbnails and printable PDFs.
import sys,os,re,glob
from PIL import Image
src=sys.argv[1]  # folder containing 'Dua Posters','Arabic Alphabet','Arabic Numbers'
out='assets'
M={'Arabic Alphabet':'alphabet','Arabic Numbers':'numbers','Dua Posters':'duas'}
for d,k in M.items():
    files=sorted(glob.glob(f'{src}/{d}/*.webp'))
    pages=[]
    for f in files:
        n=re.sub(r"[^a-z0-9_.-]","-",os.path.basename(f).lower())
        n=re.sub(r"-+","-",n)
        os.makedirs(f'{out}/posters/{k}',exist_ok=True);os.makedirs(f'{out}/thumbs/{k}',exist_ok=True)
        with open(f,'rb') as a,open(f'{out}/posters/{k}/{n}','wb') as b:b.write(a.read())
        im=Image.open(f).convert('RGB');pages.append(im)
        t=im.copy();t.thumbnail((360,450));t.save(f'{out}/thumbs/{k}/{n}','WEBP',quality=72,method=6)
    title={'alphabet':'arabic-alphabet-picture-cards','numbers':'arabic-numbers-picture-cards','duas':'daily-duas-poster-set'}[k]
    pages[0].save(f'{out}/resources/quranic-core-{title}.pdf',save_all=True,append_images=pages[1:],resolution=150,quality=82)
    print(k,len(pages))
