# استقرار مستقل IRAKODE

این پوشه برای اجرای وب‌سایت، API، Forgejo و Judge0 روی یک VPS لینوکسی با Docker Compose است. Git کاربران در volume دائمی Forgejo نگه‌داری می‌شود؛ PostgreSQL و Redis فقط سرویس‌های داخلی Judge0 هستند.

## پیش‌نیازها

- VPS لینوکسی x86_64 با Docker Engine و Docker Compose Plugin
- حداقل 4 vCPU و 8 GB RAM برای راه‌اندازی آزمایشی؛ برای اجرای هم‌زمان چند آزمون، منابع بیشتر در نظر بگیر
- فضای SSD دائمی؛ حداقل 40 GB برای شروع، بسته به تعداد مخزن‌ها و حجم کد
- دو رکورد DNS برای دامنهٔ سایت و دامنهٔ Git که هر دو به VPS اشاره کنند
- پورت‌های عمومی 80، 443 و 2222
- Appwrite Server API Key با دسترسی خواندن و نوشتن TablesDB

## آماده‌سازی

1. کد IRAKODE را روی VPS دریافت کن و وارد پوشهٔ `deploy` شو.
2. فایل‌های تنظیمات را بساز:
   ```bash
   cp .env.example .env
   cp judge0/judge0.conf.example judge0/judge0.conf
   ```
3. دامنه‌ها و API Key سمت سرور Appwrite را در `.env` بگذار.
4. یک کلید رمزنگاری بساز و در `GIT_IDENTITY_ENCRYPTION_KEY` قرار بده:
   ```bash
   openssl rand -base64 32
   ```
5. توکن Judge0 را تولید کن؛ همان مقدار باید در هر دو فایل `.env` و `judge0/judge0.conf` قرار بگیرد. رمز PostgreSQL و Redis را هم در هر دو فایل مربوط وارد کن.
6. سرویس‌ها را اجرا کن:
   ```bash
   docker compose --env-file .env up -d --build
   ```

Caddy برای دامنه‌ها گواهی TLS می‌گیرد. تا قبل از تنظیم DNS و رازهای بالا، سرویس را در اینترنت عمومی قرار نده.

## نخستین مدیر Forgejo

پس از بالا آمدن Forgejo، یک مدیر اولیه با رمز منحصربه‌فرد بساز:

```bash
docker compose exec forgejo forgejo admin user create --username irakode-admin --password 'USE_A_LONG_UNIQUE_PASSWORD' --email admin@example.com --admin
```

وارد `https://GIT_DOMAIN` شو و در تنظیمات حساب مدیر یک API token با مجوز مدیریت کاربران بساز. مقدار آن را در `FORGEJO_ADMIN_TOKEN` قرار بده و API را دوباره راه‌اندازی کن:

```bash
docker compose restart api
```

در این مدل کاربران در IRAKODE ثبت‌نام می‌کنند؛ API برای هر کاربر یک حساب داخلی Forgejo می‌سازد و رمز Git آن را با AES-256-GCM در جدول خصوصی `git_identities` ذخیره می‌کند. API Key Appwrite و توکن مدیر Forgejo هرگز به مرورگر ارسال نمی‌شوند.

## داوری تمرین

داوری از طریق Judge0 انجام می‌شود. Judge0 و workerهای آن در Docker با sandbox اجرا می‌شوند. پورت Judge0 فقط داخل شبکهٔ خصوصی است و نباید مستقیم به اینترنت منتشر شود.

برای تمرین منتشرشده، نویسنده ورودی‌ها و خروجی‌های مورد انتظار را هنگام انتشار ثبت می‌کند. این آزمون‌ها در جدول خصوصی `challenge_test_cases` ذخیره می‌شوند و API فقط وضعیت قبولی، زمان و میزان حافظه را به حل‌کننده می‌دهد؛ ورودی‌ها و خروجی‌های مورد انتظار مخفی می‌مانند.

**نکتهٔ مهم:** تمرین‌های پایهٔ فعلی IRAKODE شرح مسئله دارند، اما هنوز مجموعهٔ تست رسمی برای تک‌تک ۲۰۰ مورد تعریف نشده است. تا زمانی که هر تمرین تست‌های معتبر نداشته باشد، برای آن درصد قبولی نمایش داده نمی‌شود.

## سلامت سرویس

```bash
curl https://APP_DOMAIN/api/healthz
docker compose ps
docker compose logs -f api
docker compose logs -f forgejo
docker compose logs -f judge0-server
```

## پایداری داده‌ها

هرگز volumeهای `forgejo_data`، `forgejo_config` یا `judge0_postgres` را هنگام به‌روزرسانی حذف نکن. بکاپ منظم از volumeهای Forgejo و PostgreSQL بگیر و کلید `GIT_IDENTITY_ENCRYPTION_KEY` را جداگانه و امن نگه‌دار؛ بدون آن رمزهای داخلی Git قابل رمزگشایی نخواهند بود.

## امنیت

Judge0 workerها برای sandboxing در حالت privileged اجرا می‌شوند؛ این ترکیب را فقط روی VPS اختصاصی و به‌روز استفاده کن، نه روی دستگاهی که سرویس‌های حساس دیگری روی آن میزبانی می‌شوند. کد ناشناس را مستقیم روی API اصلی یا فرانت‌اند اجرا نکن.
