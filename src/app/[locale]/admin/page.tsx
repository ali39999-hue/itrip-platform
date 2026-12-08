import {
  ErpBadge,
  ErpPageHeader,
  ErpStatCard,
} from '@/components/admin/erp-ui';
import { getLocale } from 'next-intl/server';
import { Link, redirect } from '@/i18n/routing';
import { lt } from '@/lib/lt';
import { safeAuth } from '@/auth';
import { hasErpRole } from '@/domains/identity/permission-service';
import { Prisma } from '@prisma/client';
import {
  LayoutDashboard,
  Box,
  PackageCheck,
  MessageCircle,
  Clock,
  LogOut,
  User,
  Info,
  Phone,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { prisma } from '@/lib/prisma';

interface DashboardStats {
  totalProducts: number;
  activeProducts: number;
  newRequests: number;
  reviewedRequests: number;
}

interface RecentItem {
  id: string;
  name: string;
  status?: string;
  createdAt: Date;
  price?: number;
  phone?: string;
}

interface LatestProduct {
  id: string;
  name: string;
  isPublished: boolean;
  isActive: boolean;
  price: number | null;
  createdAt: Date;
}

interface LatestRequest {
  id: string;
  name: string;
  phone: string;
  status: string;
  createdAt: Date;
  product: { name: string } | null;
}

async function getLatestProducts(): Promise<LatestProduct[]> {
  const rows = await prisma.product.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: { id: true, name: true, isPublished: true, isActive: true, price: true, createdAt: true },
  });
  return rows as unknown as LatestProduct[];
}

async function getLatestRequests(): Promise<LatestRequest[]> {
  const rows = await prisma.lead.findMany({
    orderBy: { createdAt: 'desc' },
    take: 8,
    select: { id: true, name: true, phone: true, status: true, createdAt: true, product: { select: { name: true } } },
  });
  return rows as unknown as LatestRequest[];
}

export default async function AdminDashboardPage() {
  const locale = await getLocale();
  const session = await safeAuth();

  // Relational RBAC gate (IAM-001)
  const authorized = session ? await hasErpRole(session.user.id) : false;
  if (!session || !authorized) {
    redirect({ href: '/auth', locale });
  }

  const numFmt = locale === 'fa' ? 'fa-IR' : 'en-US';

  // ── Stats ──
  const [
    totalProducts,
    activeProducts,
    newRequests,
    reviewedRequests,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { isActive: true, isPublished: true } }),
    prisma.lead.count({ where: { status: 'NEW' } }),
    prisma.lead.count({ where: { status: { not: 'NEW' } } }),
  ]);

  // Fetched separately so the element types are explicit (Promise.all tuple
  // inference across mixed prisma delegates can widen to unknown).
  const [latestProducts, latestRequests] = await Promise.all([
    getLatestProducts(),
    getLatestRequests(),
  ]);

  const stats: DashboardStats = {
    totalProducts,
    activeProducts,
    newRequests,
    reviewedRequests,
  };

  const firstName = (session?.user?.name || '').trim().split(/\s+/)[0] || '';
  const tehranHour = Number(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Tehran' }).format(new Date()),
  );
  const greeting =
    tehranHour >= 5 && tehranHour < 12
      ? lt(locale, { fa: 'صبح بخیر', en: 'Good morning', ar: 'صباح الخير', zh: '早上好', ru: 'Доброе утро' })
      : tehranHour >= 12 && tehranHour < 17
        ? lt(locale, { fa: 'ظهر بخیر', en: 'Good afternoon', ar: 'طاب يومك', zh: '中午好', ru: 'Добрый день' })
        : tehranHour >= 17 && tehranHour < 20
          ? lt(locale, { fa: 'عصر بخیر', en: 'Good evening', ar: 'مساء الخير', zh: '傍晚好', ru: 'Добрый вечер' })
          : lt(locale, { fa: 'شب بخیر', en: 'Good evening', ar: 'مساء الخير', zh: '晚上好', ru: 'Добрый вечер' });

  const today = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  // ── Navigation menu items ──
  const navItems = [
    {
      href: '/admin',
      label: lt(locale, { fa: 'داشبورد', en: 'Dashboard', ar: 'لوحة القيادة', zh: '仪表盘', ru: 'Панель' }),
      icon: LayoutDashboard,
      active: true,
    },
    {
      href: '/admin/products',
      label: lt(locale, { fa: 'مدیریت محصولات', en: 'Products', ar: 'المنتجات', zh: '产品', ru: 'Товары' }),
      icon: Box,
    },
    {
      href: '/admin/leads',
      label: lt(locale, { fa: 'درخواست‌های مشتریان', en: 'Customer Requests', ar: 'طلبات العملاء', zh: '客户请求', ru: 'Запросы клиентов' }),
      icon: MessageCircle,
    },
    {
      href: '/admin/grain',
      label: lt(locale, { fa: 'محتوای سایت (درباره/تماس/ظاهر)', en: 'Site Content (About/Contact/Appearance)', ar: 'محتوى الموقع', zh: '网站内容', ru: 'Контент сайта' }),
      icon: Info,
    },
    {
      href: '/admin/users',
      label: lt(locale, { fa: 'کاربران و دسترسی‌ها', en: 'Users & Access', ar: 'المستخدمون والصلاحيات', zh: '用户与权限', ru: 'Пользователи и доступ' }),
      icon: User,
    },
    {
      href: '/admin/logout',
      label: lt(locale, { fa: 'خروج', en: 'Logout', ar: 'تسجيل الخروج', zh: '退出', ru: 'Выйти' }),
      icon: LogOut,
      isDestructive: true,
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <ErpPageHeader
        eyebrow={lt(locale, { fa: 'ERP · نمایشگاه محصولات', en: 'ERP · Product Showcase', ar: 'ERP · عرض المنتجات', zh: 'ERP · 产品展示', ru: 'ERP · Витрина товаров' })}
        title={lt(locale, { fa: 'داشبورد مدیریت', en: 'Admin Dashboard', ar: 'لوحة التحكم', zh: '管理面板', ru: 'Панель управления' })}
        description={
          <span>
            {greeting}{firstName ? `، ${firstName}` : ''}!{' '}
            {lt(locale, { fa: 'آماده مدیریت محصولات و درخواست‌های مشتریان', en: 'Ready to manage products and customer requests', ar: 'جاهز لإدارة المنتجات وطلبات العملاء', zh: '准备管理产品和客户请求', ru: 'Готов к управлению товарами и запросами клиентов' })}
          </span>
        }
        icon={<LayoutDashboard size={20} aria-hidden="true" />}
        meta={
          <>
            <ErpBadge tone="neutral">{today}</ErpBadge>
            <ErpBadge tone={newRequests > 0 ? 'rose' : 'green'} dot>
              {newRequests > 0
                ? lt(locale, { fa: `${newRequests} درخواست جدید`, en: `${newRequests} new requests`, ar: `${newRequests} طلبات جديدة`, zh: `${newRequests} 个新请求`, ru: `${newRequests} новых запросов` })
                : lt(locale, { fa: 'بدون درخواست جدید', en: 'No new requests', ar: 'لا توجد طلبات جديدة', zh: '没有新请求', ru: 'Новых запросов нет' })}
            </ErpBadge>
          </>
        }
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <ErpStatCard
          icon={<Box size={17} aria-hidden="true" />}
          label={lt(locale, { fa: 'کل محصولات', en: 'Total Products', ar: 'إجمالي المنتجات', zh: '产品总数', ru: 'Всего товаров' })}
          value={stats.totalProducts.toLocaleString(numFmt)}
          tone="brand"
          href="/admin/products"
        />
        <ErpStatCard
          icon={<PackageCheck size={17} aria-hidden="true" />}
          label={lt(locale, { fa: 'محصولات فعال', en: 'Active Products', ar: 'المنتجات النشطة', zh: '活跃产品', ru: 'Активные товары' })}
          value={stats.activeProducts.toLocaleString(numFmt)}
          tone="green"
          href="/admin/products"
        />
        <ErpStatCard
          icon={<MessageCircle size={17} aria-hidden="true" />}
          label={lt(locale, { fa: 'درخواست جدید', en: 'New Requests', ar: 'طلبات جديدة', zh: '新请求', ru: 'Новые заявки' })}
          value={stats.newRequests.toLocaleString(numFmt)}
          tone={stats.newRequests > 0 ? 'rose' : 'brand'}
          href="/admin/leads"
        />
        <ErpStatCard
          icon={<Clock size={17} aria-hidden="true" />}
          label={lt(locale, { fa: 'بررسی‌شده', en: 'Reviewed', ar: 'تمت مراجعته', zh: '已审查', ru: 'Просмотрено' })}
          value={stats.reviewedRequests.toLocaleString(numFmt)}
          tone="green"
          href="/admin/leads"
        />
      </div>

      {/* Latest Products & Latest Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Latest Products */}
        <div className="rounded-2xl border border-outline bg-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-black text-ink">
              {lt(locale, { fa: 'آخرین محصولات', en: 'Latest Products', ar: 'آخر المنتجات', zh: '最新产品', ru: 'Последние товары' })}
            </h3>
            <Link
              href="/admin/products"
              className="text-xs font-bold text-brand hover:underline rtl:rotate-180"
            >
              {lt(locale, { fa: 'مشاهده همه', en: 'View all', ar: 'عرض الكل', zh: '查看全部', ru: 'Все' })}
            </Link>
          </div>
          {latestProducts.length === 0 ? (
            <div className="text-center py-6 text-sub text-sm">
              {lt(locale, { fa: 'محصولی ثبت نشده است', en: 'No products yet', ar: 'لا توجد منتجات', zh: '暂无产品', ru: 'Товаров нет' })}
            </div>
          ) : (
            <ul className="space-y-3">
              {latestProducts.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2 border-b border-line/50 last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-ink truncate">{p.name}</p>
                    <p className="text-xs text-sub truncate">
                      {p.isPublished && p.isActive
                        ? lt(locale, { fa: 'فعال و منتشر', en: 'Active & Published', ar: 'نشط ومنشور', zh: '活跃且已发布', ru: 'Активно и опубликовано' })
                        : lt(locale, { fa: 'غیرفعال یا پیش‌نویس', en: 'Inactive or Draft', ar: 'غير نشط أو مسودة', zh: '未激活或草稿', ru: 'Неактивно или черновик' })}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-price rtl:text-right">
                    {p.price !== null ? p.price.toLocaleString(numFmt) + ' تومان' : lt(locale, { fa: 'قیمت روی درخواست', en: 'Price on request', ar: 'السعر عند الطلب', zh: '价格待询', ru: 'Цена по запросу' })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Latest Requests */}
        <div className="rounded-2xl border border-outline bg-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-black text-ink">
              {lt(locale, { fa: 'آخرین درخواست‌ها', en: 'Latest Requests', ar: 'آخر الطلبات', zh: '最新请求', ru: 'Последние заявки' })}
            </h3>
            <Link
              href="/admin/leads"
              className="text-xs font-bold text-brand hover:underline rtl:rotate-180"
            >
              {lt(locale, { fa: 'مشاهده همه', en: 'View all', ar: 'عرض الكل', zh: '查看全部', ru: 'Все' })}
            </Link>
          </div>
          {latestRequests.length === 0 ? (
            <div className="text-center py-6 text-sub text-sm">
              {lt(locale, { fa: 'درخواستی ثبت نشده است', en: 'No requests yet', ar: 'لا توجد طلبات', zh: '暂无请求', ru: 'Заявок нет' })}
            </div>
          ) : (
            <ul className="space-y-3">
              {latestRequests.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2 border-b border-line/50 last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-ink truncate">{r.name}</p>
                    <p className="text-xs text-sub truncate">
                      {r.phone}
                      {r.product?.name ? ` · ${r.product.name}` : ''}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold',
                      r.status === 'NEW' ? 'bg-rose-100 text-rose-700' : 'bg-mint text-dark-teal',
                    )}
                  >
                    {r.status === 'NEW'
                      ? lt(locale, { fa: 'جدید', en: 'New', ar: 'جديد', zh: '新', ru: 'Новый' })
                      : lt(locale, { fa: 'بررسی‌شده', en: 'Reviewed', ar: 'تمت مراجعته', zh: '已审查', ru: 'Просмотрено' })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Quick action grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {navItems.filter((n) => n.href !== '/admin/logout').map((item) => {
          const Icon = item.icon;
          const active = item.active;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-[11px] font-bold transition-all',
                active
                  ? 'bg-mint border-brand text-brand-dark shadow-xs'
                  : 'border-outline text-sub hover:bg-surface/50 hover:border-brand/30 hover:text-ink',
              )}
            >
              <Icon size={16} aria-hidden="true" />
              <span className="text-[10px] leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
