import json,os
d={};base=os.path.dirname(os.path.abspath(__file__))
for l in open(base+'/portal-dict-src.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if not l.strip():continue
    p=[x.strip() for x in l.split(' || ')];assert len(p)==3,l;d[p[0]]=[p[1],p[2]]
json.dump(d,open(base+'/../content/portal-i18n.json','w',encoding='utf8'),ensure_ascii=False,indent=0);print(len(d))
