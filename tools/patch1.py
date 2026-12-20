import re,sys
p='quranic-core.html';s=open(p,encoding='utf8').read()
def rep(a,b,count=1):
    global s
    assert a in s,('MISSING',a[:70]);s=s.replace(a,b) if count==0 else s.replace(a,b,count)
rep("F='https://forms.gle/yGg4RL3G1WLK3E2V6'","F='#admission'")
rep(",['resources','Free Resources']","")
rep("['resources','Free Resources','Printable Arabic alphabet, number and dua materials to download.'],","")
rep("A 20-question self-assessment with course recommendations.","A free online assessment across five areas, reviewed by a teacher.")
rep('<a href="#ask">Ask a Question</a>','')
rep("${bt('ASK A QUESTION','#ask','o')}","")
# contact page: drop form, single column
s=re.sub(r'<form id="cf".*?</form>','',s,count=1,flags=re.S)
rep('<section class="w r"><div class="i2 two"><div class="card t"><h3>Quranic Core</h3>','<section class="w r"><div class="i2" style="max-width:760px"><div class="card t"><h3>Quranic Core</h3>')
# remove ask template, route, handlers
s=re.sub(r"const fld=\(n,l,t,ex\).*?\nconst ask=.*?\n",'',s,count=1,flags=re.S)
s=re.sub(r",ask:\['Ask a Question'.*?,ask\]",'',s,count=1,flags=re.S)
s=re.sub(r"document\.addEventListener\('submit',e=>\{if\(e\.target\.id!='cf'\).*?\n",'',s,count=1)
s=re.sub(r"document\.addEventListener\('focusin',e=>\{const f=e\.target\.form;if\(f&&f\.id=='af'.*?\n.*?\n(?=addEventListener\('hashchange')",'',s,count=1,flags=re.S)
# nav: login button
rep("${bt('ENROLL NOW',F)}</div></nav>","${bt('ENROLL NOW',F)}${bt('LOGIN','#login','o')}</div></nav>")
rep('<a href="${F}"${x(F)}>Registration form</a>','<a href="#admission">Apply for admission</a><a href="#login">Student, parent and admin login</a>')
# wording
rep("['Are lessons individual or group-based?','Lessons are personalized one-to-one sessions.']","['Are lessons individual or group-based?','Quranic Core offers online one-to-one classes and group classes. All classes are online only.']")
s=re.sub(r"\['Do you currently provide certificates\?'.*?\],",'',s,count=1)
rep("['How can I register?','Complete our official registration form. Our team will contact you.']","['How can I register?','Submit the online admission request. Our team reviews it and, if it is approved, your account is created and instructions are sent by email.']")
rep("Contact our team through WhatsApp or submit the registration form. Our team will provide the relevant details.","Contact our team through WhatsApp or submit an admission request. Our team will provide the relevant details. Fees are monthly and paid by bank transfer; bank details are shared privately after enrollment arrangements.")
rep("['How can I contact the academy?',","['Are female teachers available?','Currently, all Quranic Core teachers are male.'],['How can I contact the academy?',")
rep("'Personalized one-to-one online lessons','Teaching in Urdu and Arabic'","'One-to-one and group online classes','Teaching in Urdu and Arabic'")
rep("['🧑‍🏫','Individual One-to-One Lessons','Every student receives personalized attention through individual online lessons.']","['🧑‍🏫','One-to-One and Group Classes','Online classes arranged as individual lessons or small groups, for children and adults.']")
rep("Four personalized one-to-one courses. Each begins with a free trial class.","Four online courses for children and adults, as one-to-one or group classes. Each begins with a free trial class.")
rep("for students who have already memorized portions or the complete Holy Quran and want to maintain and strengthen their memorization.","strictly for students who have already memorized the complete Holy Quran (Hafiz-e-Quran) and want to revise, strengthen and maintain their memorization. It does not teach new memorization.")
rep("'No. Hifz Revision is designed for students who have already memorized portions or the complete Holy Quran.'","'No. Hifz Revision is only for students who have already memorized the Holy Quran. It does not teach new memorization.'")
rep("Hifz Revision is for students who have already memorized portions of the Quran. It is not a beginner memorization course.","Hifz Revision is strictly for Hafiz-e-Quran students who have already memorized the Quran. It does not teach new memorization.")
open(p,'w',encoding='utf8').write(s);print('ok')
