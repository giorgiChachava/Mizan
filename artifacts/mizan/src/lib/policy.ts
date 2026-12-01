import { benchmarkSeed, grantSeed } from '@/data';
import { BENCHMARK_TIERS, VENDORS, VENDOR_CATS, benchmarkTasks, type Vendor, type VendorCat } from './seed';
import type { BudgetCatId, Profile } from './types';

type Status = 'meets' | 'does_not_meet' | 'unknown';
type GrantProgramme = (typeof grantSeed.programmes)[number];

const emirateName: Record<string, string> = {
  abu_dhabi: 'Abu Dhabi', dubai: 'Dubai', sharjah: 'Sharjah', ajman: 'Ajman',
  ras_al_khaimah: 'Ras Al Khaimah', fujairah: 'Fujairah', umm_al_quwain: 'Umm Al Quwain',
};

function ruleResults(programme: GrantProgramme, profile: Profile): { label: string; status: Status }[] {
  if (!('eligibility_rules' in programme) || !programme.eligibility_rules) return [];
  const rules = programme.eligibility_rules as Record<string, unknown>;
  const results: { label: string; status: Status }[] = [];
  for (const [key, required] of Object.entries(rules)) {
    if (required !== true && typeof required !== 'number') continue;
    let actual: boolean | number | null | undefined;
    let minimum = false;
    let label = key.replaceAll('_', ' ');
    if (key === 'both_uae_nationals') actual = profile.bothUaeNationals;
    else if (key === 'groom_min_age' || key === 'groom_min_age_at_application') { actual = profile.groomAge; minimum = true; label = 'groom age'; }
    else if (key === 'bride_min_age' || key === 'bride_min_age_at_marriage') { actual = profile.brideAge; minimum = true; label = 'bride age'; }
    else if (key === 'groom_net_monthly_income_max_aed' || key === 'monthly_salary_max_aed') { actual = profile.groomMonthlyIncome; label = 'groom monthly income'; }
    else if (key === 'monthly_salary_max_aed_after_pension') { actual = profile.groomMonthlyIncome; label = 'groom monthly salary after pension'; }
    else if (key === 'first_marriage_groom' || key === 'first_marriage_husband') { actual = profile.firstMarriage; label = 'first marriage'; }
    else if (key === 'husband_abu_dhabi_family_book') actual = profile.abuDhabiFamilyBook;
    else if (key === 'husband_employed') actual = profile.husbandEmployed;
    else if (key === 'creditworthiness_approved') actual = profile.creditworthinessApproved;
    else if (key === 'medeem_marriage_model_required' || key === 'premarital_programme_completed') actual = profile.medeEmProgrammeCompleted;
    else if (key === 'husband_citizen_or_resident_of_abu_dhabi') actual = profile.husbandAbuDhabiResident;
    else if (key === 'sharjah_citizen') actual = null;
    else if (key === 'no_prior_grant_or_group_wedding') actual = profile.noPriorGrantOrGroupWedding;
    else if (key === 'must_apply_for_federal_grant_first') actual = profile.federalGrantApplied;
    else if (key === 'once_only') actual = profile.noPriorAdLoan;
    else {
      results.push({ label, status: 'unknown' });
      continue;
    }

    const threshold = typeof required === 'number' ? required : undefined;
    let status: Status = 'unknown';
    if (typeof actual === 'boolean') status = actual ? 'meets' : 'does_not_meet';
    if (typeof actual === 'number' && threshold !== undefined) {
      status = minimum ? (actual >= threshold ? 'meets' : 'does_not_meet') : (actual <= threshold ? 'meets' : 'does_not_meet');
    }
    results.push({ label: threshold === undefined ? label : `${label} ${minimum ? `≥ ${threshold}` : `≤ AED ${threshold.toLocaleString('en-US')}`}`, status });
  }
  return results;
}

export function grantStatus(programme: GrantProgramme, profile: Profile): Status {
  const results = ruleResults(programme, profile);
  if (results.some((result) => result.status === 'does_not_meet')) return 'does_not_meet';
  return results.length > 0 && results.every((result) => result.status === 'meets') ? 'meets' : 'unknown';
}

function benefitSummary(programme: GrantProgramme, arabic = false): string {
  const benefit = 'benefit' in programme ? programme.benefit as Record<string, unknown> : {};
  if (typeof benefit.amount_aed === 'number') return arabic ? `منحة ${benefit.amount_aed.toLocaleString('ar-AE')} درهم` : `AED ${benefit.amount_aed.toLocaleString('en-US')} grant`;
  if (typeof benefit.amount_max_aed === 'number') return arabic ? `قرض بلا فوائد حتى ${benefit.amount_max_aed.toLocaleString('ar-AE')} درهم` : `up to AED ${benefit.amount_max_aed.toLocaleString('en-US')} interest-free loan`;
  if (typeof benefit.marriage_grant_aed === 'number') {
    if (arabic) {
      const furniture = typeof benefit.furniture_grant_aed === 'number' ? ` + منحة أثاث ${benefit.furniture_grant_aed.toLocaleString('ar-AE')} درهم` : '';
      return `منحة زواج ${benefit.marriage_grant_aed.toLocaleString('ar-AE')} درهم${furniture}`;
    }
    const furniture = typeof benefit.furniture_grant_aed === 'number' ? ` + AED ${benefit.furniture_grant_aed.toLocaleString('en-US')} furniture grant` : '';
    return `AED ${benefit.marriage_grant_aed.toLocaleString('en-US')} marriage grant${furniture}`;
  }
  if (programme.id === 'dubai_weddings') return arabic ? 'قاعات ودعم عيني؛ لا يحدد المصدر مبلغاً نقدياً' : 'venue and in-kind support; the seed does not specify a cash amount';
  return arabic ? 'مزايا عينية أو برنامجية؛ لا يحدد المصدر مبلغاً نقدياً' : 'in-kind / programme benefits; no cash amount specified in the seed';
}

const statusText = (status: Status, arabic = false) => {
  if (arabic) return status === 'meets' ? 'تستوفي الشروط المعروفة' : status === 'does_not_meet' ? 'لا تستوفي شرطاً واحداً على الأقل' : 'تحتاج إلى معلومات إضافية';
  return status === 'meets' ? 'meets listed checks' : status === 'does_not_meet' ? 'does not meet at least one listed check' : 'needs more information';
};

export function grantReply(profile: Profile, arabic: boolean): string {
  const federal = grantSeed.programmes.find((p) => p.id === 'federal_marriage_grant');
  const adLoan = grantSeed.programmes.find((p) => p.id === 'ad_marriage_loan');
  const federalDeadlines = federal && 'deadlines' in federal ? federal.deadlines as Record<string, number> : {};
  const adDeadlines = adLoan && 'deadlines' in adLoan ? adLoan.deadlines as Record<string, number> : {};
  const grantMonths = federalDeadlines.apply_within_months_of_contract;
  const loanMonths = adDeadlines.apply_within_months_of_contract;
  const federalBenefit = federal && 'benefit' in federal ? federal.benefit as Record<string, unknown> : {};
  const federalAmount = typeof federalBenefit.amount_aed === 'number' ? federalBenefit.amount_aed : null;
  const mahrAdvanceCap = grantSeed.legal_constants.mahr_advance_max_aed;
  const mahrDeferredCap = grantSeed.legal_constants.mahr_deferred_max_aed;
  const mahrTotalCap = grantSeed.legal_constants.mahr_total_max_aed;
  if (arabic) {
    const selected = emirateName[profile.emirate] ?? profile.emirate;
    const programmes = grantSeed.programmes.map((p) => `• ${p.name_ar} — ${benefitSummary(p, true)}؛ ${statusText(grantStatus(p, profile), true)}.`).join('\n');
    const screening = profile.marriageTrack === 'sharia'
      ? `الفحص الطبي قبل الزواج إلزامي لمسار الزواج الشرعي، والشهادة صالحة لمدة ${grantSeed.legal_constants.premarital_screening.certificate_validity_months} أشهر؛ خططوا له قريباً من موعد العقد.`
      : 'الفحص الطبي قبل الزواج غير مطلوب لمسار الزواج المدني وفق بيانات المصدر.';
    const grantDeadline = grantMonths === undefined ? '—' : grantMonths.toLocaleString('ar-AE');
    const loanDeadline = loanMonths === undefined ? '—' : loanMonths.toLocaleString('ar-AE');
    const grantAmountLabel = federalAmount === null ? '' : ` (منحة ${federalAmount.toLocaleString('ar-AE')} درهم)`;
    return `البرامج حسب البيانات المرفقة (إمارة الملف: ${selected}):\n${programmes}\n\nالمواعيد: التقديم للمنحة الاتحادية${grantAmountLabel} خلال ${grantDeadline} أشهر من العقد؛ طلب قرض أبوظبي خلال ${loanDeadline} شهراً. ${screening}\nحد المهر الإجمالي ${mahrTotalCap.toLocaleString('ar-AE')} درهم (مقدم ${mahrAdvanceCap.toLocaleString('ar-AE')} ومؤخر ${mahrDeferredCap.toLocaleString('ar-AE')}) وفق الثوابت القانونية المرفقة.\nهذه بيانات إرشادية؛ تحققوا من الشروط والمبالغ عبر بوابات الجهات قبل التقديم.`;
  }
  const selected = emirateName[profile.emirate] ?? profile.emirate;
  const programmes = grantSeed.programmes.map((p) => {
    const results = ruleResults(p, profile);
    const checks = results.slice(0, 4).map((r) => `${r.label}: ${r.status.replaceAll('_', ' ')}`).join('; ');
    return `• ${p.name_en} — ${benefitSummary(p)}. ${statusText(grantStatus(p, profile))}${checks ? ` (${checks})` : ''}.`;
  }).join('\n');
  const screening = profile.marriageTrack === 'sharia'
    ? `Premarital screening is mandatory for Sharia marriages; the certificate expires after ${grantSeed.legal_constants.premarital_screening.certificate_validity_months} months, so schedule it within three months of the marriage process.`
    : 'Premarital screening is not required for the civil track in the supplied legal constants.';
  const grantAmountLabel = federalAmount === null ? 'federal grant' : `AED ${federalAmount.toLocaleString('en-US')} federal grant`;
  return `Grant and programme review for your ${selected} profile:\n${programmes}\n\nKey deadlines: apply for the ${grantAmountLabel} within ${grantMonths ?? '—'} months of the contract; the Abu Dhabi loan application window is ${loanMonths ?? '—'} months. ${screening}\nMahr total is capped at AED ${mahrTotalCap.toLocaleString('en-US')} (advance AED ${mahrAdvanceCap.toLocaleString('en-US')} + deferred AED ${mahrDeferredCap.toLocaleString('en-US')}) under the supplied legal constants.\nEligibility is a screening against the supplied rules, not an approval. Verify current requirements and amounts with the listed government portals before applying.`;
}

export function deadlineTasksForProfile(profile: Profile) {
  const applicableIds = new Set<string>();
  const federal = grantSeed.programmes.find((p) => p.id === 'federal_marriage_grant');
  if (federal && grantStatus(federal, profile) !== 'does_not_meet') {
    applicableIds.add('grant_deadline');
    applicableIds.add('grant_proof');
  }
  const adLoan = grantSeed.programmes.find((p) => p.id === 'ad_marriage_loan');
  if (profile.emirate === 'abu_dhabi' && adLoan && grantStatus(adLoan, profile) !== 'does_not_meet') applicableIds.add('ad_loan_deadline');
  if (profile.marriageTrack === 'sharia') applicableIds.add('medical_screening');
  return benchmarkTasks(profile).filter((task) => applicableIds.has(task.suggestKey ?? ''));
}

function requestedCategory(text: string): VendorCat | null {
  const s = text.toLowerCase();
  if (/photo|video|photograph|film|تصوير|مصورة|فيديو/.test(s)) return 'photo_video';
  if (/cater|food|halal|طعام|ضيافة|حلال/.test(s)) return 'catering';
  if (/kosha|floral|decor|stage|كوشة|زهور|ديكور/.test(s)) return 'kosha_floral';
  if (/couture|dress|bridal|gown|فستان|أزياء العروس/.test(s)) return 'couture';
  if (/kandura|tailor|bisht|كندورة|خياطة/.test(s)) return 'groom_tailoring';
  if (/entertain|zaffa|oud|زفة|ترفيه/.test(s)) return 'entertainment';
  if (/venue|hall|hotel|قاعة|مكان/.test(s)) return 'venue';
  return null;
}

function requestedEmirate(text: string, fallback: string): string {
  const s = text.toLowerCase();
  if (/abu dhabi|أبوظبي|ابوظبي/.test(s)) return 'abu_dhabi';
  if (/dubai|دبي/.test(s)) return 'dubai';
  if (/sharjah|الشارقة/.test(s)) return 'sharjah';
  if (/ajman|عجمان/.test(s)) return 'ajman';
  if (/ras al khaimah|رأس الخيمة/.test(s)) return 'ras_al_khaimah';
  if (/fujairah|الفجيرة/.test(s)) return 'fujairah';
  if (/umm al quwain|أم القيوين/.test(s)) return 'umm_al_quwain';
  return fallback;
}

function requestedTags(text: string): string[] {
  const s = text.toLowerCase();
  const aliases: Record<string, string[]> = {
    female_only_team: ['female only', 'female-only', 'ladies only', 'women team', 'فريق نسائي', 'نساء فقط'],
    government_subsidised: ['government subsid', 'subsidised', 'medeem', 'cda hall', 'مديم', 'مدعوم'],
    separate_halls: ['separate hall', 'separate halls', 'separate reception', 'قاعة منفصلة', 'قاعات منفصلة'],
    halal_only: ['halal only', 'halal', 'حلال'],
  };
  return Object.entries(aliases)
    .filter(([tag, phrases]) => s.includes(tag) || phrases.some((phrase) => s.includes(phrase)))
    .map(([tag]) => tag);
}

function budgetFromText(text: string): number | null {
  const m = text.match(/(?:aed|د\.?\s?إ|درهم)\s*([\d,]+(?:\.\d+)?)/i) ?? text.match(/([\d,]+(?:\.\d+)?)\s*(?:aed|د\.?\s?إ|درهم)/i);
  if (!m) return null;
  const n = Number(m[1].replaceAll(',', ''));
  return Number.isFinite(n) ? n : null;
}

export function findVendors(text: string, profile: Profile): Vendor[] {
  const category = requestedCategory(text);
  const emirate = requestedEmirate(text, profile.emirate);
  const tags = requestedTags(text);
  const budget = budgetFromText(text);
  return VENDORS.filter((vendor) => {
    if (category && vendor.cat !== category) return false;
    if (vendor.emirate !== emirate) return false;
    if (budget !== null) {
      const max = vendor.cat === 'venue' ? budget / Math.max(1, profile.guests) : budget;
      if (vendor.priceFromAED !== null && vendor.priceFromAED > max) return false;
    }
    if (tags.some((tag) => !vendor.tags.includes(tag))) return false;
    if (profile.receptionFormat === 'separate' && /female|ladies|women|privacy|خصوصية|نسائي/.test(text.toLowerCase())) {
      if (!vendor.tags.some((tag) => ['female_only_team', 'separate_halls', 'ladies_only_rooms'].includes(tag))) return false;
    }
    return true;
  }).slice(0, 5);
}

function categoryBudgetId(category: ReturnType<typeof requestedCategory>): { id: string; cat: BudgetCatId } | null {
  if (!category) return null;
  const meta = VENDOR_CATS[category];
  const idByCategory: Record<string, string> = {
    venue: 'venue_catering', catering: 'venue_catering', kosha_floral: 'kosha_decor',
    photo_video: 'photo_video', couture: 'attire_beauty', groom_tailoring: 'attire_beauty',
    entertainment: 'entertainment_zaffa',
  };
  return { id: idByCategory[category], cat: meta.budget };
}

function benchmarkAllocation(categoryId: string, budget: number, separateReceptions: boolean): number | null {
  const tier = BENCHMARK_TIERS.reduce((best, candidate) => {
    const distance = budget < candidate.total_min ? candidate.total_min - budget : budget > candidate.total_max ? budget - candidate.total_max : 0;
    const bestDistance = budget < best.total_min ? best.total_min - budget : budget > best.total_max ? budget - best.total_max : 0;
    return distance < bestDistance ? candidate : best;
  }, BENCHMARK_TIERS[0]);
  const category = benchmarkSeed.allocation_pct.categories.find((item) => item.id === categoryId);
  if (!category) return null;
  const percent = category.pct[tier.id as keyof typeof category.pct];
  const separateMultiplier = categoryId === 'venue_catering' && separateReceptions
    ? (benchmarkSeed.allocation_pct.separate_receptions_multiplier[0] + benchmarkSeed.allocation_pct.separate_receptions_multiplier[1]) / 2
    : 1;
  return budget * percent * separateMultiplier / 100;
}

function quoteAmount(text: string): number | null {
  const explicit = budgetFromText(text);
  if (explicit !== null) return explicit;
  const values = [...text.matchAll(/\b(\d{1,3}(?:,\d{3})+|\d{4,})\b/g)]
    .map((match) => Number(match[1].replaceAll(',', '')))
    .filter((value) => Number.isFinite(value) && value >= 500);
  return values.length ? Math.max(...values) : null;
}

export function auditQuote(text: string, profile: Profile, arabic = false): string | null {
  const mentionsMahr = /mahr|مهر/i.test(text);
  const isQuoteRequest = /quote|quotation|vendor|عرض|سعر|فاتورة|proposal/i.test(text);
  if (!isQuoteRequest && !(mentionsMahr && quoteAmount(text) !== null)) return null;
  const amount = quoteAmount(text);
  const category = requestedCategory(text) ?? (/mahr|مهر/i.test(text) ? 'couture' : null);
  if (/mahr|مهر/i.test(text)) {
    if (amount === null) return arabic ? 'تعذر تحديد مبلغ المهر. أرسلوا المبلغ بالدرهم للتحقق من الحد القانوني.' : 'I could not identify the Mahr amount. Include the amount in AED so I can check the legal cap.';
    const cap = grantSeed.legal_constants.mahr_total_max_aed;
    if (arabic) return amount > cap
      ? `فحص المهر: ${amount.toLocaleString('ar-AE')} درهم يتجاوز الحد الإجمالي المحدد ${cap.toLocaleString('ar-AE')} درهم.`
      : `فحص المهر: ${amount.toLocaleString('ar-AE')} درهم ضمن الحد الإجمالي المحدد ${cap.toLocaleString('ar-AE')} درهم.`;
    return amount > cap
      ? `Mahr check: AED ${amount.toLocaleString('en-US')} exceeds the configured legal cap of AED ${cap.toLocaleString('en-US')} (Federal Law No. 21 of 1997 in the supplied seed).`
      : `Mahr check: AED ${amount.toLocaleString('en-US')} is within the configured AED ${cap.toLocaleString('en-US')} total cap.`;
  }
  if (amount === null || !category) {
    return arabic
      ? 'تعذر تحديد مبلغ العرض وفئته بدقة. أرسلوا نوع الخدمة (مثل القاعة أو الضيافة أو التصوير) والمبلغ بالدرهم للمقارنة مع مخصصات الميزانية.'
      : 'I could not reliably identify both the quote amount and service category. Paste a category (for example venue, catering, photography) and an AED amount; I will compare it with the benchmark allocation.';
  }
  const meta = categoryBudgetId(category);
  const recommended = meta ? benchmarkAllocation(meta.id, profile.budget, profile.receptionFormat === 'separate') : null;
  const amountText = amount.toLocaleString(arabic ? 'ar-AE' : 'en-US');
  const recommendedText = recommended === null ? '' : Math.round(recommended / ((category === 'venue' || category === 'catering') ? 2 : 1)).toLocaleString(arabic ? 'ar-AE' : 'en-US');
  const parts = [arabic ? `العرض: ${amountText} درهم لخدمة ${VENDOR_CATS[category].ar}.` : `Quote: AED ${amountText} for ${VENDOR_CATS[category].en}.`];
  if (recommended !== null) {
    const categoryLimit = category === 'venue' || category === 'catering' ? recommended / 2 : recommended;
    if (arabic) parts.push(amount > categoryLimit
      ? `يتجاوز العرض الحصة الإرشادية للفئة في البيانات المرجعية (نحو ${recommendedText} درهم من ميزانيتكم).`
      : `العرض ضمن الحصة الإرشادية للفئة (نحو ${recommendedText} درهم).`);
    else parts.push(amount > categoryLimit
      ? `This is above the benchmark's recommended category share (about AED ${recommendedText} of your AED ${profile.budget.toLocaleString('en-US')} plan).`
      : `This is within the benchmark's recommended category share (about AED ${recommendedText}).`);
  }
  const mentionsPrivacy = /separate hall|separate halls|ladies.?only|female.?only|women.?only|no photography|قاعة منفصلة|نسائي/i.test(text);
  const deniesPrivacy = /\b(no|without|not included|excluding)\b.{0,60}\b(female|ladies|women|separate|privacy|photography)\b|لا.{0,40}(فريق نسائي|قاعة منفصلة|التصوير)/i.test(text);
  const privacyInclusion = mentionsPrivacy && !deniesPrivacy;
  if (profile.receptionFormat === 'separate' && (category === 'venue' || category === 'catering' || category === 'photo_video') && !privacyInclusion) {
    parts.push(arabic ? 'لا يتضمن النص ذكراً لفريق نسائي أو قاعة منفصلة/اشتراطات الخصوصية؛ يرجى تأكيد ذلك كتابياً قبل قبول العرض.' : 'No ladies-only team or separate-hall/privacy inclusion is stated; confirm this explicitly before accepting the quote.');
  }
  parts.push(arabic ? 'المخصصات المرجعية إرشادات تخطيطية وليست عرض سعر سوقياً أو حكماً قانونياً.' : 'Benchmark allocations are planning guidance, not a market quote or legal determination.');
  return parts.join(' ');
}

export function policyReply(message: string, profile: Profile, rtl: boolean) {
  const arabic = rtl || /[\u0600-\u06ff]/.test(message);
  const quote = auditQuote(message, profile, arabic);
  if (quote) return { text: arabic ? `مراجعة العرض: ${quote}` : quote, vendors: [], canAddDeadlines: false };
  if (/grant|eligib|deadline|legal|screening|mahr|منحة|أهلية|موعد|قانون|الفحص|مهر/i.test(message)) {
    return { text: grantReply(profile, arabic), vendors: [], canAddDeadlines: true };
  }
  if (/vendor|venue|cater|photo|photograph|decor|kosha|find|recommend|match|مزود|قاعة|ضيافة|تصوير|ديكور|ابحث|اقترح/i.test(message)) {
    const vendors = findVendors(message, profile);
    const targetEmirate = emirateName[requestedEmirate(message, profile.emirate)] ?? profile.emirate;
    return {
      text: arabic
        ? vendors.length ? `هذه خيارات من قاعدة المزودين في ${targetEmirate}. الأسعار المعروضة تقديرية عند توضيح ذلك؛ افتحوا البطاقة للتفاصيل.` : 'لم أجد مطابقات وفق الإمارة والفئة والميزانية والسمات المطلوبة. جرّبوا توسيع نطاق البحث.'
        : vendors.length ? `Here are data-backed matches in ${targetEmirate}. Listed prices are estimates where marked; open a card for details.` : 'No vendors match the requested emirate, category, budget and cultural tags. Try broadening the filters.',
      vendors,
      canAddDeadlines: false,
    };
  }
  return {
    text: arabic
      ? `أنا مساعد ميزان للتخطيط والسياسات. يمكنني مراجعة المنح والمواعيد، مطابقة المزودين في ${emirateName[profile.emirate] ?? profile.emirate}، أو تدقيق عرض سعر مقابل ميزانيتكم البالغة ${profile.budget.toLocaleString('en-US')} درهم.`
      : `I’m the Mizan policy and planning copilot. Ask about grants and deadlines, vendor matches in ${emirateName[profile.emirate] ?? profile.emirate}, or paste a quote to compare it with your AED ${profile.budget.toLocaleString('en-US')} plan.`,
    vendors: [],
    canAddDeadlines: false,
  };
}
