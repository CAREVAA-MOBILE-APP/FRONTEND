import { useEffect, useRef, useState } from 'react';
import { lookupPincode } from '@/lib/location';
import { isPincode } from '@/lib/validate';

type Addr = { pincode: string; city: string; district: string; state: string; locality: string };

// When a valid PIN code is typed, fills city / district / state and offers the post-office areas as localities.
export function usePincode<T extends Addr>(form: T, patch: (p: Partial<Addr>) => void) {
  const [localities, setLocalities] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [found, setFound] = useState<boolean | null>(null);
  const last = useRef('');
  useEffect(() => {
    const pin = form.pincode.trim();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when the PIN code is cleared
    if (!isPincode(pin)) { setLocalities([]); setFound(null); last.current = ''; return; }
    if (pin === last.current) return;
    last.current = pin;
    let live = true;
    setChecking(true);
    lookupPincode(pin).then((r) => {
      if (!live) return;
      setChecking(false);
      const ok = !!(r.state || r.district || r.city);
      setFound(ok ? true : r.notFound ? false : null);
      setLocalities(r.localities || []);
      if (ok) patch({ city: form.city || r.city || '', district: r.district || '', state: r.state || '', locality: (r.localities || []).includes(form.locality) ? form.locality : form.locality && !(r.localities || []).length ? form.locality : '' });
    });
    return () => { live = false; };
  }, [form.pincode]); // eslint-disable-line react-hooks/exhaustive-deps
  return { localities, checking, found };
}
