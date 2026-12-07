import type { Enquiry, VisitType } from '@/api';

// The result of the last booking, shown on the confirmation screen (kept in memory, not in the URL).
export type BookingResult = {
  message: string;
  enquiry: Enquiry;
  appointment?: { code: string; scheduledAt: string; timeSlot: string; consultationType: VisitType; location?: string };
  duplicate?: boolean;
  providerName?: string;
};
let last: BookingResult | null = null;
export const setLastBooking = (b: BookingResult) => { last = b; };
export const getLastBooking = () => last;
