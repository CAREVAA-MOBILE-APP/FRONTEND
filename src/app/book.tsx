import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, type Provider, type Service, type SlotsResponse, type VisitType } from '@/api';
import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { usePincode } from '@/hooks/usePincode';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Select } from '@/components/Select';
import { Avatar, Card, Chip, ErrorView, IconBox, Loading, Notice } from '@/components/ui';
import { VISIT_ICON, VISIT_LABEL, dayLabel, fmtDate, inr, istToday, slotTo24 } from '@/lib/format';
import { ALL_VISIT_TYPES, LAB_TESTS, dutyHoursOf, visitTypesOf } from '@/lib/serviceRules';
import { cleanMobile, isName, isPincode, MSG } from '@/lib/validate';
import { currentPlace } from '@/lib/location';
import { setLastBooking } from '@/lib/bookingStore';
import { colors, radius } from '@/theme';

const STEPS = ['Visit', 'Date & time', 'Patient', 'Confirm'];
const pad = (n: number) => String(n).padStart(2, '0');
// times offered when the professional has no published slots (the care team confirms the exact time)
const OPEN_TIMES = Array.from({ length: 28 }, (_, i) => `${pad(7 + Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`);
const label12 = (t: string) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`; };
const istNowMinutes = () => { const d = new Date(Date.now() + 5.5 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes(); };

export default function Book() {
  const params = useLocalSearchParams<{ doctorId?: string; service?: string }>();
  const { user } = useAuth();
  const doctorId = params.doctorId || '';

  const [services, setServices] = useState<Service[] | null>(null);
  const [doctor, setDoctor] = useState<Provider | null>(null);
  const [loadErr, setLoadErr] = useState<unknown>(null);
  const [slots, setSlots] = useState<SlotsResponse | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotReload, setSlotReload] = useState(0);

  const [step, setStep] = useState(0);
  const [f, setF] = useState({
    service: params.service || '', visitType: '' as VisitType | '', dutyHours: '', labTests: [] as string[],
    date: '', time: '', name: user?.patientName && user.careFor !== 'Myself' ? user.patientName : user?.name || '', phone: String(user?.phone || '').replace(/\D/g, '').slice(-10),
    pincode: user?.pincode || '', city: user?.city || '', district: user?.district || '', state: user?.state || '', locality: user?.locality || '', address: '', message: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const patch = (p: Partial<typeof f>) => { setF((x) => ({ ...x, ...p })); setErrors((e) => { const n = { ...e }; Object.keys(p).forEach((k) => delete n[k]); return n; }); };
  const pin = usePincode(f, patch);

  // services (for visit-type / duty-hour rules) and the chosen professional
  const loadBase = () => {
    setLoadErr(null);
    Promise.all([api.services(), doctorId ? api.provider(doctorId) : Promise.resolve(null)])
      .then(([sv, dr]) => { setServices(sv.services); setDoctor(dr?.provider || null); })
      .catch(setLoadErr);
  };
  useEffect(loadBase, [doctorId]);

  const service = useMemo(() => services?.find((x) => x.name === f.service) || null, [services, f.service]);
  const offers = doctor ? (doctor.modes || []).map((m) => m.type) : ALL_VISIT_TYPES;
  const allowedTypes = useMemo(() => visitTypesOf(service).filter((t) => offers.includes(t)), [service, offers.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const duty = dutyHoursOf(service);
  const isLab = service?.key === 'lab-tests';
  // services this professional can be booked for (all services when booking through the care team)
  const serviceOptions = useMemo(() => {
    const list = (services || []).filter((x) => visitTypesOf(x).some((t) => offers.includes(t)));
    if (!doctor) return list.map((x) => x.name);
    const offered = (doctor.servicesOffered || []).filter((n) => list.some((x) => x.name === n));
    return offered;
  }, [services, doctor]); // eslint-disable-line react-hooks/exhaustive-deps

  // keep the visit type one that is allowed
  useEffect(() => {
    if (!services) return;
    if (!f.visitType || !allowedTypes.includes(f.visitType)) patch({ visitType: allowedTypes[0] || '', date: '', time: '' });
  }, [allowedTypes.join(), services]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (duty.length && !duty.includes(f.dutyHours)) patch({ dutyHours: '' }); }, [duty.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  // the professional's free slots for the chosen visit type
  useEffect(() => {
    if (!doctorId || !f.visitType) { setSlots(null); return; }
    let live = true;
    setSlotsLoading(true);
    api.slots(doctorId, f.visitType, 21)
      .then((r) => { if (live) { setSlots(r); const firstFree = r.days.find((d) => d.slots.some((x) => x.available)); setF((x) => ({ ...x, date: x.date && r.days.some((d) => d.date === x.date) ? x.date : firstFree?.date || r.days[0]?.date || '', time: '' })); } })
      .catch(() => { if (live) setSlots(null); })
      .finally(() => { if (live) setSlotsLoading(false); });
    return () => { live = false; };
  }, [doctorId, f.visitType, slotReload]);

  const fixedSlots = !!(doctorId && slots?.configured && slots.type === f.visitType);
  const openDays = useMemo(() => Array.from({ length: 14 }, (_, i) => istToday(i)), []);
  const slotDay = fixedSlots ? slots!.days.find((d) => d.date === f.date) : null;
  const openTimes = OPEN_TIMES.filter((t) => f.date !== istToday() || Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) > istNowMinutes() + 30);
  // without published slots, start on today (or tomorrow when it is late) – the patient can change it
  const lateToday = OPEN_TIMES.every((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) <= istNowMinutes() + 30);
  useEffect(() => { if (!slotsLoading && !fixedSlots && !f.date) setF((x) => ({ ...x, date: istToday(lateToday ? 1 : 0) })); }, [fixedSlots, f.date, slotsLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  const fee = (doctor?.modes || []).find((m) => m.type === f.visitType)?.fee;

  const validate = (n: number) => {
    const e: Record<string, string> = {};
    if (n === 0) {
      if (!allowedTypes.length) e.visitType = doctor ? `${doctor.name} does not offer ${f.service} as ${visitTypesOf(service).map((t) => VISIT_LABEL[t].toLowerCase()).join(' or ')}. Please choose another service.` : 'This service cannot be booked right now.';
      else if (!f.visitType) e.visitType = 'Choose how we should see the patient';
      if (duty.length && !f.dutyHours) e.dutyHours = 'Choose the duty hours you need';
    }
    if (n === 1) {
      if (!f.date) e.date = fixedSlots ? 'No free slots – try another visit type' : 'Choose a date';
      if (!f.time) e.time = fixedSlots ? 'Choose one of the free slots' : 'Choose a time';
    }
    if (n === 2) {
      if (!isName(f.name)) e.name = MSG.name;
      if (!cleanMobile(f.phone)) e.phone = MSG.phone;
      if (!isPincode(f.pincode)) e.pincode = MSG.pincode;
      else if (pin.found === false) e.pincode = 'We could not find this PIN code. Please check it.';
      if (!f.city.trim()) e.city = 'Enter the city where you need the service';
      if (pin.localities.length && !f.locality) e.locality = 'Choose your area / locality';
      // same rule as the website: the street address is required when a doctor visits; the care team asks otherwise
      if (doctor && f.visitType === 'home' && !f.address.trim()) e.address = 'Enter the house / flat number and street for the home visit';
    }
    setErrors(e);
    return !Object.keys(e).length;
  };
  const next = () => { if (validate(step)) setStep((x) => Math.min(x + 1, 3)); };
  const back = () => (step ? setStep(step - 1) : router.back());

  const fillFromLocation = async () => {
    setLocating(true);
    try {
      const p = await currentPlace();
      patch({ pincode: p.pincode || f.pincode, city: p.city || f.city, district: p.district || f.district, state: p.state || f.state, address: f.address || p.address || '' });
    } catch (e: any) {
      setErrors((x) => ({ ...x, address: e?.message || 'Could not get your location' }));
    } finally { setLocating(false); }
  };

  const submit = async () => {
    for (let i = 0; i < 3; i += 1) if (!validate(i)) { setStep(i); return; }
    setSaving(true); setServerError('');
    try {
      const res = await api.book({
        type: 'booking', providerId: doctorId || undefined, name: f.name.trim(), phone: cleanMobile(f.phone), email: user?.email || undefined,
        city: f.city.trim(), pincode: f.pincode.trim(), district: f.district.trim() || undefined, state: f.state.trim() || undefined, locality: f.locality.trim() || undefined,
        address: f.visitType === 'home' ? f.address.trim() : undefined, service: f.service || undefined, visitType: f.visitType,
        dutyHours: duty.length ? f.dutyHours : undefined, labTests: isLab && f.labTests.length ? f.labTests : undefined,
        preferredDate: f.date, preferredTime: f.time, message: f.message.trim() || undefined, source: 'mobile-app', consent: true,
      });
      setLastBooking({ ...res, providerName: doctor?.name });
      router.replace('/booked');
    } catch (e) {
      const err = e as ApiError;
      setServerError(err.message);
      if (err.status === 409) { patch({ time: '' }); setSlotReload((n) => n + 1); setStep(1); }
    } finally { setSaving(false); }
  };

  if (loadErr) return <ErrorView error={loadErr} onRetry={loadBase} />;
  if (!services || (doctorId && !doctor)) return <Loading />;

  const timeLabel = duty.length ? 'Duty start time' : isLab ? 'Sample collection time' : 'Time';
  return (
    <Screen footer={
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title={step ? 'Back' : 'Cancel'} variant="outline" onPress={back} style={{ flex: 1 }} />
        {step < 3 ? <Button title="Continue" iconRight="arrow-forward" onPress={next} style={{ flex: 2 }} testID="book-next" />
          : <Button title={fixedSlots ? 'Confirm booking' : 'Send request'} icon="checkmark" onPress={submit} loading={saving} style={{ flex: 2 }} testID="book-confirm" />}
      </View>
    }>
      {/* progress */}
      <View style={s.steps}>
        {STEPS.map((t, i) => (
          <View key={t} style={s.stepItem}>
            <View style={[s.stepDot, i <= step && { backgroundColor: colors.secondary, borderColor: colors.secondary }]}>
              {i < step ? <Ionicons name="checkmark" size={13} color="#fff" /> : <Text style={[s.stepNum, i <= step && { color: '#fff' }]}>{i + 1}</Text>}
            </View>
            <Text style={[s.stepText, i === step && { color: colors.text, fontWeight: '800' }]} numberOfLines={1}>{t}</Text>
          </View>
        ))}
      </View>

      {doctor && (
        <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 16 }}>
          <Avatar name={doctor.name} img={doctor.img} size={48} />
          <View style={{ flex: 1 }}><Text style={s.dName}>{doctor.name}</Text><Text style={s.dSpec}>{doctor.spec || doctor.profession}</Text></View>
          {!!fee && <Text style={s.fee}>{inr(fee)}</Text>}
        </Card>
      )}
      {!!serverError && <View style={{ marginBottom: 14 }}><Notice tone="danger" text={serverError} /></View>}

      {step === 0 && (
        <>
          {(!doctor || serviceOptions.length > 0) && (
            <Select label="Service (optional)" value={f.service} options={[{ label: doctor ? 'General consultation / care visit' : 'Not sure yet', value: '' }, ...serviceOptions.map((x) => ({ label: x, value: x }))]} onChange={(v) => patch({ service: v, labTests: [] })} error={errors.service} placeholder="Choose a service" testID="book-service" />
          )}
          <Text style={s.label}>Consultation type <Text style={{ color: colors.secondary }}>*</Text></Text>
          <View style={{ gap: 10, marginBottom: 6 }}>
            {allowedTypes.map((t) => {
              const on = f.visitType === t;
              const m = (doctor?.modes || []).find((x) => x.type === t);
              return (
                <Pressable key={t} onPress={() => patch({ visitType: t, date: '', time: '' })} style={[s.type, on && s.typeOn]} accessibilityRole="radio" accessibilityState={{ checked: on }} testID={`type-${t}`}>
                  <IconBox name={VISIT_ICON[t] as any} color={on ? '#fff' : colors.accent} bg={on ? colors.secondary : colors.purpleSoft} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.typeT}>{VISIT_LABEL[t]}</Text>
                    <Text style={s.typeD}>{t === 'home' ? 'The professional visits your address' : t === 'clinic' ? 'Visit the clinic at your slot' : 'Video / phone consultation'}{m?.hours ? ` · ${m.hours}` : ''}</Text>
                  </View>
                  {!!m?.fee && <Text style={s.fee}>{inr(m.fee)}</Text>}
                  <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? colors.secondary : colors.borderStrong} />
                </Pressable>
              );
            })}
          </View>
          {!!errors.visitType && <Text style={s.err}>{errors.visitType}</Text>}
          {f.service && visitTypesOf(service).length < 3 && <Text style={s.hint}>{f.service} is available as {visitTypesOf(service).map((t) => VISIT_LABEL[t].toLowerCase()).join(' or ')} only.</Text>}
          {!!duty.length && (
            <>
              <Text style={[s.label, { marginTop: 14 }]}>Duty hours <Text style={{ color: colors.secondary }}>*</Text></Text>
              <View style={s.chips}>{duty.map((h) => <Chip key={h} label={h} icon="timer-outline" active={f.dutyHours === h} onPress={() => patch({ dutyHours: h })} />)}</View>
              {!!errors.dutyHours && <Text style={s.err}>{errors.dutyHours}</Text>}
            </>
          )}
          {isLab && (
            <>
              <Text style={[s.label, { marginTop: 14 }]}>Tests needed (optional)</Text>
              <View style={s.chips}>{LAB_TESTS.map((t) => <Chip key={t} label={t} active={f.labTests.includes(t)} onPress={() => patch({ labTests: f.labTests.includes(t) ? f.labTests.filter((x) => x !== t) : [...f.labTests, t] })} />)}</View>
            </>
          )}
        </>
      )}

      {step === 1 && (
        <>
          {doctorId && slotsLoading ? <Loading label="Loading free slots…" /> : (
            <>
              <Text style={s.label}>Date</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
                {(fixedSlots ? slots!.days.map((d) => d.date) : openDays).map((d) => {
                  const L = dayLabel(d);
                  const on = f.date === d;
                  const free = fixedSlots ? slots!.days.find((x) => x.date === d)!.slots.filter((x) => x.available).length : null;
                  const none = free === 0;
                  return (
                    <Pressable key={d} onPress={() => patch({ date: d, time: '' })} style={[s.day, on && s.dayOn, none && !on && { opacity: 0.5 }]} accessibilityLabel={fmtDate(`${d}T12:00:00+05:30`)} testID={`day-${d}`}>
                      <Text style={[s.dayDow, on && { color: '#fff' }]}>{d === istToday() ? 'Today' : L.dow}</Text>
                      <Text style={[s.dayNum, on && { color: '#fff' }]}>{L.day}</Text>
                      <Text style={[s.dayMon, on && { color: '#fff' }]}>{free === null ? L.month : none ? 'Full' : `${free} free`}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              {!!errors.date && <Text style={s.err}>{errors.date}</Text>}

              <Text style={[s.label, { marginTop: 18 }]}>{timeLabel}</Text>
              {fixedSlots ? (
                slotDay && slotDay.slots.length ? (
                  <View style={s.grid}>
                    {slotDay.slots.map((x) => {
                      const t24 = slotTo24(x.time);
                      const on = f.time === t24;
                      return (
                        <Pressable key={x.time} disabled={!x.available} onPress={() => patch({ time: t24 })} style={[s.slot, on && s.slotOn, !x.available && s.slotOff]} testID={x.available ? 'slot-free' : undefined}>
                          <Text style={[s.slotText, on && { color: '#fff' }, !x.available && { color: colors.textMuted, textDecorationLine: 'line-through' }]}>{x.time}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : <Notice tone="warning" text="No slots on this day. Please choose another date." />
              ) : (
                <>
                  <View style={s.grid}>
                    {openTimes.map((t) => (
                      <Pressable key={t} onPress={() => patch({ time: t })} style={[s.slot, f.time === t && s.slotOn]} testID="slot-open">
                        <Text style={[s.slotText, f.time === t && { color: '#fff' }]}>{label12(t)}</Text>
                      </Pressable>
                    ))}
                  </View>
                  {!openTimes.length && <Notice tone="warning" text="No more times today – please choose another date." />}
                  <View style={{ marginTop: 12 }}><Notice text="This is your preferred time. A Carevaa care advisor will call to confirm the exact time and professional." /></View>
                </>
              )}
              {!!errors.time && <Text style={s.err}>{errors.time}</Text>}
              {fixedSlots && !!slots?.hours && <Text style={s.hint}>Timings: {slots.hours}</Text>}
            </>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <Input label="Patient name" required value={f.name} onChangeText={(v) => patch({ name: v })} error={errors.name} autoComplete="name" testID="book-name" />
          <Input label="Mobile number" required prefix="+91" value={f.phone} onChangeText={(v) => patch({ phone: v.replace(/\D/g, '').slice(0, 10) })} keyboardType="phone-pad" error={errors.phone} hint="Our team and the professional will call this number" testID="book-phone" />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Input label="PIN code" required value={f.pincode} onChangeText={(v) => patch({ pincode: v.replace(/\D/g, '').slice(0, 6) })} keyboardType="number-pad" error={errors.pincode} hint={pin.checking ? 'Checking…' : f.state ? [f.district, f.state].filter(Boolean).join(', ') : undefined} testID="book-pincode" /></View>
            <View style={{ flex: 1 }}><Input label="City" required value={f.city} onChangeText={(v) => patch({ city: v })} error={errors.city} testID="book-city" /></View>
          </View>
          {pin.localities.length > 0 && <Select label="Area / locality" required value={f.locality} options={pin.localities} onChange={(v) => patch({ locality: v })} error={errors.locality} searchable />}
          {f.visitType === 'home' && (
            <>
              <Input label={doctor ? 'House / flat no. and street' : 'House / flat no. and street (optional)'} required={!!doctor} value={f.address} onChangeText={(v) => patch({ address: v })} error={errors.address} multiline placeholder="e.g. Flat 4B, Green Residency, 2nd Cross Road" testID="book-address" />
              <Pressable onPress={fillFromLocation} disabled={locating} style={s.loc} hitSlop={6}>
                <Ionicons name="navigate-outline" size={16} color={colors.accent} />
                <Text style={s.locText}>{locating ? 'Getting your location…' : 'Use my current location'}</Text>
              </Pressable>
            </>
          )}
          <Input label="Notes for the professional (optional)" value={f.message} onChangeText={(v) => patch({ message: v.slice(0, 500) })} multiline placeholder="Symptoms, reports or anything we should know" />
        </>
      )}

      {step === 3 && (
        <Card>
          <Text style={s.review}>Please check the details</Text>
          {([
            ['Professional', doctor ? `${doctor.name}${doctor.spec ? ` · ${doctor.spec}` : ''}` : 'Assigned by the Carevaa care team'],
            ['Service', f.service || (doctor ? 'Consultation' : 'Not sure yet – the care team will advise')],
            ['Type', f.visitType ? VISIT_LABEL[f.visitType] : ''],
            ['Duty hours', duty.length ? f.dutyHours : ''],
            ['Tests', isLab ? f.labTests.join(', ') : ''],
            ['Date', fmtDate(`${f.date}T12:00:00+05:30`, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })],
            [timeLabel, f.time ? label12(f.time) : ''],
            ['Fee', fee ? `${inr(fee)} (pay at the visit)` : ''],
            ['Patient', `${f.name} · +91 ${cleanMobile(f.phone)}`],
            ['Address', [f.visitType === 'home' ? f.address : '', f.locality, f.city, f.pincode].filter(Boolean).join(', ')],
          ] as [string, string][]).filter(([, v]) => v).map(([k, v]) => (
            <View key={k} style={s.rRow}><Text style={s.rK}>{k}</Text><Text style={s.rV}>{v}</Text></View>
          ))}
          <View style={{ marginTop: 12 }}>
            <Notice tone={fixedSlots ? 'success' : 'info'} text={fixedSlots ? 'This slot is booked straight away and you get a token number.' : 'Your request goes to the Carevaa care team, who will call you to confirm.'} />
          </View>
        </Card>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  steps: { flexDirection: 'row', marginBottom: 18, gap: 4 },
  stepItem: { flex: 1, alignItems: 'center', gap: 5 },
  stepDot: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  stepNum: { fontSize: 12, fontWeight: '800', color: colors.textMuted },
  stepText: { fontSize: 11.5, color: colors.textMuted, fontWeight: '600' },
  dName: { fontSize: 15.5, fontWeight: '800', color: colors.text },
  dSpec: { fontSize: 13, color: colors.textSoft, marginTop: 2 },
  fee: { fontSize: 15, fontWeight: '800', color: colors.secondary },
  label: { fontSize: 13.5, fontWeight: '700', color: colors.text, marginBottom: 8 },
  type: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: 12 },
  typeOn: { borderColor: colors.secondary, backgroundColor: '#FFF8FA' },
  typeT: { fontSize: 15, fontWeight: '800', color: colors.text },
  typeD: { fontSize: 12.5, color: colors.textSoft, marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  err: { color: colors.danger, fontSize: 12.5, marginTop: 6 },
  hint: { color: colors.textMuted, fontSize: 12.5, marginTop: 8 },
  day: { width: 66, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', alignItems: 'center' },
  dayOn: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  dayDow: { fontSize: 12, color: colors.textSoft, fontWeight: '700' },
  dayNum: { fontSize: 20, fontWeight: '800', color: colors.text, marginVertical: 2 },
  dayMon: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { width: '31%', flexGrow: 1, maxWidth: 160, minHeight: 44, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  slotOn: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  slotOff: { backgroundColor: colors.tint },
  slotText: { fontSize: 13.5, fontWeight: '700', color: colors.text },
  loc: { flexDirection: 'row', gap: 6, alignItems: 'center', alignSelf: 'flex-start', marginTop: -6, marginBottom: 14 },
  locText: { color: colors.accent, fontWeight: '700', fontSize: 13.5 },
  review: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 6 },
  rRow: { flexDirection: 'row', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 10 },
  rK: { width: 108, fontSize: 13.5, color: colors.textMuted },
  rV: { flex: 1, fontSize: 14.5, color: colors.text, fontWeight: '600' },
});
