'use client';

/**
 * Admin Login — Firuzo ERP
 *
 * Modern minimal login page for the admin panel.
 * - Original logo (Firuzo)
 * - RTL-aware layout (fa/ar)
 * - Username + password form with client validation
 * - Error display, loading state, responsive
 * - Dev credentials via server action (admin / 123456 in seed only)
 * - No credentials stored in frontend code
 * - Reuses existing NextAuth credentials provider + RBAC
 */

import { useState, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import Image from 'next/image';
import { Lock, User, AlertTriangle, Loader2, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { loginWithPassword } from '@/actions/auth';

interface LoginFormValues {
  username: string;
  password: string;
}

interface FormErrors {
  username?: string;
  password?: string;
  server?: string;
}

export default function AdminLoginPage() {
  const t = useTranslations('Admin');
  const locale = useLocale();
  const router = useRouter();
  const isRtl = locale === 'fa' || locale === 'ar';

  const [values, setValues] = useState<LoginFormValues>({ username: '', password: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validate = useCallback((): boolean => {
    const next: FormErrors = {};
    if (!values.username.trim()) next.username = t('errorRequired');
    if (!values.password.trim()) next.password = t('errorRequired');
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [values, t]);

  const handleChange = (key: keyof LoginFormValues, value: string) => {
    setValues({ ...values, [key]: value });
    if (errors[key]) {
      setErrors({ ...errors, [key]: undefined });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setErrors({});

    try {
      const res = await loginWithPassword(values.username.trim(), values.password);

      if (!res.success) {
        setErrors({ server: res.error || t('errorInvalid') });
        return;
      }

      // Successful login — redirect to dashboard
      await router.push('/admin');
    } catch {
      setErrors({ server: t('errorGeneric') });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface/30" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="w-full max-w-md px-6 py-8">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <Link href="/" className="group">
            <Image
              src="/images/logo.png"
              alt="Firuzo Logo"
              width={48}
              height={48}
              className="object-contain drop-shadow-sm group-hover:scale-110 transition-transform duration-300"
            />
          </Link>
        </div>

        {/* Card */}
        <div className="bg-surface rounded-2xl shadow-elev-2 border border-outline p-8">
          <h1 className="mb-2 text-2xl font-black text-ink">{t('login')}</h1>
          <p className="mb-6 text-sub text-sm">{t('errorRequired', { defaultMessage: 'لطفاً نام کاربری و رمز عبور را وارد کنید' })}</p>

          {/* Server error */}
          {errors.server && (
            <div className="mb-6 p-3 rounded-lg bg-rose-50/50 border border-rose-200/50 text-rose-800 text-sm flex items-start gap-3">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>{errors.server}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm font-bold text-ink">
                {t('username')}
              </Label>
              <Input
                id="username"
                type="text"
                autoComplete="username"
                autoFocus
                value={values.username}
                onChange={(e) => handleChange('username', e.target.value)}
                className={cn(
                  'text-sm',
                  errors.username && 'border-rose-500 focus:ring-rose-500',
                  isRtl && 'rtl:text-right'
                )}
                placeholder={t('username')}
                aria-invalid={Boolean(errors.username)}
                aria-describedby={errors.username ? 'username-error' : undefined}
              />
              {errors.username && (
                <p id="username-error" className="text-xs text-rose-500 font-medium">
                  {errors.username}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-bold text-ink">
                  {t('password')}
                </Label>
              </div>
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={values.password}
                onChange={(e) => handleChange('password', e.target.value)}
                className={cn(
                  'text-sm pr-10',
                  errors.password && 'border-rose-500 focus:ring-rose-500',
                  isRtl && 'rtl:text-right'
                )}
                placeholder={t('password')}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : undefined}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 end-0 mr-3 flex items-center px-2 text-sub hover:text-ink rtl:left rtl:mr-0"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
              {errors.password && (
                <p id="password-error" className="text-xs text-rose-500 font-medium">
                  {errors.password}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full py-3 text-lg font-black"
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="mr-2 rtl:ml-2 rtl:-mr-1 animate-spin" size={18} />
              ) : (
                <ArrowRight className="ml-2 rtl:ml-2 rtl:-ml-1" size={18} />
              )}
              {t('signIn')}
            </Button>
          </form>

        </div>

        <p className="mt-8 text-center text-sub text-sm">
          <Link href="/" className="mr-1 rtl:ml-1 text-brand font-bold hover:underline">
            {t('login', { defaultMessage: 'صفحه اصلی / Homepage' })}
          </Link>
        </p>
      </div>
    </div>
  );
}
