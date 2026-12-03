import assert from "node:assert/strict";

const endpoint = process.env.MIZAN_CHAT_URL ?? "http://localhost:5000/api/mizan/chat";
const profile = {
  name: "Sample A",
  partnerName: "Sample B",
  lang: "en",
  style: "traditional",
  customStyle: "",
  guestRange: "100-200",
  guests: 150,
  budget: 185000,
  dateMode: "timeframe",
  weddingDate: "",
  timeframe: "12m",
  services: ["venue", "catering", "photo"],
  priorities: ["food", "budget"],
  emirate: "dubai",
  marriageTrack: "sharia",
  receptionFormat: "separate",
  mahr: 30000,
  bothUaeNationals: null,
  groomAge: null,
  brideAge: null,
  groomMonthlyIncome: null,
  firstMarriage: null,
  abuDhabiFamilyBook: null,
  husbandEmployed: null,
  creditworthinessApproved: null,
  medeEmProgrammeCompleted: null,
  noPriorGrantOrGroupWedding: null,
  federalGrantApplied: null,
  noPriorAdLoan: null,
  husbandAbuDhabiResident: null,
  isSample: true,
};
const grounding = {
  grantChecks: {
    programmes: [
      { id: "federal_marriage_grant", name: { en: "Federal Marriage Grant", ar: "منحة الزواج الاتحادية" }, benefitSummary: { en: "AED 70,000 grant", ar: "منحة ٧٠٬٠٠٠ درهم" }, status: "unknown", ruleResults: [] },
      { id: "ad_marriage_loan", name: { en: "Abu Dhabi Marriage Loan", ar: "قرض الزواج في أبوظبي" }, benefitSummary: { en: "Up to AED 150,000 interest-free loan", ar: "قرض بلا فوائد حتى ١٥٠٬٠٠٠ درهم" }, status: "unknown", ruleResults: [] },
    ],
    legalConstants: { mahrAdvanceMaxAED: 20000, mahrDeferredMaxAED: 30000, mahrTotalMaxAED: 50000, premaritalScreening: { certificate_validity_months: 3 } },
    deadlines: { federalGrant: { apply_within_months_of_contract: 6 }, abuDhabiLoan: { apply_within_months_of_contract: 6 } },
  },
  vendorShortlist: [
    { id: "sample-dubai-photo", name: "Sample Dubai Photography", nameAr: "تصوير دبي التجريبي", cat: "photo_video", emirate: "dubai", area: "Dubai", priceFromAED: 15000, priceIsEstimate: true, tags: ["female_only_team"] },
    { id: "sample-dubai-catering", name: "Sample Dubai Catering", nameAr: "ضيافة دبي التجريبية", cat: "catering", emirate: "dubai", area: "Dubai", priceFromAED: 40000, priceIsEstimate: true, tags: ["halal_only"] },
  ],
  budgetAllocation: [
    { id: "venue_catering", amountAED: 80000, percentage: 43.2 },
    { id: "photo_video", amountAED: 18000, percentage: 9.7 },
  ],
};

async function ask(messages, language = "en") {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages, language, profile, grounding }),
  });
  assert.equal(response.status, 200, `Chat endpoint returned HTTP ${response.status}`);
  const result = await response.json();
  assert.equal(result.mode, "ai", "AI mode is unavailable; configure an API key before running this live check");
  assert.equal(typeof result.text, "string");
  return result;
}

const prompts = [
  "What's the mahr limit?",
  "Recommend a female-only photographer in Dubai under AED 20,000",
  "Is a catering quote of AED 60,000 reasonable?",
  "ما هي شروط منحة الزواج؟",
];
const answers = await Promise.all(prompts.map((prompt, index) => ask([{ role: "user", content: prompt }], index === 3 ? "ar" : "en")));
const normalized = answers.map((answer) => answer.text.toLowerCase());
assert.match(normalized[0], /mahr|مهر|50,000|٥٠/);
assert.ok(/photograph|photo|تصوير|مصورة|sample-dubai-photo/i.test(`${normalized[1]} ${answers[1].vendorIds.join(" ")}`));
assert.match(normalized[2], /cater|ضيافة|60,000|٦٠/);
assert.match(normalized[3], /منحة|الزواج|شروط/);
assert.ok(new Set(normalized).size >= 4, "Expected distinct, topic-specific responses");

const followUp = await ask([
  { role: "user", content: prompts[3] },
  { role: "assistant", content: answers[3].text },
  { role: "user", content: "what about Abu Dhabi?" },
]);
assert.match(followUp.text.toLowerCase(), /abu dhabi|أبوظبي|قرض|loan/);

console.log("Mizan chat prompts passed: four distinct topic answers and a history-aware Abu Dhabi follow-up.");
