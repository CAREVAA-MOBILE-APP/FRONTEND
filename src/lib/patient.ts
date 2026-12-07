// same questions as the sign-up form on www.carevaa.com
export const CARE_FOR = ['Myself', 'Parent', 'Spouse', 'Child', 'Other'];
export const CARE_NEEDS: { value: string; ask: string | null; options?: string[]; placeholder?: string }[] = [
  { value: 'Doctor consultation', ask: 'Main symptoms or reason', placeholder: 'e.g. Fever for 3 days, BP check' },
  { value: 'Nursing care', ask: 'Nursing needed', options: ['Injection / IV / drip', 'Wound dressing', 'Post-surgery care', 'Catheter / tube care', 'Elderly nursing', 'Nurse on duty (24 / 12 / 6 hours)'] },
  { value: 'Physiotherapy', ask: 'Problem area', options: ['Back / neck pain', 'Knee / joint pain', 'Post-surgery rehab', 'Stroke / paralysis', 'Sports injury', 'Other'] },
  { value: 'Elder care / Care taker', ask: 'Duty hours needed', options: ['24 Hours', '12 Hours', '6 Hours'] },
  { value: 'Baby & mother care', ask: "Baby's age", placeholder: 'e.g. 2 weeks, or due next month' },
  { value: 'Lab tests at home', ask: 'Tests needed', placeholder: 'e.g. Sugar, thyroid, full body checkup' },
  { value: 'Not sure yet', ask: null },
];
export const GENDERS = ['Female', 'Male', 'Other'];
