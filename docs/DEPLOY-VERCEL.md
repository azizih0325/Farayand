# راهنمای deploy روی Vercel — برگرداندن درگاه دستیار

هدف: دوباره بالا آوردن `https://farayand-three.vercel.app` تا دستیار از مسیر سرور
(زنجیرهٔ کامل موتورها، تحلیل PDF، خواندن فهرست دانش‌آموزان، محدودیت نرخ) کار کند.

زمان لازم: حدود ۵ دقیقه. هزینه: صفر (پلن Hobby).

---

## گام ۱ — پروژه را بساز

1. برو به <https://vercel.com/new> و با همان حسابی که قبلاً داشتید وارد شو.
2. **Import Git Repository** → مخزن `azizih0325/Farayand` را انتخاب کن (اگر در فهرست
   نبود، دسترسی GitHub را Authorize کن).
3. **نام پروژه (Project Name) را دقیقاً بگذار: `farayand-three`**
   - دلیل: دامنهٔ `farayand-three.vercel.app` همان نشانی‌ای است که در کد (APK، وب،
     فید نسخه، پایش روزانه) ثابت شده. با همین نام، **هیچ خطی از کد لازم نیست عوض شود**.
   - اگر اسم را عوض کردی، بعداً باید دامنه را alias کنی یا `EXPO_PUBLIC_API_BASE` را ست کنی.
4. Framework Preset: **Other** (یا هرچه خودش تشخیص داد — مهم نیست).
5. تنظیمات Build/Output/Install را **دست نزن**؛ `vercel.json` خودش این‌ها را دارد:
   - Build: `npx expo export --platform web --output-dir dist && bash inject-offline.sh dist`
   - Output: `dist`
   - Install: `npm install --no-audit --no-fund`

## گام ۲ — Environment Variables (مهم‌ترین بخش)

در همان صفحهٔ ساخت پروژه → **Environment Variables** (برای هر سه محیط Production /
Preview / Development) این‌ها را بگذار:

| نام | مقدار | لازم؟ |
|---|---|---|
| `GEMINI_API_KEYS` | یک یا چند کلید رایگان از <https://aistudio.google.com/apikey>، با ویرگول جدا | **بله** |
| `GROQ_API_KEYS` | یک یا چند کلید رایگان از <https://console.groq.com>، با ویرگول جدا | **بله** |
| `CLOUDFLARE_API_TOKEN` | توکن Workers AI (اختیاری) | خیر |
| `CLOUDFLARE_ACCOUNT_ID` | شناسهٔ حساب (اگر نباشد، مقدار پیش‌فرضِ کد استفاده می‌شود) | خیر |
| `SILICONFLOW_API_KEY` | فقط برای تصویرسازی | خیر |
| `OPENROUTER_API_KEY` / `REQUESTY_API_KEY` | پله‌های رایگان اضافه | خیر |
| `OPENAI_API_KEYS` / `DEEPSEEK_API_KEYS` / `MISTRAL_API_KEYS` | پولی — فعلاً نگذار | خیر |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | سقف جهانی (بعداً) | خیر |
| `RATE_LIMIT_*` | تنظیم سقف‌ها بدون تغییر کد | خیر |

⚠️ **هرگز** `EXPO_PUBLIC_GEMINI_KEYS` / `EXPO_PUBLIC_GEMINI_KEY` / `EXPO_PUBLIC_GROQ_KEYS`
را ست نکن — این‌ها داخل بستهٔ مرورگر می‌روند و برای همه قابل دیدن‌اند.

**دربارهٔ «چند پروژه، نه چند کلید»:** سهمیهٔ رایگان Gemini به‌ازای *پروژه* است، نه کلید.
اگر خواستی سقف را چند برابر کنی، در Google AI Studio دو-سه پروژهٔ جدا بساز و از هر
کدام یک کلید بگیر و همه را با ویرگول در `GEMINI_API_KEYS` بگذار (کد خودش می‌چرخاند).

## گام ۳ — Deploy

دکمهٔ **Deploy** را بزن. حدود ۲–۴ دقیقه طول می‌کشد (نصب وابستگی‌ها + خروجی وب).

## گام ۴ — بررسی (۳ دستور)

```bash
# ۱) درگاه چت باید ۲۰۰ بدهد و بگوید کدام موتورها کلید دارند
curl -s https://farayand-three.vercel.app/api/ai/chat

# ۲) فایل نسخه (برای اعلان به‌روزرسانی برنامه)
curl -s -o /dev/null -w "%{http_code}\n" https://farayand-three.vercel.app/version.json

# ۳) پراکسی تصویر
curl -s -o /dev/null -w "%{http_code}\n" -X OPTIONS https://farayand-three.vercel.app/api/img
```

خروجی سالم دستور اول چیزی شبیه این است:

```json
{"ok":true,"service":"farayand-chat",
 "engines":{"gemini":true,"groq":true,"cloudflare":false,"keyless":true},
 "rateLimit":{"global":false,"store":"memory"}}
```

- `code=200` و `ok:true` → **درگاه برگشت** ✅
- اگر `engines` همه `false` بودند → پروژه بالا آمده ولی **کلیدها ست نشده‌اند**؛ برگرد
  به گام ۲ و متغیرها را اضافه کن، بعد **Redeploy** بزن (متغیرها فقط در deploy بعدی اعمال می‌شوند).
- اگر `404 DEPLOYMENT_NOT_FOUND` → نام پروژه `farayand-three` نشده و دامنه چیز دیگری است.

## گام ۵ — پایش روزانه را تأیید کن

در GitHub: **Actions → پایش درگاه هوش مصنوعی → Run workflow**.
باید سبز شود و Issue بازِ قبلی (برچسب `gateway-down`) خودکار بسته شود.

## گام ۶ — در خودِ برنامه

1. **درباره ما** → خط «وضعیت دستیار هوشمند» باید بگوید **«درگاه سرور فعال است»** و
   چیپ‌های موتورها سبز باشند.
2. **دستیار** → پنل «وضعیت هوش‌ها» را باز کن: باید برای موتورِ کلیددار بنویسد
   «آماده (کلید برنامه)».

---

## اگر بعد از deploy این پیام‌ها را دیدی

| پیام / علامت | معنی | راه‌حل |
|---|---|---|
| «سهمیهٔ رایگان موقتاً پر شده» | سهمیهٔ روزانهٔ Gemini/Groq تمام شده | صبر تا ریست (Gemini نیمه‌شب پسیفیک ≈ ۱۱:۳۰ ظهر تهران، Groq پنجرهٔ روزانه) یا افزودن کلید/پروژهٔ بیشتر |
| «سقف روزانهٔ این شبکه پر شد» | سقف ۳٬۰۰۰/روز روی همان IP (کل مدرسه) | `RATE_LIMIT_IP_DAY` را بالا ببر |
| «سقف روزانهٔ این دستگاه پر شد» | سقف ۶۰۰/روز همان دستگاه | `RATE_LIMIT_DEVICE_DAY` را بالا ببر |
| «کلید نامعتبر» | همهٔ کلیدهای کلیددار رد شدند | کلیدها را در env اصلاح کن (کد عمداً بی‌صدا به موتور بدون کلید نمی‌افتد) |
| دستیار کار می‌کند ولی یادداشت «مسیر سرور در دسترس نبود» می‌آید | هنوز درگاه در دسترس نیست و از مسیر مستقیم جواب می‌آید | گام ۴ را دوباره چک کن |

## نکته‌های نگهداری

- **سقف‌ها بدون env:** هر دستگاه ۲۰/دقیقه و ۶۰۰/روز، هر شبکه ۴۰/دقیقه و ۳٬۰۰۰/روز؛
  تحلیل سند ۶۰/روز هر دستگاه؛ تصویر ۸/دقیقه و ۱۲۰/روز.
- **سقف جهانی:** شمارنده‌ها در حافظهٔ هر نمونه‌اند. برای مشترک‌شدن بین نمونه‌ها،
  `UPSTASH_REDIS_REST_URL` و `UPSTASH_REDIS_REST_TOKEN` را از <https://upstash.com>
  (پلن رایگان: ۱ دیتابیس، ۵۰۰ هزار دستور در ماه، بدون کارت) بگذار.
- **فید کلید `farayand-keys.vercel.app`:** الان ۴۰۴ است و لازم هم نیست؛ کلیدها را در env
  همین پروژه بگذار. اگر روزی خواستی فید زنده داشته باشی، `KEYS_FEED_URL` را ست کن.
- **دامنهٔ اختصاصی (اختیاری):** اگر `farayand.ir` را وصل کردی، در `api/img.ts` و
  `lib/teacher/apiBase.ts` دامنهٔ جدید را هم اضافه کن (یا `EXPO_PUBLIC_API_BASE` را برای
  نسخهٔ اندروید ست کن).
