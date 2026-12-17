# اتصال بک‌اند IRAKODE به Appwrite

## پروژه

- Project: \`irakode\`
- Project ID: \`6b23b18f003941918742\`
- Region: \`fra\` (Frankfurt)
- Endpoint: \`https://fra.cloud.appwrite.io/v1\`
- Database ID: \`irakode\`
- Web SDK: \`appwrite@^30.1.0\`

شناسهٔ پروژه و endpoint مقادیر عمومی کلاینت هستند. کلید مدیریتی Appwrite فقط در متغیرهای محیطی سرور قرار می‌گیرد و نباید با پیشوند \`VITE_\` منتشر شود.

## پلتفرم‌های وب

- GitHub Pages: \`https://hirad990.github.io/irakode/\`
- Origin قابل‌قبول برای CORS در حالت GitHub Pages: \`https://hirad990.github.io\`

## جداول

| جدول | کاربرد |
|---|---|
| \`profiles\` | اطلاعات نمایشی کاربر |
| \`projects\` | فراداده و توضیحات پروژه‌های هر حساب؛ نه فایل‌ها یا objectهای Git |
| \`submissions\` | کدهای ارسالی و پاسخ‌های ذخیره‌شده |
| \`learning_progress\` | پیشرفت مسیرهای آموزشی |
| \`community_posts\` | نوشته‌های عمومی جامعه |
| \`published_content\` | تمرین‌ها و آموزش‌های منتشرشده توسط کاربران |
| \`git_identities\` | هویت Forgejo و اطلاعات اتصال رمزگذاری‌شدهٔ هر کاربر |
| \`challenge_test_cases\` | آزمون‌های مخفی تمرین‌ها |

تمام داده‌های کاربری باید با Row Security محافظت شوند. برای جدول‌های مورد استفادهٔ API، شناسه‌ها و ستون‌ها باید با متغیرهای محیطی سرور هماهنگ باشند.

### ستون‌های published_content

- \`userId\`, \`authorName\`
- \`contentType\`: \`challenge\` یا \`tutorial\`
- \`title\`, \`summary\`, \`body\`
- \`language\`, \`difficulty\`, \`starterCode\`
- \`testCases\` (مقدار اولیهٔ خالی \`[]\`)
- \`visibility\`: \`public\` یا \`draft\`

## احراز هویت

Email/Password با Appwrite Account فعال است. رمز عبور در دیتابیس IRAKODE نگه‌داری نمی‌شود. API سرور، JWT کلاینت Appwrite را اعتبارسنجی می‌کند و سپس عملیات Git و داوری را انجام می‌دهد.

## اجزای محصول و سرویس‌ها

- \`src/lib/appwrite.js\`: کلاینت Appwrite مرورگر
- \`src/lib/cloud.js\`: خواندن و نوشتن داده‌های برنامه
- \`src/lib/platformApi.js\`: درخواست‌های احراز هویت‌شده به API
- \`src/components/CodeWorkspace.jsx\`: Monaco Editor و Workerهای Vite
- \`server/src/index.js\`: routeهای API مربوط به Git، تمرین و داوری
- \`server/src/forgejo.js\`: ساخت حساب‌های Forgejo، مخزن‌ها و عملیات Git
- \`server/src/judge0.js\`: ارسال و دریافت نتیجهٔ اجرای آزمون‌ها از Judge0
- \`deploy/compose.yaml\`: سرویس‌های وب، API، Forgejo و Judge0
- \`deploy/Caddyfile\`: reverse proxy مسیرهای \`/api/*\` و \`/healthz\` به API

Monaco Editor برای اجرای Workerهای language service از bundleهای بومی Vite استفاده می‌کند. این مورد به‌معنای نصب افزونه‌های VS Code یا یک LSP کامل برای همهٔ زبان‌ها نیست.

## انتشار و تنظیم API

**GitHub Pages فقط فایل‌های استاتیک فرانت‌اند را میزبانی می‌کند.** وجود routeهای API در سورس به‌تنهایی به معنای اجرای بک‌اند نیست. Git، جست‌وجوی مخزن‌ها و Judge0 فقط وقتی کار می‌کنند که سرور Node.js و سرویس‌های وابسته واقعاً مستقر و در دسترس باشند.

### حالت GitHub Pages با API جداگانه

1. مجموعهٔ سرویس‌های موجود در \`deploy/compose.yaml\` را روی VPS دارای Docker Compose اجرا کن. دامنهٔ API باید به VPS اشاره کند و فایل \`deploy/.env\` باید با مقادیر واقعی تکمیل شود.
2. در فایل \`deploy/.env\`، مقدار \`CORS_ORIGINS\` را برابر origin سایت قرار بده؛ برای GitHub Pages این مقدار \`https://hirad990.github.io\` است. در صورت داشتن چند origin، آن‌ها را با کاما جدا کن.
3. از GitHub به مسیر **Settings → Secrets and variables → Actions → Variables** برو و یک Repository Variable با نام \`VITE_API_BASE_URL\` بساز. مقدار آن فقط origin سرور API باشد، مانند \`https://api.example.com\`؛ در انتها \`/api\` یا slash اضافه نکن.
4. workflow انتشار Pages این متغیر را هنگام build می‌خواند. با push بعدی یا اجرای دستی workflow، نسخهٔ تازه با آدرس صحیح API ساخته می‌شود.
5. برای بررسی دسترسی سرور، آدرس \`https://api.example.com/api/healthz\` باید JSON شامل \`ok: true\` برگرداند.

آدرس API عمومی است و باید در **Variables** قرار بگیرد، نه Secrets. کلید Appwrite، توکن مدیر Forgejo، رمزهای Judge0 و کلید رمزگذاری هویت‌ها فقط در \`deploy/.env\` روی سرور نگه‌داری شوند.

### حالت میزبانی یکپارچه با Docker Compose

اگر وب‌سایت و API هر دو با همین Compose و از طریق Caddy روی یک دامنه منتشر شوند، \`VITE_API_BASE_URL\` را خالی بگذار؛ درخواست‌های \`/api/*\` از همان origin به API هدایت می‌شوند. مسیر \`/healthz\` و \`/api/healthz\` نیز برای بررسی سلامت سرویس در دسترس هستند.

### توسعهٔ محلی

\`\`\`bash
npm install
npm run dev
npm run build
\`\`\`

برای اجرای کامل قابلیت‌های Git و داوری، API و سرویس‌های Forgejo/Judge0 نیز باید جداگانه اجرا شوند. صرفاً اجرای Vite یا انتشار GitHub Pages این سرویس‌ها را راه‌اندازی نمی‌کند.

## محدودیت‌های امنیتی

- فیلدهای \`userId\` و \`authorName\` محتوای عمومی فعلاً از کلاینت دریافت می‌شوند؛ مجوز ردیفی به‌تنهایی صحت این فیلدهای نمایشی را تضمین نمی‌کند. برای هویت تأییدشده، anti-spam و moderation، نوشتن عمومی باید از سمت سرور انجام شود.
- فایل‌های منبع در IDE به متن تبدیل می‌شوند؛ ذخیرهٔ پاسخ کد در جدول submissions است. برای فایل‌های باینری به Storage bucket جداگانه نیاز است.
- کدهای ارسالی توسط Judge0 اجرا می‌شوند؛ خودکار بودن داوری منوط به استقرار و تنظیم صحیح Judge0، workerها، Redis و PostgreSQL است.
- هیچ‌یک از کلیدهای مدیریتی و رمزهای داخلی نباید وارد bundle مرورگر یا مخزن عمومی شوند.
