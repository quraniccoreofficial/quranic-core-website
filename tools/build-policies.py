import sys,json
sys.path.insert(0,'/home/claude/quranic-core/tools')
from pol_a import P
import pol_b,pol_c
T=lambda t:dict(en=t[0],ur=t[1],ar=t[2])
old=json.load(open('/home/claude/quranic-core/content/policies.json',encoding='utf8'))
pages=[]
for p in P:
    secs=[]
    for h,items in p['secs']:
        secs.append(dict(h=T(h),blocks=[dict(p=T(i)) for i in items]))
    pages.append(dict(slug=p['slug'],title=T(p['title']),intro=T(p['intro']),reviewed=False,sections=secs))
banner=dict(en='These policies are written for Quranic Core in plain language and are published as drafts. They have not yet had legal review, so please treat them as provisional until the academy confirms them.',
 ur='یہ پالیسیاں قرآنک کور کے لیے سادہ زبان میں لکھی گئی ہیں اور مسودے کے طور پر شائع ہیں۔ ان کا ابھی قانونی جائزہ نہیں ہوا، اس لیے اکیڈمی کی تصدیق تک انہیں عارضی سمجھیں۔',
 ar='كُتبت هذه السياسات لكورانيك كور بلغة بسيطة وتُنشر بوصفها مسوّدات. لم تخضع بعدُ لمراجعة قانونية، فيُرجى اعتبارها مؤقتة إلى أن تؤكدها الأكاديمية.')
json.dump(dict(banner=banner,pages=pages),open('/home/claude/quranic-core/content/policies.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print(len(pages),[p['slug'] for p in pages])
