# Boutique88 Admin Panel

فروشگاه آنلاین فشن ایرانی با پنل ادمین کامل — RTL، فارسی، و با طراحی جذاب.

## Run & Operate

- `pnpm --filter @workspace/boutique88 run dev` — اجرای فرانت‌اند (port مجازی از workflow)
- `pnpm --filter @workspace/api-server run dev` — اجرای بک‌اند API (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind + shadcn/ui + Recharts + Vazirmatn font (Persian RTL)
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- File uploads: multer → `/api/uploads/`

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — Drizzle schema (categories, sizes, products, variants, product_images, users, orders, order_items, discounts)
- `artifacts/api-server/src/routes/` — Express route handlers (categories, sizes, products, orders, users, discounts, dashboard)
- `artifacts/boutique88/src/` — React frontend (admin panel, RTL, Persian)
- `artifacts/api-server/uploads/` — uploaded product images

## Architecture decisions

- RTL فارسی: `dir="rtl"` روی html، فونت Vazirmatn از Google Fonts
- دسته‌بندی سه سطحی: level 1 (مردانه/زنانه)، level 2 (پیراهن/شلوار)، level 3 (مراکشی/جین)
- وریانت محصول: هر ترکیب رنگ+سایز یک variant جداگانه دارد
- آپلود تصویر خارج از OpenAPI codegen است (multipart) — از `fetch()` مستقیم استفاده می‌شود
- Dashboard endpoint های اضافه: /summary, /sales (daily/monthly/yearly), /top-products, /category-breakdown

## Product

- داشبورد سوپر ادمین با نمودار فروش (روزانه، ماهانه، سالانه)
- مدیریت محصولات با گرید ۳ تایی، فیلتر ثابت، pagination
- دسته‌بندی سه سطحی با منوی کشویی در سایدبار
- سیستم سایزبندی انعطاف‌پذیر (حروفی و عددی)
- مدیریت وریانت‌های رنگ+سایز با تخفیف درصدی/مبلغ ثابت
- سفارشات با وضعیت‌های سه‌گانه + کد رهگیری
- کاربران با فیلتر غیرفعال و ارسال تخفیف هدفمند
- هشدار موجودی کم (زیر ۳ عدد)

## User preferences

- فارسی RTL در تمام UI
- Tailwind + shadcn/ui برای استایل‌دهی
- جدا بودن فرانت‌اند و بک‌اند

## Gotchas

- multipart upload (آپلود تصویر) در OpenAPI codegen نیست → از `fetch()` مستقیم استفاده کن
- بعد از هر تغییر schema: `pnpm --filter @workspace/db run push`
- بعد از هر تغییر OpenAPI: `pnpm --filter @workspace/api-spec run codegen`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
