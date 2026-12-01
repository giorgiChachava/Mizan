import type { AppState, Bi, BlueprintCat, BudgetCat, BudgetCatId, InvitationDraft, Priority, Profile, Service, Task } from './types';
import { benchmarkSeed, vendorSeed } from '@/data';

export const IMG = (n: string) => `${import.meta.env.BASE_URL}images/${n}.jpg`;

const iso = (d: Date) => {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
export const todayISO = () => iso(new Date());
export const addDays = (days: number, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + days); return iso(d); };
export const addMonths = (months: number, from = new Date()) => { const d = new Date(from); d.setMonth(d.getMonth() + months); return iso(d); };
export const uid = () => Math.random().toString(36).slice(2, 10);

export const CAT_COLORS: Record<BudgetCatId, string> = {
  venue: '#173B35', catering: '#B99A62', decoration: '#5d8a7f', photo: '#2f5f57', clothing: '#cbb994', jewellery: '#8a6a3a', invitations: '#9fb5ad', other: '#a5553f',
};

export type VendorCat = (typeof vendorSeed.vendors)[number]['category'];
export const VENDOR_CATS: Record<VendorCat, Bi & { budget: BudgetCatId; service: Service; priority?: Priority }> = {
  venue: { en: 'Venues', ar: 'القاعات والأماكن', budget: 'venue', service: 'venue' },
  kosha_floral: { en: 'Kosha & florals', ar: 'الكوشة والزهور', budget: 'decoration', service: 'decoration', priority: 'decoration' },
  photo_video: { en: 'Photography & video', ar: 'التصوير', budget: 'photo', service: 'photo', priority: 'photo' },
  couture: { en: 'Bridal couture', ar: 'أزياء العروس', budget: 'clothing', service: 'clothing', priority: 'tradition' },
  groom_tailoring: { en: 'Groom tailoring', ar: 'خياطة أزياء العريس', budget: 'clothing', service: 'clothing', priority: 'tradition' },
  catering: { en: 'Catering', ar: 'الضيافة', budget: 'catering', service: 'catering', priority: 'food' },
  entertainment: { en: 'Entertainment & zaffa', ar: 'الترفيه والزفة', budget: 'other', service: 'planning' },
};

export interface Vendor {
  id: string;
  name: string;
  nameAr: string;
  cat: VendorCat;
  city: Bi;
  desc: Bi;
  img: string;
  area: string;
  emirate: string;
  tags: string[];
  priceFromAED: number | null;
  priceIsEstimate: boolean;
  capacity: number | null;
  keyFeatures: string[];
  link: string;
}

const emirates: Record<string, Bi> = {
  abu_dhabi: { en: 'Abu Dhabi', ar: 'أبوظبي' },
  dubai: { en: 'Dubai', ar: 'دبي' },
  sharjah: { en: 'Sharjah', ar: 'الشارقة' },
  ajman: { en: 'Ajman', ar: 'عجمان' },
  ras_al_khaimah: { en: 'Ras Al Khaimah', ar: 'رأس الخيمة' },
  fujairah: { en: 'Fujairah', ar: 'الفجيرة' },
  umm_al_quwain: { en: 'Umm Al Quwain', ar: 'أم القيوين' },
};
const vendorImages: Record<VendorCat, string> = {
  venue: 'venue', kosha_floral: 'florals', photo_video: 'photo', couture: 'attire',
  groom_tailoring: 'attire', catering: 'catering', entertainment: 'hero-stage',
};

export const VENDORS: Vendor[] = vendorSeed.vendors.map((v) => ({
  id: v.id,
  name: v.name_en,
  nameAr: v.name_ar,
  cat: v.category,
  city: emirates[v.emirate] ?? { en: v.emirate, ar: v.emirate },
  desc: { en: v.key_features.join(' · '), ar: v.key_features.join(' · ') },
  img: vendorImages[v.category],
  area: v.area,
  emirate: v.emirate,
  tags: v.sub_tags,
  priceFromAED: v.price_from_aed,
  priceIsEstimate: v.price_is_estimate,
  capacity: v.guest_capacity,
  keyFeatures: v.key_features,
  link: v.link,
}));

export const BENCHMARK_TIERS = benchmarkSeed.budget_tiers;
export const SEPARATE_RECEPTIONS_MULTIPLIER = (
  benchmarkSeed.allocation_pct.separate_receptions_multiplier[0] +
  benchmarkSeed.allocation_pct.separate_receptions_multiplier[1]
) / 2;

function tierForBudget(budget: number) {
  return BENCHMARK_TIERS.reduce((best, tier) => {
    const distance = budget < tier.total_min ? tier.total_min - budget : budget > tier.total_max ? budget - tier.total_max : 0;
    const bestDistance = budget < best.total_min ? best.total_min - budget : budget > best.total_max ? budget - best.total_max : 0;
    return distance < bestDistance ? tier : best;
  }, BENCHMARK_TIERS[0]);
}

const benchmarkCategoryMap: Partial<Record<string, BudgetCatId[]>> = {
  venue_catering: ['venue', 'catering'],
  kosha_decor: ['decoration'],
  photo_video: ['photo'],
  mahr_gold: ['jewellery'],
  attire_beauty: ['clothing'],
  entertainment_zaffa: ['other'],
  invitations_favors: ['invitations'],
};

export function benchmarkWeights(budget: number, separateReceptions = false): Record<BudgetCatId, number> {
  const tier = tierForBudget(budget);
  const weights: Record<BudgetCatId, number> = {
    venue: 0, catering: 0, decoration: 0, photo: 0, clothing: 0, jewellery: 0, invitations: 0, other: 0,
  };
  for (const category of benchmarkSeed.allocation_pct.categories) {
    const mapped = benchmarkCategoryMap[category.id];
    if (!mapped) continue;
    const pct = category.pct[tier.id as keyof typeof category.pct];
    const adjusted = category.id === 'venue_catering' && separateReceptions ? pct * SEPARATE_RECEPTIONS_MULTIPLIER : pct;
    const share = adjusted / mapped.length;
    for (const id of mapped) weights[id] += share;
  }
  return weights;
}

export function allocateBenchmarkBudget(budget: number, separateReceptions = false): BudgetCat[] {
  const weights = benchmarkWeights(budget, separateReceptions);
  const totalWeight = Object.values(weights).reduce((sum, value) => sum + value, 0);
  const categories = (Object.keys(weights) as BudgetCatId[]).map((id) => ({
    id,
    allocated: Math.round(((budget * weights[id]) / totalWeight) / 100) * 100,
  }));
  const difference = budget - categories.reduce((sum, category) => sum + category.allocated, 0);
  categories[categories.length - 1].allocated += difference;
  return categories;
}

const checklistCat: Record<string, BlueprintCat> = {
  khutba_budget: 'venue',
  programme_registration: 'venue',
  venue_catering: 'venue',
  premarital_course: 'clothing',
  vendors: 'photo',
  medical_screening: 'clothing',
  katb_al_kitab: 'clothing',
  grant_deadline: 'venue',
  ad_loan_deadline: 'venue',
  invitations: 'invitations',
  wedding_week: 'decoration',
  grant_proof: 'clothing',
};

function addOffsetMonths(date: string, months: number): string {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + Math.round(months * 30.4375));
  return iso(d);
}

export function benchmarkTasks(profile: Profile): Task[] {
  const timeframeMonths = { '3m': 3, '6m': 6, '12m': 12, '18m': 18, later: 24 }[profile.timeframe];
  const targetDate = profile.dateMode === 'date' && profile.weddingDate
    ? profile.weddingDate
    : addMonths(profile.dateMode === 'timeframe' ? timeframeMonths : 12);
  return benchmarkSeed.checklist
    .filter((item) => {
      if (item.id === 'medical_screening' && profile.marriageTrack === 'civil') return false;
      if ((item.id === 'grant_deadline' || item.id === 'grant_proof') && profile.bothUaeNationals === false) return false;
      if (item.id === 'ad_loan_deadline' && (profile.emirate !== 'abu_dhabi' || profile.bothUaeNationals === false)) return false;
      return true;
    })
    .map((item) => ({
      id: item.id,
      cat: checklistCat[item.id] ?? 'decoration',
      title: item.en,
      done: false,
      deadline: addOffsetMonths(targetDate, item.offset_months),
      notes: item.anchor === 'contract' ? 'Deadline is anchored to the marriage contract date; update this date after registration.' : '',
      source: 'profile' as const,
      suggestKey: item.id,
    }));
}

export function sampleInvitation(): InvitationDraft {
  return {
    template: 'heritage', coupleNames: 'Ahmed & Mariam', eventName: 'Wedding Celebration', date: addMonths(10), time: '20:00',
    venue: 'Medeem partner & government halls', location: 'Abu Dhabi, United Arab Emirates', language: 'en', allowPlusOnes: true, maxParty: 4,
    message: 'With joy and gratitude, our families invite you to share the evening of our wedding.',
  };
}

export function seedState(): AppState {
  const date = addMonths(10);
  const profile: Profile = {
    name: 'Ahmed', partnerName: 'Mariam', lang: 'en', style: 'traditional', customStyle: '', guestRange: '200-350', guests: 280, budget: 185000,
    dateMode: 'date', weddingDate: date, timeframe: '12m',
    services: ['venue', 'catering', 'decoration', 'photo', 'video', 'beauty', 'clothing', 'jewellery', 'invitations'],
    priorities: ['food', 'tradition', 'budget'], emirate: 'abu_dhabi', marriageTrack: 'sharia', receptionFormat: 'separate', mahr: 30000,
    bothUaeNationals: null, groomAge: null, brideAge: null, groomMonthlyIncome: null, firstMarriage: null,
    abuDhabiFamilyBook: null, husbandEmployed: null, creditworthinessApproved: null, medeEmProgrammeCompleted: null,
    noPriorGrantOrGroupWedding: null, federalGrantApplied: null, noPriorAdLoan: null, husbandAbuDhabiResident: null,
    isSample: true,
  };
  return {
    version: 2,
    onboarded: false,
    profile,
    cats: allocateBenchmarkBudget(profile.budget, true),
    tasks: benchmarkTasks(profile),
    expenses: [],
    contributions: [],
    showContributions: false,
    favorites: ['medeem-halls', 'royal-catering'],
    compare: [],
    enquiries: [],
    invitationDraft: sampleInvitation(),
    invitationSyncedId: null,
    sampleGuests: [
      { id: 'g1', name: 'Khalid Al Mansoori family', status: 'attending', attendees: 6, notes: 'Sample guest' },
      { id: 'g2', name: 'Fatima Al Suwaidi', status: 'pending', attendees: 2, notes: 'Sample guest' },
      { id: 'g3', name: 'Saeed Al Ketbi family', status: 'pending', attendees: 5, notes: 'Sample guest' },
      { id: 'g4', name: 'Noura Al Hammadi', status: 'declined', attendees: 0, notes: 'Sample guest' },
      { id: 'g5', name: 'Rashid Al Nuaimi family', status: 'attending', attendees: 4, notes: 'Sample guest' },
    ],
    guestsMigrated: false,
  };
}
