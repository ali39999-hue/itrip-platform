'use client';

import { useState, useEffect, useCallback } from 'react';
import { useLocale } from 'next-intl';
import { MessageCircle, RefreshCw, Phone, User, StickyNote } from 'lucide-react';
import { lt } from '@/lib/lt';
import {
  listLeadsAdminAction,
  getLeadDetailAction,
  updateLeadStatusAction,
  addLeadNoteAction,
  type AdminLeadRow,
  LEAD_STATUSES,
} from '@/actions/leads';
import {
  ErpAlert,
  ErpBadge,
  ErpEmptyState,
  ErpPageHeader,
  ErpSectionCard,
  ErpTabs,
  erpFieldCls,
  erpLabelCls,
  erpGhostBtnCls,
} from '@/components/admin/erp-ui';
import { cn } from '@/lib/utils';

const STATUS_LABELS: Record<string, { fa: string; en: string; tone: 'rose' | 'brand' | 'green' | 'neutral' | 'gold' }> = {
  NEW: { fa: 'جدید', en: 'New', tone: 'rose' },
  IN_PROGRESS: { fa: 'در حال پیگیری', en: 'In progress', tone: 'brand' },
  CALLED: { fa: 'تماس گرفته‌شده', en: 'Called', tone: 'gold' },
  COMPLETED: { fa: 'تکمیل‌شده', en: 'Completed', tone: 'green' },
  CANCELLED: { fa: 'لغوشده', en: 'Cancelled', tone: 'neutral' },
};

type FilterTab = 'ALL' | (typeof LEAD_STATUSES)[number];

export default function AdminLeadsPage() {
  const locale = useLocale();
  const [leads, setLeads] = useState<AdminLeadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  const detail = leads.find((l) => l.id === selectedId) ?? null;
  const [detailData, setDetailData] = useState<
    Awaited<ReturnType<typeof getLeadDetailAction>> | null
  >(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const rows = await listLeadsAdminAction(filter === 'ALL' ? undefined : filter);
      setLeads(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در بارگذاری');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedId) {
      setDetailData(null);
      return;
    }
    getLeadDetailAction(selectedId).then(setDetailData);
  }, [selectedId]);

  const changeStatus = async (leadId: string, status: string) => {
    const res = await updateLeadStatusAction({ leadId, status });
    if (res.ok) {
      await loadData();
      if (selectedId === leadId) getLeadDetailAction(leadId).then(setDetailData);
    }
  };

  const addNote = async () => {
    if (!selectedId || !note.trim()) return;
    setAddingNote(true);
    const res = await addLeadNoteAction({ leadId: selectedId, content: note.trim() });
    setAddingNote(false);
    if (res.ok) {
      setNote('');
      getLeadDetailAction(selectedId).then(setDetailData);
      await loadData();
    }
  };

  const t = (fa: string, en: string) => lt(locale, { fa, en, ar: en, zh: en, ru: en });

  const tabs: FilterTab[] = ['ALL', ...LEAD_STATUSES];

  return (
    <div className="space-y-5">
      <ErpPageHeader
        eyebrow={t('CRM ساد', 'Simple CRM')}
        title={t('درخواست‌های مشتریان', 'Customer Requests')}
        description={t('مشاهده، پیگیری و یادداشت روی درخواست‌های استعلام قیمت', 'View, track and annotate price-inquiry requests')}
        icon={<MessageCircle size={20} aria-hidden="true" />}
        actions={
          <button type="button" onClick={loadData} className={erpGhostBtnCls}>
            <RefreshCw size={14} aria-hidden="true" />
            {t('تازه‌سازی', 'Refresh')}
          </button>
        }
      />

      {error && (
        <ErpAlert tone="error" onDismiss={() => setError(null)}>
          {error}
        </ErpAlert>
      )}

      <ErpTabs<FilterTab>
        ariaLabel={t('فیلتر وضعیت', 'Status filter')}
        value={filter}
        onChange={(v) => setFilter(v)}
        options={tabs.map((tab) => ({
          id: tab,
          label: tab === 'ALL' ? t('همه', 'All') : STATUS_LABELS[tab]?.fa ?? tab,
          count: tab === 'ALL' ? leads.length : leads.filter((l) => l.status === tab).length,
        }))}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        {/* Lead list */}
        <ErpSectionCard title={t('فهرست درخواست‌ها', 'Requests')} bodyClassName="p-0" padded={false} className="xl:col-span-3">
          {loading ? (
            <div className="p-6 text-sm text-sub">{t('در حال بارگذاری…', 'Loading…')}</div>
          ) : leads.length === 0 ? (
            <ErpEmptyState
              icon={<MessageCircle size={24} aria-hidden="true" />}
              title={t('درخواستی ثبت نشده است', 'No requests yet')}
              description={t('وقتی مشتری‌ها استعلام قیمت ثبت کنند اینجا نمایش داده می‌شود', 'Requests appear here when customers submit price inquiries')}
            />
          ) : (
            <ul className="divide-y divide-line/50">
              {leads.map((l) => {
                const active = l.id === selectedId;
                const s = STATUS_LABELS[l.status];
                return (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(l.id)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 px-4 py-3 text-start transition hover:bg-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                        active && 'bg-mint/40',
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-ink">
                          {l.name}
                          {l.companyName ? <span className="ml-2 text-[11px] font-medium text-sub">· {l.companyName}</span> : null}
                        </p>
                        <p className="truncate text-[11px] text-sub">
                          <Phone size={11} className="inline" aria-hidden="true" /> {l.phone}
                          {l.productName ? ` · ${l.productName}` : ''}
                        </p>
                      </div>
                      <ErpBadge tone={s?.tone ?? 'neutral'} dot>
                        {s?.fa ?? l.status}
                      </ErpBadge>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </ErpSectionCard>

        {/* Detail panel */}
        <ErpSectionCard
          title={detail ? detail.name : t('جزئیات درخواست', 'Request detail')}
          subtitle={detailData ? detailData.createdAt : undefined}
          className="xl:col-span-2"
        >
          {!detail || !detailData ? (
            <ErpEmptyState
              icon={<User size={24} aria-hidden="true" />}
              title={t('یک درخواست را انتخاب کنید', 'Select a request')}
            />
          ) : (
            <div className="space-y-4">
              <dl className="grid gap-2 text-xs">
                <div>
                  <dt className="font-black text-sub">{t('تلفن', 'Phone')}</dt>
                  <dd className="font-bold text-ink" dir="ltr">{detail.phone}</dd>
                </div>
                {detailData.companyName && (
                  <div>
                    <dt className="font-black text-sub">{t('شرکت', 'Company')}</dt>
                    <dd className="font-bold text-ink">{detailData.companyName}</dd>
                  </div>
                )}
                {detailData.subject && (
                  <div>
                    <dt className="font-black text-sub">{t('موضوع', 'Subject')}</dt>
                    <dd className="font-bold text-ink">{detailData.subject}</dd>
                  </div>
                )}
                {detailData.productName && (
                  <div>
                    <dt className="font-black text-sub">{t('محصول', 'Product')}</dt>
                    <dd className="font-bold text-ink">{detailData.productName}</dd>
                  </div>
                )}
                {detailData.description && (
                  <div>
                    <dt className="font-black text-sub">{t('توضیحات', 'Description')}</dt>
                    <dd className="text-ink">{detailData.description}</dd>
                  </div>
                )}
              </dl>

              <div>
                <label className={erpLabelCls} htmlFor="lead-status">{t('وضعیت', 'Status')}</label>
                <select
                  id="lead-status"
                  className={erpFieldCls}
                  value={detail.status}
                  onChange={(e) => changeStatus(detail.id, e.target.value)}
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]?.fa ?? s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Internal notes */}
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-black text-sub uppercase">
                  <StickyNote size={13} aria-hidden="true" />
                  {t('یادداشت‌های داخلی', 'Internal notes')}
                </h4>
                <div className="mb-3 space-y-2">
                  {detailData.notes.map((n) => (
                    <div key={n.id} className="rounded-xl border border-line bg-soft/40 p-2.5 text-xs">
                      <p className="font-bold text-ink">{n.content}</p>
                      <p className="mt-1 text-[10px] text-sub">
                        {n.authorName ?? t('ناشناس', 'Unknown')} · {n.createdAt}
                      </p>
                    </div>
                  ))}
                  {detailData.notes.length === 0 && (
                    <p className="text-[11px] text-sub">{t('یادداشتی ثبت نشده', 'No notes yet')}</p>
                  )}
                </div>
                <textarea
                  rows={2}
                  className={erpFieldCls}
                  placeholder={t('یادداشت جدید برای تیم…', 'New note for the team…')}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <button
                  type="button"
                  onClick={addNote}
                  disabled={addingNote || !note.trim()}
                  className={cn(erpGhostBtnCls, 'mt-2 w-full')}
                >
                  <StickyNote size={14} aria-hidden="true" />
                  {t('ثبت یادداشت', 'Add note')}
                </button>
              </div>
            </div>
          )}
        </ErpSectionCard>
      </div>
    </div>
  );
}
