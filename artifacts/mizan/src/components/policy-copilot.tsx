import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Bot, CalendarPlus, MessageCircle, Send, X } from 'lucide-react';
import { Link } from 'wouter';
import { useApp } from '@/lib/store';
import { aed, useT } from '@/lib/i18n';
import { deadlineTasksForProfile, policyReply } from '@/lib/policy';
import { IMG, uid } from '@/lib/seed';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  vendors?: ReturnType<typeof policyReply>['vendors'];
  canAddDeadlines?: boolean;
};

export function PolicyCopilot() {
  const { state, update } = useApp();
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [added, setAdded] = useState(false);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const reply = policyReply(text, state.profile, lang === 'ar');
    setMessages((current) => [
      ...current,
      { id: uid(), role: 'user', text },
      { id: uid(), role: 'assistant', ...reply },
    ]);
    setDraft('');
    setAdded(false);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };
  const addDeadlines = () => {
    const tasks = deadlineTasksForProfile(state.profile);
    const existing = new Set(state.tasks.flatMap((task) => [task.id, task.suggestKey].filter(Boolean)));
    const missing = tasks.filter((task) => !existing.has(task.id) && !existing.has(task.suggestKey));
    if (!missing.length) {
      toast({ title: tasks.length ? t('Deadlines are already on your checklist', 'المواعيد موجودة بالفعل في قائمتكم') : t('No applicable deadlines found', 'لم يتم العثور على مواعيد مستحقة') });
      setAdded(true);
      return;
    }
    update((current) => ({ ...current, tasks: [...current.tasks, ...missing] }));
    setAdded(true);
    toast({ title: t('Deadlines added to your checklist', 'تمت إضافة المواعيد إلى قائمتكم') });
  };

  return (
    <>
      {open && (
        <section aria-label={t('Mizan AI Policy & Planning Copilot', 'مساعد ميزان للسياسات والتخطيط')} className="fixed inset-x-3 bottom-20 z-50 flex max-h-[min(42rem,calc(100dvh-6rem))] flex-col overflow-hidden rounded-3xl border border-gold/35 bg-background shadow-[var(--shadow-xl)] sm:inset-x-auto sm:end-5 sm:w-[min(26rem,calc(100vw-2rem))]">
          <header className="flex items-center gap-3 bg-forest px-4 py-3 text-ivory">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gold/15 text-gold"><Bot className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold">{t('Mizan AI Policy & Planning Copilot', 'مساعد ميزان للسياسات والتخطيط')}</h2>
              <p className="text-[11px] text-ivory/65">{t('Grounded in your profile and UAE data seeds', 'يعتمد على ملفكم وبيانات الإمارات')}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label={t('Close assistant', 'إغلاق المساعد')} className="rounded-full p-2 hover:bg-ivory/10"><X className="h-4 w-4" /></button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-3" aria-live="polite">
            {messages.length === 0 && <p className="rounded-2xl bg-gold/10 p-3 text-sm text-forest">{t('Ask about grant eligibility, a legal deadline, a vendor match, or paste a quote for a benchmark review.', 'اسألوا عن أهلية المنح والمواعيد القانونية أو مطابقة المزودين، أو أرسلوا عرض سعر لمراجعته.')}</p>}
            {messages.map((message) => (
              <article key={message.id} className={cn('max-w-[95%] rounded-2xl p-3 text-sm', message.role === 'user' ? 'ms-auto bg-forest text-ivory' : 'bg-muted text-forest')} dir={/[\u0600-\u06ff]/.test(message.text) ? 'rtl' : 'auto'}>
                <p className="whitespace-pre-line leading-relaxed">{message.text}</p>
                {message.canAddDeadlines && (
                  <button type="button" data-testid="button-add-policy-deadlines" onClick={addDeadlines} disabled={added} className="mt-3 inline-flex h-9 items-center gap-2 rounded-full bg-gold px-3 text-xs font-medium text-forest disabled:opacity-60">
                    <CalendarPlus className="h-4 w-4" />{added ? t('Deadlines added', 'تمت إضافة المواعيد') : t('Add Deadlines to Checklist', 'إضافة المواعيد إلى القائمة')}
                  </button>
                )}
                {!!message.vendors?.length && <div className="mt-3 grid gap-2">
                  {message.vendors.map((vendor) => (
                    <Link key={vendor.id} href={`/vendors/${vendor.id}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl border border-border bg-card p-2 text-start hover:border-gold">
                      <img src={IMG(vendor.img)} alt="" className="h-14 w-16 shrink-0 rounded-lg object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-forest">{lang === 'ar' ? vendor.nameAr : vendor.name}</span>
                        <span className="block truncate text-[10px] text-muted-foreground">{vendor.city[lang]} · {vendor.area}</span>
                        <span className="block text-[10px] text-forest">{vendor.priceFromAED === null ? t('Contact for pricing', 'يرجى التواصل لمعرفة السعر') : `${t('From', 'ابتداءً من')} ${aed(vendor.priceFromAED, lang)}${vendor.cat === 'venue' ? ` / ${t('guest', 'ضيف')}` : ''}`}</span>
                        {vendor.priceIsEstimate && <span className="mt-1 inline-block rounded-full bg-gold/15 px-2 py-0.5 text-[9px] text-[#8a6a3a]">{t('Estimated market rate', 'سعر السوق تقديري')}</span>}
                      </span>
                    </Link>
                  ))}
                </div>}
              </article>
            ))}
          </div>
          <form onSubmit={submit} className="flex items-end gap-2 border-t border-border p-3">
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onKeyDown} rows={2} maxLength={2000} placeholder={t('Ask or paste a vendor quote…', 'اسألوا أو الصقوا عرض سعر…')} aria-label={t('Message the copilot', 'أرسلوا رسالة للمساعد')} className="min-h-11 flex-1 resize-none rounded-2xl border border-input bg-ivory/60 px-3 py-2 text-sm text-forest outline-none focus:border-gold focus:ring-2 focus:ring-gold/25" />
            <button type="submit" disabled={!draft.trim()} aria-label={t('Send message', 'إرسال الرسالة')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-ivory disabled:opacity-40"><Send className="h-4 w-4" /></button>
          </form>
        </section>
      )}
      {!open && <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-label={t('Open Mizan planning copilot', 'فتح مساعد ميزان للتخطيط')} className="fixed bottom-20 end-4 z-[51] inline-flex h-12 items-center gap-2 rounded-full border border-gold/50 bg-forest px-4 text-sm font-medium text-ivory shadow-[var(--shadow-lg)] hover:bg-forest-2 lg:bottom-5 lg:end-6">
        <MessageCircle className="h-4 w-4 text-gold" />{t('Mizan AI', 'مساعد ميزان')}
      </button>}
    </>
  );
}
