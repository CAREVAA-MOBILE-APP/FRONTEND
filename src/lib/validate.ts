// Same rules as the website and backend (Backend/src/utils/validate.js)
export function cleanMobile(v: string | undefined | null) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : '';
}
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
export const isName = (v: string) => {
  const s = String(v || '').trim();
  return s.length >= 2 && s.length <= 100 && /^[\p{L}][\p{L}\p{M} .'-]*$/u.test(s);
};
export const isPincode = (v: string) => /^[1-9]\d{5}$/.test(String(v || '').trim());
export const MSG = {
  name: 'Please enter the full name (letters only)',
  phone: 'Enter a valid 10-digit mobile number (starting with 6, 7, 8 or 9)',
  email: 'Enter a valid email address',
  pincode: 'Enter a valid 6-digit PIN code',
};
