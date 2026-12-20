// Arabic Learning Center data. Alphabet, numbers and dua posters are the academy's own supplied images
// (assets/posters/...). Typed data below mirrors what those posters show, so quizzes/search work on real text.
// To add content: edit this file (or names.json / ../resources/resources.json) and run `node build.mjs`.

// [glyph, slug, name, translit-of-name, sound hint, example word (ar), example translit, English, Urdu, poster file]
const A=[
['أ','alif','Alif','Alif','"A" as in Apple','أَسَد','Asad','Lion','شیر','01_alif_asad.webp'],
['ب','baa','Baa','Baa','"B" as in Ball','بَطَّة','Batta','Duck','بطخ','02_baa_batta.webp'],
['ت','taa','Taa','Taa','"T" as in Table','تُفَّاحَة','Tuffaha','Apple','سیب','03_taa_tuffaha.webp'],
['ث','thaa','Thaa','Thaa','"Th" as in Think','ثَعْلَب','Thalab','Fox','لومڑی','04_thaa_thalab.webp'],
['ج','jeem','Jeem','Jeem','"J" as in Jam','جَمَل','Jamal','Camel','اونٹ','05_jeem_jamal.webp'],
['ح','hhaa','Haa (breathy)','Hhaa','Soft breathy "H" from the throat','حِصَان','Hisan','Horse','گھوڑا','06_hhaa_hisan.webp'],
['خ','khaa','Khaa','Khaa','"Kh" like Scottish "loch"','خَرُوف','Kharouf','Sheep','بھیڑ','07_khaa_kharouf.webp'],
['د','daal','Daal','Daal','"D" as in Door','دَجَاجَة','Dajaja','Chicken','مرغی','08_daal_dajaja.webp'],
['ذ','thaal','Thaal','Thaal','"Th" as in This','ذُرَة','Dhura','Corn','مکئی','09_thaal_dhura.webp'],
['ر','raa','Raa','Raa','Rolled "R" as in Run','رِيشَة','Reesha','Feather','پر','10_raa_reesha.webp'],
['ز','zay','Zay','Zay','"Z" as in Zoo','زَرَافَة','Zarafa','Giraffe','زرافہ','11_zay_zarafa.webp'],
['س','seen','Seen','Seen','"S" as in Sun','سَمَكَة','Samaka','Fish','مچھلی','12_seen_samaka.webp'],
['ش','sheen','Sheen','Sheen','"Sh" as in Ship','شَمْس','Shams','Sun','سورج','13_sheen_shams.webp'],
['ص','saad','Saad','Saad','Heavy "S" from a full mouth','صَقْر','Saqr','Falcon','شاہین','14_saad_saqr.webp'],
['ض','daad','Daad','Daad','Heavy "D" from a full mouth','ضِفْدَع','Difda','Frog','مینڈک','15_daad_difda.webp'],
['ط','ttaa','Ttaa','Ttaa','Heavy "T" from a full mouth','طَائِرَة','Ta’ira','Airplane','ہوائی جہاز','16_ttaa_ta-ira.webp'],
['ظ','zaa','Zaa','Zaa','Heavy "Th" as in This','ظَرْف','Zarf','Envelope','لفافہ','17_zaa_zarf.webp'],
['ع','ain','Ain','Ain','Deep sound from the throat','عِنَب','Inab','Grapes','انگور','18_ain_inab.webp'],
['غ','ghain','Ghain','Ghain','Gargled "Gh", like French R','غَيْمَة','Ghayma','Cloud','بادل','19_ghain_ghayma.webp'],
['ف','faa','Faa','Faa','"F" as in Fan','فِيل','Feel','Elephant','ہاتھی','20_faa_feel.webp'],
['ق','qaaf','Qaaf','Qaaf','Deep "Q" from the back of the throat','قَمَر','Qamar','Moon','چاند','21_qaaf_qamar.webp'],
['ك','kaaf','Kaaf','Kaaf','"K" as in Kite','كِتَاب','Kitab','Book','کتاب','22_kaaf_kitab.webp'],
['ل','laam','Laam','Laam','"L" as in Lamp','لَيْمُون','Laymoon','Lemon','لیموں','23_laam_laymoon.webp'],
['م','meem','Meem','Meem','"M" as in Moon','مَوْز','Mawz','Banana','کیلا','24_meem_mawz.webp'],
['ن','noon','Noon','Noon','"N" as in Net','نَحْلَة','Nahla','Bee','شہد کی مکھی','25_noon_nahla.webp'],
['ه','haa','Haa (light)','Haa','Light "H" as in Hat','هَدِيَّة','Hadiya','Gift','تحفہ','26_haa_hadiya.webp'],
['و','waaw','Waaw','Waaw','"W" as in Water','وَرْدَة','Warda','Rose','گلاب','27_waaw_warda.webp'],
['ي','yaa','Yaa','Yaa','"Y" as in Yes','يَد','Yad','Hand','ہاتھ','28_yaa_yad.webp']
];
export const alphabet=A.map((a,i)=>({n:i+1,glyph:a[0],slug:a[1],name:a[2],translit:a[3],sound:a[4],word:a[5],wordTr:a[6],en:a[7],ur:a[8],poster:a[9]}));

const digits='٠١٢٣٤٥٦٧٨٩';
export const toArabicIndic=n=>String(n).replace(/\d/g,d=>digits[d]);
const ones=[ // [ar, translit, en(word), ur]
['صِفْر','Sifr','Zero','صفر'],['وَاحِد','Waahid','One','ایک'],['اِثْنَان','Ithnaan','Two','دو'],['ثَلَاثَة','Thalaatha','Three','تین'],['أَرْبَعَة','Arba’a','Four','چار'],['خَمْسَة','Khamsa','Five','پانچ'],['سِتَّة','Sitta','Six','چھ'],['سَبْعَة','Sab’a','Seven','سات'],['ثَمَانِيَة','Thamaaniya','Eight','آٹھ'],['تِسْعَة','Tis’a','Nine','نو'],['عَشَرَة','’Ashara','Ten','دس']];
const teens=[['أَحَدَ عَشَر','Ahada ’ashar','گیارہ'],['اِثْنَا عَشَر','Ithna ’ashar','بارہ'],['ثَلَاثَةَ عَشَر','Thalaathata ’ashar','تیرہ'],['أَرْبَعَةَ عَشَر','Arba’ata ’ashar','چودہ'],['خَمْسَةَ عَشَر','Khamsata ’ashar','پندرہ'],['سِتَّةَ عَشَر','Sittata ’ashar','سولہ'],['سَبْعَةَ عَشَر','Sab’ata ’ashar','سترہ'],['ثَمَانِيَةَ عَشَر','Thamaaniyata ’ashar','اٹھارہ'],['تِسْعَةَ عَشَر','Tis’ata ’ashar','انیس']];
const tens=[[20,'عِشْرُون','’Ishroon','Twenty','بیس'],[30,'ثَلَاثُون','Thalaathoon','Thirty','تیس'],[40,'أَرْبَعُون','Arba’oon','Forty','چالیس'],[50,'خَمْسُون','Khamsoon','Fifty','پچاس'],[60,'سِتُّون','Sittoon','Sixty','ساٹھ'],[70,'سَبْعُون','Sab’oon','Seventy','ستر'],[80,'ثَمَانُون','Thamaanoon','Eighty','اسی'],[90,'تِسْعُون','Tis’oon','Ninety','نوے']];
const hundreds=[[100,'مِئَة','Mi’a','One hundred','سو'],[200,'مِئَتَان','Mi’ataan','Two hundred','دو سو'],[300,'ثَلَاثُمِئَة','Thalaatha-mi’a','Three hundred','تین سو'],[400,'أَرْبَعُمِئَة','Arba’a-mi’a','Four hundred','چار سو'],[500,'خَمْسُمِئَة','Khamsa-mi’a','Five hundred','پانچ سو'],[600,'سِتُّمِئَة','Sitta-mi’a','Six hundred','چھ سو'],[700,'سَبْعُمِئَة','Sab’a-mi’a','Seven hundred','سات سو'],[800,'ثَمَانُمِئَة','Thamaani-mi’a','Eight hundred','آٹھ سو'],[900,'تِسْعُمِئَة','Tis’a-mi’a','Nine hundred','نو سو']];
const large=[[1000,'أَلْف','Alf','One thousand','ایک ہزار'],[10000,'عَشَرَةُ آلَاف','’Asharat aalaaf','Ten thousand','دس ہزار'],[100000,'مِئَةُ أَلْف','Mi’at alf','One hundred thousand','ایک لاکھ'],[1000000,'مِلْيُون','Milyoon','One million','دس لاکھ'],[10000000,'عَشَرَةُ مَلَايِين','’Asharat malaayeen','Ten million','ایک کروڑ'],[100000000,'مِئَةُ مِلْيُون','Mi’at milyoon','One hundred million','دس کروڑ'],[1000000000,'مِلْيَار','Milyaar','One billion','ایک ارب']];
const rows=[];
ones.forEach((o,i)=>rows.push({n:i,ar:o[0],tr:o[1],en:o[2],ur:o[3]}));
teens.forEach((t,i)=>rows.push({n:11+i,ar:t[0],tr:t[1],en:String(11+i),ur:t[2]}));
rows.push({n:20,ar:tens[0][1],tr:tens[0][2],en:tens[0][3],ur:tens[0][4]});
// 21-99 are read "unit wa tens" (e.g. waahid wa \u2019ishroon), as on the supplied number posters. Urdu is irregular for 21-99, so only 0-20 and the tens carry Urdu.
for(const t of tens){
  if(t[0]>20)rows.push({n:t[0],ar:t[1],tr:t[2],en:t[3],ur:t[4]});
  for(let u=1;u<=9;u++){const U=ones[u];rows.push({n:t[0]+u,ar:U[0]+' وَ'+t[1],tr:U[1]+' wa '+t[2],en:String(t[0]+u),ur:''})}}
hundreds.forEach(h=>rows.push({n:h[0],ar:h[1],tr:h[2],en:h[3],ur:h[4]}));
rows.sort((a,b)=>a.n-b.n);
export const allNumberRows=rows.map(r=>({...r,ind:toArabicIndic(r.n)}));
export const largeNumbers=large.map(l=>({n:l[0],ind:toArabicIndic(l[0]),ar:l[1],tr:l[2],en:l[3],ur:l[4]}));
export const numberPosters=[
 ...Array.from({length:11},(_,i)=>({title:`Number ${i}`,file:`${String(i+1).padStart(2,'0')}_number_${i}.webp`})),
 ...[['11_20','Numbers 11–20'],['21_30','Numbers 21–30'],['31_40','Numbers 31–40'],['41_50','Numbers 41–50'],['51_60','Numbers 51–60'],['61_70','Numbers 61–70'],['71_80','Numbers 71–80'],['81_90','Numbers 81–90'],['91_100','Numbers 91–100']].map((p,i)=>({title:p[1],file:`${String(i+12).padStart(2,'0')}_numbers_${p[0]}.webp`})),
 {title:'Hundreds 100–900',file:'21_hundreds_100_900.webp'},{title:'Large numbers: 1,000 to 1,000,000,000',file:'22_large_numbers_1000_to_1billion.webp'}];

// Dua posters: titles are the English headings printed on each supplied poster. References and Arabic text are
// shown on the posters themselves (the academy's supplied material) and are not re-typed here.
export const duaCategories=[['prayer','Prayer & Mosque'],['sleep','Sleeping & Waking'],['food','Eating & Drinking'],['daily','Home & Daily Life'],['travel','Travel'],['health','Health & Nature'],['family','Family & Children'],['protection','Protection'],['forgiveness','Forgiveness'],['knowledge','Knowledge'],['general','Comprehensive Supplications']];
const D=[
['01_mosque','Duas for entering and leaving the mosque','prayer'],['02_wudu','Duas before and after wudu','prayer'],['03_after_prayer','Supplications after prayer','prayer'],['04_during_prayer','Supplications during prayer','prayer'],
['05_sleeping','Duas before sleeping','sleep'],['06_waking_up','Dua upon waking up','sleep'],['07_eating','Duas before, during and after eating','food'],['08_drinking','Drinking water and praising Allah','food'],
['09_home','Duas for entering and leaving home','daily'],['10_toilet','Duas before entering and after leaving the toilet','daily'],['11_clothes','Dua when wearing clothes','daily'],['12_travel','Dua for travelling','travel'],
['13_greetings','Greetings of peace','daily'],['14_sick','Dua for a sick person','health'],['15_sneezing','Duas when someone sneezes','daily'],['16_rain','Duas for rain','health'],
['17_wind_thunder','Remembrance during wind and thunder','health'],['18_marketplace','Marketplace remembrance and trade etiquette','daily'],['19_farewell_traveller','Dua when saying farewell to a traveller','travel'],['20_newborn','Prayers for a newborn baby','family'],
['21_protection','Duas for protection','protection'],['22_repentance','Duas for repentance and forgiveness','forgiveness'],['23_knowledge','Duas for knowledge and learning','knowledge'],['24_parents','Duas for parents','family'],
['25_paradise_fire','Duas for Paradise and protection from Hellfire','general'],['26_worry_grief','Duas for worry, distress and grief','health'],['27_guidance_piety','Dua for guidance and piety','general'],['28_mercy_wellbeing','Duas for mercy and well-being','health'],
['29_steadfast_heart','Duas for a steadfast heart and divine mercy','general'],['30_comprehensive','Comprehensive duas for yourself, family and all Muslims','general']];
export const duas=D.map((d,i)=>({n:i+1,file:d[0]+'.webp',slug:d[0].slice(3).replace(/_/g,'-'),title:d[1],cat:d[2]}));
