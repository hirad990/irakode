# اتصال بک‌اند IRAKODE به Appwrite

## پروژه

- Project: `irakode`
- Project ID: `6b23b18f003941918742`
- Region: `fra` (Frankfurt)
- Endpoint: `https://fra.cloud.appwrite.io/v1`
- Database ID: `irakode`
- Web SDK: `appwrite@^30.1.0`

شناسهٔ پروژه و endpoint مقادیر عمومی کلاینت هستند. هیچ API Key مدیریتی در مرورگر قرار نگرفته است.

## پلتفرم‌های وب

- `localhost`
- `hirad990.github.io`

## جداول

| جدول | کاربرد |
|---|---|
| `profiles` | اطلاعات نمایشی کاربر |
| `projects` | فراداده و توضیحات پروژه‌های هر حساب؛ نه فایل‌ها یا objectهای Git |
| `submissions` | کدهای ارسالی و پاسخ‌های ذخیره‌شده |
| `learning_progress` | پیشرفت مسیرهای آموزشی |
| `community_posts` | نوشته‌های عمومی جامعه |
| `published_content` | تمرین‌ها و آموزش‌های منتشرشده توسط کاربران |

تمام داده‌های کاربری با Row Security محافظت می‌شوند. در جدول `published_content` خواندن عمومی است، ایجاد ردیف برای کاربران احراز هویت‌شده مجاز است و مجوزهای هر ردیف برای مالک ساخته می‌شوند.

### ستون‌های published_content

- `userId`, `authorName`
- `contentType`: `challenge` یا `tutorial`
- `title`, `summary`, `body`
- `language`, `difficulty`, `starterCode`
- `testCases` (فعلاً مقدار اولیهٔ خالی `[]`)
- `visibility`: `public` یا `draft`

## احراز هویت

Email/Password با Appwrite Account فعال است. رمز عبور در دیتابیس IRAKODE نگه‌داری نمی‌شود. ورود به محصول به حساب GitHub وابسته نیست.

## کدهای اتصال

- `src/lib/appwrite.js`: کلاینت، شناسهٔ جدول‌ها و مجوزهای Appwrite
- `src/lib/cloud.js`: خواندن و نوشتن ردیف‌ها و محتوا
- `src/App.jsx`: ورود/ثبت‌نام و UI

## محدودیت‌های امنیت و انتشار

- فیلدهای `userId` و `authorName` در ردیف محتوای عمومی فعلاً از کلاینت ارسال می‌شوند؛ مجوز ردیفی، ویرایش/حذف را محدود می‌کند اما به‌تنهایی صحت این فیلدهای نمایشی را تضمین نمی‌کند. برای هویت تأییدشده، anti-spam، moderation و rate limits باید نوشتن از Appwrite Function عبور کند و Function مالک را از session استخراج کند.
- فایل‌های منبع در IDE به متن تبدیل می‌شوند؛ ذخیرهٔ پاسخ کد در جدول submissions است. Storage bucket برای فایل‌های عمومی/باینری مستقل هنوز ساخته نشده.
- داوری کد هنوز فعال نیست. کد ناشناس نباید داخل فرانت‌اند، مرورگر دیگران یا Function عمومی اجرا شود. Runner باید جدا و ایزوله باشد.
- Monaco editor فعال است اما راه‌اندازی language server / LSP و افزونه‌های کامل VS Code انجام نشده است.
- سرور Git مستقل هنوز راه‌اندازی نشده است. Appwrite TablesDB فقط فرادادهٔ پروژه‌ها و اطلاعات محصول را نگه می‌دارد؛ برای repository واقعی، object store، refs، branch، commit و Git Smart HTTP/SSH باید backend پایدار جداگانه مستقر شود.

## توسعه و انتشار

```bash
npm install
npm run dev
npm run build
```

در حال حاضر وب‌سایت از طریق GitHub Actions و GitHub Pages منتشر می‌شود؛ این فقط میزبان کد خود برنامه است و به معنای اتصال مخزن‌های کاربران IRAKODE به GitHub نیست. مهاجرت خود وب‌سایت به میزبان مستقل، مرحله‌ای جداگانه است.
