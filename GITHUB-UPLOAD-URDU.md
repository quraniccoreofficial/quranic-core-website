# GitHub upload guide — Quranic Core (Urdu)

## اہم وضاحت
یہ پورا پروجیکٹ GitHub پر **ایک ہی repository** میں اپلوڈ ہوگا۔ پانچ الگ GitHub repositories یا پانچ ZIP uploads نہیں بنانے۔ Cloudflare پر اسی repository سے پانچ الگ Workers deploy ہوں گے:

1. `qc` — مرکزی ویب سائٹ (`wrangler.toml`)
2. `admin` — ایڈمن پورٹل (`wrangler.admin.toml`)
3. `students` — طلبہ پورٹل (`wrangler.students.toml`)
4. `parents` — والدین پورٹل (`wrangler.parents.toml`)
5. `teachers` — اساتذہ پورٹل (`wrangler.teachers.toml`)

پانچوں Workers ایک ہی Cloudflare D1 database `qc-db` استعمال کرتے ہیں۔ GitHub پر ZIP فائل کو repository کے اندر ZIP کی صورت میں نہ رکھیں؛ ZIP کو Extract کرکے اس کے اندر موجود تمام project files/folders repository کی root میں رکھیں۔

## GitHub پر اپلوڈ (Windows PowerShell / Git)

1. ZIP کو Extract کریں۔ مثال کے طور پر project folder `C:\Users\YOUR-USER\Desktop\QC New` ہو۔
2. GitHub پر ایک خالی repository بنائیں، مثلاً `quranic-core-website`۔ README، .gitignore یا license کو GitHub پر پہلے سے initialize نہ کریں، کیونکہ یہ فائلیں project میں پہلے سے موجود ہیں۔
3. PowerShell کھولیں اور Extract کیے ہوئے project folder میں جائیں:

```powershell
cd "C:\Users\YOUR-USER\Desktop\QC New"
```

4. GitHub repository کا اپنا HTTPS URL استعمال کرتے ہوئے یہ commands چلائیں:

```powershell
git init
git branch -M main
git add .
git status
git commit -m "Upload Quranic Core complete website and portals"
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

`git status` کے بعد فہرست دیکھ لیں۔ `.dev.vars`, `.env`, API keys، setup tokens یا passwords کبھی commit نہ کریں۔ `.gitignore` ان local secret files کو نظرانداز کرتا ہے۔ `YOUR-GITHUB-USERNAME` اور `YOUR-REPOSITORY` کو اپنے اصل GitHub ناموں سے بدلیں۔ اگر `origin` پہلے سے موجود ہو تو `git remote add origin` دوبارہ نہ چلائیں؛ پہلے `git remote -v` سے URL چیک کریں۔

## اپلوڈ سے پہلے مقامی Build چیک

Node.js 18 یا اس سے نیا ورژن اور Git انسٹال ہونا چاہیے۔ project folder میں:

```powershell
node --version
npm run build
npm test
```

Build سے `website` فولڈر دوبارہ generate ہوتا ہے۔ اس لیے build چلانے کے بعد GitHub پر اپلوڈ کریں۔ اصل source `quranic-core.html` اور build scripts ہیں؛ generated `website` کو الگ repository نہ بنائیں۔

## Cloudflare پر اگلا مرحلہ

GitHub upload مکمل ہونے کے بعد Cloudflare میں اسی ایک GitHub repository کو پانچ Workers Builds کے ساتھ connect کریں۔ ہر Worker کے لیے build command `npm run build` اور deploy command متعلقہ config کے مطابق ہوگا:

| Worker | Config | Deploy command |
|---|---|---|
| qc | `wrangler.toml` | `npx wrangler deploy -c wrangler.toml` |
| admin | `wrangler.admin.toml` | `npx wrangler deploy -c wrangler.admin.toml` |
| students | `wrangler.students.toml` | `npx wrangler deploy -c wrangler.students.toml` |
| parents | `wrangler.parents.toml` | `npx wrangler deploy -c wrangler.parents.toml` |
| teachers | `wrangler.teachers.toml` | `npx wrangler deploy -c wrangler.teachers.toml` |

Cloudflare پر deploy کرنے سے پہلے ہر config میں `REPLACE_WITH_YOUR_D1_DATABASE_ID` کو اصل D1 database ID سے بدلنا ہوگا۔ D1 database ایک بار بنے گا، پانچ بار نہیں۔ Migrations صرف ایک مرتبہ مناسب config کے ذریعے apply کریں۔ Secrets کو GitHub میں نہ رکھیں؛ Cloudflare Worker secrets کے طور پر configure کریں۔ مکمل ترتیب اور باقی تفصیل اصل `README.md` میں ہے۔

## احتیاط
- `.git` فولڈر اس ZIP میں شامل نہیں؛ نئی repository کے لیے `git init` کریں۔
- کسی موجودہ project/repository کو replace کرنے سے پہلے اس کا backup رکھیں۔
- Database migrations دوبارہ یا غیر ضروری طور پر نہ چلائیں؛ موجودہ database میں data ہو تو پہلے backup اور migration status چیک کریں۔
- یہ guide GitHub upload اور Cloudflare کے پانچ Worker ڈھانچے کی وضاحت کرتی ہے؛ live deployment، D1 binding، secrets اور domain setup Cloudflare میں الگ مکمل کرنا ہوگا۔
