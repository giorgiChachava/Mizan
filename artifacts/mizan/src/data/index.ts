import vendorData from './mizan_vendors_seed.json';
import grantData from './mizan_grants_seed.json';
import benchmarkData from './mizan_benchmarks_seed.json';

export const vendorSeed = vendorData;
export const grantSeed = grantData;
export const benchmarkSeed = benchmarkData;

export type VendorSeed = (typeof vendorData.vendors)[number];
export type GrantProgramme = (typeof grantData.programmes)[number];
export type BenchmarkChecklistItem = (typeof benchmarkData.checklist)[number];
