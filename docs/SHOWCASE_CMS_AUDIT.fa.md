# گزارش تحلیل و معماری — تبدیل iTrip/Firuzo به سایت معرفی محصول + ERP یکپارچه

> سند تصمیم‌های معماری (Phase 1 Audit). تاریخ: 2026-12-08
> مخزن: `itrip-platform` (Next.js 16 / React 19 / Prisma 5 / PostgreSQL 16)

## ۱. وضعیت فعلی (آنچه از قبل وجود دارد)

### ۱.۱ پلتفرم و زیرساخت

- Next.js 16 App Router، TypeScript strict، Tailwind CSS v4 با توکن‌های معنایی (`bg-surface`, `text-ink`, `bg-brand`, `text-price`, `--radius`…).
- چندزبانه با `next-intl`: `fa`, `en`, `ar`, `zh`, `ru`؛ RTL برای fa/ar؛ فونت‌های IRANYekanXFaNum و Yekan Bakh به‌صورت نصب‌شده.
- طراحی برند Firuzo: Primary `#00A9A5`، Dark Teal `#046E6B`، Deep `#053F3E`، Mint `#E4F6F5`، Accent `#F0A62A`.
- `Docs`: `AGENTS.md`, `DESIGN.md`, `ARCHITECTURE.fa.md`, `docs/baseline/FEATURE_REALITY_MATRIX.md` (هشدار: ماتریس نسبت به HEAD فعلی قدیمی است).

### ۱.۲ احراز هویت و دسترسی

- NextAuth v5 (Credentials + Google + WeChat + OTP)، هش bcrypt، بدون بایپس ثابت در کد.
- RBAC رابطه‌ای کامل: `User → UserRole → Role → RolePermission → Permission`؛ نقش‌ها: `SUPER_ADMIN`, `FINANCE`, `OPS`, `OPERATOR`, `CONTENT_EDITOR`, `CUSTOMER`…
- `src/middleware.ts` دسترسی `/admin/*` را با توکن و permissions چک می‌کند و fail-closed است.
- `AdminLayout` با `hasErpRole` گارد می‌شود؛ `AdminIdleLock` قفل بی‌کاری دارد.
- بوت‌استرپ ادمین فقط با `ADMIN_PASSWORD`env و شناسه‌های مجاز انجام می‌شود (AUTH-002). صفحه ورود اختصاصی ادمین وجود ندارد؛ ورود از `/[locale]/auth` است.

### ۱.۳ ERP موجود

مسیرها: `/admin` (داشبورد عملیات سفر)، `/admin/bookings`, `/admin/finance`, `/admin/content` (CMS تور/تجربه/سفرنامه/راهنما + SiteContent)، `/admin/users`, `/admin/tickets`, `/admin/suppliers`, `/admin/inventory`, `/admin/exceptions`, `/admin/logs`, `/admin/settings`, `/admin/organizations` و…
کامپوننت‌های قابل استفاده: `AdminShell`, `erp-ui` (`ErpPageHeader`, `ErpStatCard`, `ErpSectionCard`, `ErpModal`, `ErpBadge`, `ErpEmptyState`, `erpFieldCls`, دکمه‌ها), `ERPDataGrid`.

### ۱.۴ CMS

- جدول واقعی `SiteContent(key, payload JSON, updatedBy, updatedAt)`.
- `SiteContentService` با Zod برای ۱۵ کلید؛ `home.hero` فقط عنوان/زیرعنوان/تصویر را پوشش می‌دهد.
- `SiteContentTab` در `/admin/content` ویرایش Hero و بقیه کلیدها را دارد (فارسی/انگلیسی).
- `CmsPublishingService` (workflow draft→review→published) **in-memory** است و به دیتابیس وصل نیست → ناقص.
- `revalidatePath` فقط در چند اکشن محدود وجود دارد.

### ۱.۵ دامنه سفر (نباید بدون ضرورت حذف شود)

`Tour`, `BusinessTourPackage`, `SignatureExperience`, `Travelogue`, `GuideArticle`, `Booking`, `PaymentIntent`, `LedgerEntry`, `Wallet`, `SupportTicket` و ده‌ها مدل مالی/عملیاتی؛ APIها و سرویس‌های `tours-service`, `flight-cache-service`, `hotels-service`, `cip-service`, `insurance-service` فعال‌اند.

### ۱.۶ سایت عمومی

- صفحه اصلی: Hero + جستجوی پرواز/هتل/تور (`SearchWidget`) + بنرها + مسیرهای پرتردد + تجربه‌ها + مقاصد + پلنر AI + اپ + FAQ.
- Header بسیار پیچیده (سبد خرید، حساب مسافر، کیف پول، کشور مقصد، جستجوی هتل) و Footer چندستونه؛ BottomNav موبایل.
- صفحات عمومی متعدد سفر/رزرو/پرداخت/کیف پول/حساب: `flights`, `hotels`, `tours`, `book`, `cart`, `checkout`, `wallet`, `my-trips`, `account`, `plan`, `visa`, `insurance`, `cip`, `support`, …
- صفحه `about` و `contact` عمومی وجود ندارد (فقط `support`).

### ۱.۷ آپلود تصویر

- API موجود `/api/v1/business/cms/upload` با `content:manage`، فقط JPG/PNG/WebP، سقف ۵MB، نام تصادفی در `public/uploads/cms`. قابل تعمیم برای محصولات.

## ۲. شکاف‌ها (آنچه باید ساخته شود)

| نیاز | وضعیت |
|---|---|
| مدل محصول/دسته‌بندی + CRUD + قیمت + گالری + انتشار/غیرفعال + Soft Delete | **ندارد** |
| انتخاب محصولات Hero + تنظیمات اسلایدر (ترتیب، تعداد، autoplay…) | **ندارد** |
| تنظیمات ظاهری Dynamic (رنگ/فونت/گردی/تم) | **ندارد** |
| CRM درخواست تماس (Lead) + یادداشت + وضعیت + جستجو | **ندارد** (SupportTicket معنای پشتیبانی دارد) |
| صفحات About/Contact قابل مدیریت | **ندارد** |
| صفحه ورود اختصاصی `/admin/login` | **ندارد** (ورود عمومی `/[locale]/auth`) |
| داشبورد ساده محصول/درخواست | ندارد (داشبورد فعلی عملیات سفر است) |
| Revalidation مسیرهای عمومی پس از تغییر | ناقص |
| منوی عمومی ساده | ندارد (منوی سفر) |

## ۳. مدل‌های قابل استفاده مجدد

- `SiteContent` → برای `home.hero` (توسعه‌یافته)، `site.appearance`, `page.about`, `page.contact` (بدون جدول جدید).
- `User` / `Role` / `Permission` / `UserRole` / `AuditLog` → احراز هویت، مجوز `content:manage` و لاگ عملیات.
- `SupportTicket` → برای پشتیبانی باقی می‌ماند (CRM جداگانه Lead ساخته می‌شود؛ ادغام باعث از دست رفتن semantics SLA می‌شود).
- `Tour` → برای تورهای موجود باقی می‌ماند، اما به‌عنوان Product بازاستفاده نمی‌شود (فیلدهای اجباری سفر مثل city/duration/itinerary و صفحات و تست‌های وابسته).

## ۴. تصمیم‌های معماری

1. **مدل جدید `Product` + `ProductCategory`** (به‌جای دست‌کاری `Tour`): کاتالوگ عمومی، قیمت، گالری، برچسب، ترتیب، `isActive`, `deletedAt`.
2. **مدل `Lead` + `LeadNote`** برای درخواست تماس؛ `SupportTicket` دست‌نخورده.
3. **CMS روی `SiteContent`**: کلیدهای جدید/توسعه‌یافته:
   - `home.hero` (متن، دو CTA، تصویر دسکتاپ/موبایل، رنگ/Overlay، `productIds[]`, `slider{...}`)
   - `site.appearance` (رنگ‌ها، فونت از فونت‌های نصب‌شده، radius، حالت روشن/تاریک)
   - `page.about`, `page.contact`
4. **لایه سرویس**: `ProductService` و `LeadService` در `src/domains/catalog` و `src/domains/crm`؛ UI عمومی و پنل هیچ‌کدام مستقیم به Prisma نمی‌زنند.
5. **اکشن‌های ادمین** با Zod + `requirePermission('content:manage')` + `AuditLog` + `revalidatePath`؛ بدون بایپس dev.
6. **ورود ادمین**: صفحه `/[locale]/admin/login` در route-group جدا از layout محافظت‌شده + استثنا در middleware + پشتیبانی از `username`. رمز فقط از env/seed هش‌شده؛ هیچ رمز ثابتی در کد نیست.
7. **سادگی سایت**: Hero و Home بازنویسی می‌شود به محصولات/خدمات + فرم تماس؛ Header/Footer به ۴ لینک اصلی کاهش می‌یابد. مسیرهای قدیمی سفر **حذف نمی‌شوند** (به‌دلیل وابستگی مالی/رزرو و تست‌های E2E) اما از ناوبری عمومی خارج می‌شوند. این تصمیم قابل بازگشت است و در گزارش نهایی مستند می‌شود.
8. **تازگی داده**: صفحات عمومی showcase با `force-dynamic` + `revalidatePath` پس از هر تغییر؛ بنابراین تغییر ادمین بلافاصله دیده می‌شود.

## ۵. نقشه پیاده‌سازی

| فاز | خروجی |
|---|---|
| 2 | `/admin/login`، ورود با username، داشبورد ساده |
| 3 | CRUD محصولات + آپلود + دسته‌بندی + soft delete |
| 4 | CMS Hero + انتخاب/ترتیب محصولات + تنظیمات اسلایدر + پیش‌نمایش |
| 5 | تنظیمات ظاهری متصل به Design Tokenها |
| 6 | فرم تماس عمومی + API/اکشن + پنل Leads |
| 7 | CMS درباره ما و تماس با ما + صفحات عمومی |
| 8 | اتصال، بازبینی امنیتی، typecheck/lint/unit/build |

## ۶. ریسک‌ها و محدودیت‌ها

- در محیط فعلی این ماشین PostgreSQL/Docker نصب نیست؛ اجرای E2E/دیتابیس واقعی نیاز به `DATABASE_URL` دارد. کیفیت با `typecheck`، `lint`، تست‌های واحد و بازبینی کد کنترل می‌شود.
- ماتریس ویژگی‌ها و برخی مستندات نسبت به HEAD قدیمی‌اند؛ ملاک این کار کد فعلی است.
- حذف فیزیکی مسیرهای سفر می‌تواند تست‌های E2E و جریان‌های مالی را بشکند؛ بنابراین «مخفی‌سازی از ناوبری» انتخاب شد.
