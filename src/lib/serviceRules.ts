import type { Provider, Service, VisitType } from '@/api';

// Same defaults as the website (Frontend/src/data/serviceRules.js). Settings saved per service in
// Admin → Services (visitTypes / dutyHours, sent by GET /services) always win over these defaults.
export const ALL_VISIT_TYPES: VisitType[] = ['home', 'clinic', 'online'];
const DEFAULT_VISIT_TYPES: Record<string, VisitType[]> = {
  'nurse-care': ['home'], 'home-doctor': ['home'], 'care-taker': ['home'], 'baby-care': ['home'], 'lab-tests': ['home'], homeopathy: ['clinic', 'online'],
};
export const DUTY_HOURS = ['24 Hours', '12 Hours', '6 Hours'];
const DUTY_HOUR_SERVICES = ['nurse-care', 'care-taker', 'baby-care'];

export const visitTypesOf = (s?: Service | null): VisitType[] => {
  if (!s) return ALL_VISIT_TYPES;
  if (Array.isArray(s.visitTypes) && s.visitTypes.length) return ALL_VISIT_TYPES.filter((t) => s.visitTypes!.includes(t));
  return DEFAULT_VISIT_TYPES[s.key] || ALL_VISIT_TYPES;
};
export const dutyHoursOf = (s?: Service | null): string[] => {
  if (!s) return [];
  if (Array.isArray(s.dutyHours)) return DUTY_HOURS.filter((h) => s.dutyHours!.includes(h));
  return DUTY_HOUR_SERVICES.includes(s.key) ? DUTY_HOURS : [];
};

// basic tests for Lab Tests (exact names the backend accepts)
export const LAB_TESTS = [
  'Complete Blood Count (CBC)', 'Blood Sugar (Fasting / PP)', 'HbA1c', 'Lipid Profile', 'Thyroid Profile (T3, T4, TSH)',
  'Liver Function Test (LFT)', 'Kidney Function Test (KFT)', 'Urine Routine', 'Vitamin D', 'Vitamin B12', 'Full Body Checkup',
];

// professionals listed under a service (same idea as the website's service pages)
export function providersForService(list: Provider[], s: Service) {
  const names = [...(s.matches || []), ...(s.professions || [])].map((x) => x.toLowerCase());
  return list.filter((p) => {
    const offered = (p.servicesOffered || []).map((x) => x.toLowerCase());
    if (offered.includes(s.name.toLowerCase())) return true;
    return [p.spec, p.profession, p.specialization].some((v) => v && names.includes(v.toLowerCase()));
  });
}

export const SERVICE_ICON: Record<string, string> = {
  'nurse-care': 'medkit-outline', 'home-doctor': 'home-outline', 'doctor-visit': 'medical-outline', physiotherapy: 'body-outline',
  'care-taker': 'people-outline', 'baby-care': 'happy-outline', 'lab-tests': 'flask-outline', homeopathy: 'leaf-outline', ayurveda: 'flower-outline',
};
