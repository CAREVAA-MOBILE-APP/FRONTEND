import type { VisitType } from '@/api';
import { WEBSITE } from './config';

export const inr = (n?: number | null) => (n || n === 0 ? `₹${Number(n).toLocaleString('en-IN')}` : '');
export const VISIT_LABEL: Record<VisitType, string> = { home: 'Home Visit', clinic: 'Clinic Visit', online: 'Online Consultation' };
export const VISIT_SHORT: Record<VisitType, string> = { home: 'Home', clinic: 'Clinic', online: 'Online' };
export const VISIT_ICON: Record<VisitType, string> = { home: 'home-outline', clinic: 'business-outline', online: 'videocam-outline' };

export const initials = (name = '') => name.replace(/^Dr\.?\s*/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'C';

// pictures saved on the website as "/file.png" are served by carevaa.com
export const imageUrl = (src?: string | null) => (!src ? undefined : /^(https?:|data:)/.test(src) ? src : src.startsWith('/') ? `${WEBSITE}${src}` : undefined);

// Same pictures the website uses when a service has no photo of its own (website: data/services.js)
const SERVICE_IMG: Record<string, string> = {
  physiotherapy: '/service-physio.png', 'nurse-care': '/nurse-hero.jpg', 'home-doctor': '/doctor-hero.png', 'doctor-visit': '/home-hero.jpg',
  'care-taker': '/caretaker-section.png', 'baby-care': '/service-baby-care.jpg', ayurveda: '/service-ayurveda.jpg', 'lab-tests': '/service-lab-tests.jpg', homeopathy: '/service-homeopathy.jpg',
};
export const serviceImage = (svc: { key?: string; image?: string | null }) => imageUrl(svc.image || (svc.key && SERVICE_IMG[svc.key]) || '/service-homecare.png');

const IST = 'Asia/Kolkata';
export const fmtDate = (d?: string | Date | null, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) => {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return '';
  try { return date.toLocaleDateString('en-IN', { ...opts, timeZone: IST }); } catch { return date.toDateString(); }
};
export const fmtTime = (d?: string | Date | null) => {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  try { return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: IST }).toUpperCase(); } catch { return ''; }
};
export const timeAgo = (d: string) => {
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(d, { day: 'numeric', month: 'short' });
};

// "09:30 AM" -> "09:30" (24h) – the format the booking API expects
export function slotTo24(slot: string) {
  const m = String(slot).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return slot;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}
// today's date in India as YYYY-MM-DD
export function istToday(offsetDays = 0) {
  const d = new Date(Date.now() + 5.5 * 3600 * 1000 + offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
}
export const dayLabel = (iso: string) => {
  const d = new Date(`${iso}T12:00:00+05:30`);
  return {
    dow: d.toLocaleDateString('en-IN', { weekday: 'short', timeZone: IST }),
    day: d.toLocaleDateString('en-IN', { day: 'numeric', timeZone: IST }),
    month: d.toLocaleDateString('en-IN', { month: 'short', timeZone: IST }),
  };
};

// same wording as the website's patient dashboard
export const STATUS_TEXT: Record<string, string> = { Waiting: 'Waiting for confirmation', Confirmed: 'Confirmed', Completed: 'Completed', Cancelled: 'Cancelled' };
export const PAY_TEXT: Record<string, string> = { Paid: 'Paid', Pending: 'Pay at visit', Refunded: 'Refunded' };
// request (enquiry) statuses as the website shows them
export const REQUEST_TEXT: Record<string, string> = { New: 'Received', Contacted: 'Advisor called', Scheduled: 'Visit scheduled', Converted: 'Booked', Closed: 'Closed' };
export const REQUEST_TYPE: Record<string, string> = { booking: 'Home visit request', callback: 'Callback request', plan: 'Care plan enquiry', requirement: 'Requirement', contact: 'Contact message', partner: 'Partnership enquiry', referral: 'Referral' };
