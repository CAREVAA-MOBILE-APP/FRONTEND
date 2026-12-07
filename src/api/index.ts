// Every call goes to the existing Carevaa backend – the same API the website uses.
import { request, qs } from './client';

export type VisitType = 'home' | 'clinic' | 'online';

export type User = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  role: 'patient' | 'doctor' | 'admin' | string;
  careFor?: string;
  patientName?: string;
  careNeed?: string;
  careNeedDetail?: string;
  age?: number;
  gender?: string;
  city?: string;
  pincode?: string;
  district?: string;
  state?: string;
  locality?: string;
  bloodGroup?: string;
  emergencyContact?: { name?: string; relation?: string; phone?: string } | null;
  allergies?: string[];
  conditions?: string[];
  status?: string;
  createdAt?: string;
};

export type Mode = { type: VisitType; label: string; fee?: number; hours?: string; days?: string[]; slotMins?: number | null };

export type Provider = {
  id: string;
  code?: string;
  name: string;
  profession?: string;
  spec?: string;
  specialization?: string;
  qualification?: string;
  isDoctor?: boolean;
  img?: string;
  exp?: string;
  experience?: number;
  loc?: string;
  city?: string;
  state?: string;
  rating?: string | number;
  reviews?: number;
  languages?: string[] | string;
  about?: string;
  bio?: string;
  fee?: number;
  clinicFee?: number;
  onlineFee?: number;
  offers?: Partial<Record<VisitType, boolean>>;
  modes?: Mode[];
  clinic?: { name?: string; address?: string; phone?: string; website?: string };
  servicesOffered?: string[];
  gender?: string | null;
};

export type SlotDay = { date: string; day: string; slots: { time: string; available: boolean; booked: boolean; past: boolean }[] };
export type SlotsResponse = {
  providerId: string;
  type: VisitType;
  offers: Partial<Record<VisitType, boolean>>;
  modes: Mode[];
  configured: boolean;
  hours: string;
  clinic: { name: string; address: string; phone: string; city: string } | null;
  days: SlotDay[];
};

export type Service = {
  id: string;
  key: string;
  name: string;
  short?: string;
  desc?: string;
  price?: string;
  image?: string;
  icon?: string;
  order?: number;
  status?: string;
  matches?: string[];
  professions?: string[];
  visitTypes?: VisitType[];
  dutyHours?: string[];
};

export type Appointment = {
  id: string;
  code: string;
  date: string;
  time: string;
  title?: string;
  status: 'Waiting' | 'Confirmed' | 'Completed' | 'Cancelled' | string;
  patient?: string;
  phone?: string;
  location?: string;
  providerId?: string;
  provider?: string;
  providerImg?: string;
  specialization?: string;
  shortDate?: string;
  scheduledAt: string;
  timeSlot?: string;
  duration?: string;
  consultationType?: VisitType;
  type?: string;
  serviceType?: string;
  fee?: number;
  payment?: string;
  paymentStatus?: string;
  rescheduled?: boolean;
  reason?: string;
  enquiryId?: string | null;
  visitNotes?: { symptoms?: string; prescription?: string; bloodPressure?: string; weight?: string | number; completedAt?: string; [k: string]: any } | null;
  patientEmail?: string;
  reviewed?: boolean;
  createdAt?: string;
};

export type Enquiry = {
  id: string;
  code: string;
  type: string;
  name: string;
  phone: string;
  city?: string;
  pincode?: string;
  address?: string;
  visitType?: VisitType;
  visitTypeLabel?: string;
  service?: string;
  dutyHours?: string;
  labTests?: string[];
  requestedProviderId?: string;
  requestedProvider?: string;
  requestedProviderSpec?: string;
  preferredDate?: string;
  preferredDateLabel?: string;
  preferredTime?: string;
  message?: string;
  status: string;
  statusText?: string;
  timeline?: { status: string; note: string; at: string }[];
  provider?: string;
  providerId?: string;
  appointmentCode?: string;
  closedReason?: string;
  createdAt: string;
  createdLabel?: string;
};

export type AppNotification = { id: string; type: string; title: string; body: string; link?: string; read: boolean; createdAt: string };
export type Review = { id: string; rating: number; comment?: string; patient?: string; date?: string; createdAt?: string };
export type Contact = { phone?: string; email?: string; whatsapp?: string; hours?: string; address?: string; instagram?: string; facebook?: string; youtube?: string; linkedin?: string };

type Session = { success: boolean; token: string; user: User };

export const api = {
  // health check – also wakes the server up
  health: () => request<{ status: string }>('/health', { auth: false, retries: 2 }),

  // auth – same accounts as the website (patients)
  login: (identifier: string, password: string) => request<Session>('/auth/login', { method: 'POST', body: { identifier, password, role: 'patient' }, auth: false }),
  // same check the website runs after the first sign-up step (email / phone not taken yet)
  registerCheck: (name: string, identifier: string, password: string) => request<{ success: boolean }>('/auth/register-check', { method: 'POST', body: { name, identifier, password, role: 'patient' }, auth: false }),
  register: (data: Record<string, unknown>) => request<Session>('/auth/register', { method: 'POST', body: { ...data, role: 'patient' }, auth: false }),
  me: () => request<{ user: User }>('/auth/me'),
  updateMe: (data: Partial<User> & Record<string, unknown>) => request<{ user: User }>('/auth/me', { method: 'PUT', body: data }),
  forgotPassword: (phone: string) => request<{ message: string; resendIn?: number }>('/auth/forgot-password', { method: 'POST', body: { phone }, auth: false }),
  verifyOtp: (phone: string, code: string) => request<{ resetToken: string; name?: string }>('/auth/verify-otp', { method: 'POST', body: { phone, code }, auth: false }),
  resetPassword: (resetToken: string, password: string) => request<{ message?: string; token?: string; user?: User }>('/auth/reset-password', { method: 'POST', body: { resetToken, password }, auth: false }),

  // catalogue
  services: () => request<{ services: Service[] }>(`/services${qs({ status: 'Active' })}`, { auth: false }),
  specializations: () => request<{ specializations: { id: string; name: string; status: string; matches?: string[] }[] }>('/specializations', { auth: false }),
  providers: () => request<{ providers: Provider[] }>('/providers'),
  provider: (id: string) => request<{ provider: Provider }>(`/providers/${id}`),
  slots: (id: string, type?: VisitType, days = 14) => request<SlotsResponse>(`/providers/${id}/slots${qs({ type, days })}`),
  reviews: (providerId: string) => request<{ reviews: Review[]; summary?: { count: number; average: number } }>(`/reviews${qs({ providerId })}`, { auth: false }),
  content: <T = any>(key: string) => request<{ items: T[] }>(`/content/${key}`, { auth: false }),
  pincode: (pin: string) => request<{ pincode: string; city?: string; district?: string; state?: string; offices?: { name: string; district?: string; state?: string }[] }>(`/pincode/${encodeURIComponent(pin)}`, { auth: false }),

  // booking – the same request the website's "Book Now" sends
  book: (data: Record<string, unknown>) => request<{ message: string; enquiry: Enquiry; appointment?: { code: string; scheduledAt: string; timeSlot: string; consultationType: VisitType; location?: string }; duplicate?: boolean }>('/enquiries', { method: 'POST', body: data }),
  myRequests: () => request<{ enquiries: Enquiry[] }>('/enquiries/mine'),
  cancelRequest: (id: string) => request<{ enquiry: Enquiry }>(`/enquiries/${id}/cancel`, { method: 'PATCH', body: {} }),

  appointments: (scope?: 'upcoming' | 'past') => request<{ appointments: Appointment[] }>(`/appointments${qs({ scope })}`),
  appointment: (id: string) => request<{ appointment: Appointment }>(`/appointments/${id}`),
  cancelAppointment: (id: string) => request<{ appointment: Appointment; message: string }>(`/appointments/${id}/cancel`, { method: 'PATCH' }),
  review: (appointmentId: string, rating: number, comment: string) => request('/reviews', { method: 'POST', body: { appointmentId, rating, comment } }),

  notifications: (limit = 50) => request<{ notifications: AppNotification[]; unread?: number }>(`/notifications${qs({ limit })}`),
  readNotification: (id: string) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  readAllNotifications: () => request('/notifications/read-all', { method: 'POST' }),
  clearNotifications: () => request('/notifications', { method: 'DELETE' }),
};
