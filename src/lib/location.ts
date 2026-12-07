import * as Location from 'expo-location';
import { api } from '@/api';

export type Place = { pincode?: string; city?: string; district?: string; state?: string; locality?: string; address?: string };

// Uses the phone's location (only when the patient taps "Use my location") to fill the address.
export async function currentPlace(): Promise<Place> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (!perm.granted) throw new Error(perm.canAskAgain ? 'Location permission was not given.' : 'Location is turned off for Carevaa. You can allow it in your phone settings, or type the address.');
  if (!(await Location.hasServicesEnabledAsync())) throw new Error('Please turn on location services, or type the address.');
  const pos = await Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error('Could not get your location. Please type the address.')), 20000)),
  ]);
  const [g] = await Location.reverseGeocodeAsync({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
  if (!g) throw new Error('Could not find the address for your location.');
  const address = [g.name, g.street, g.district].filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
  return {
    pincode: (g.postalCode || '').replace(/\s/g, ''),
    city: g.city || g.subregion || '',
    district: g.subregion || g.city || '',
    state: g.region || '',
    locality: g.district || g.street || '',
    address,
  };
}

// city / district / state for a PIN code (the same lookup the website uses)
// notFound is set only when the PIN code really does not exist (not when the lookup service is down)
export async function lookupPincode(pin: string): Promise<Place & { localities?: string[]; notFound?: boolean }> {
  try {
    const r = await api.pincode(pin);
    return { city: r.city || r.district, district: r.district, state: r.state, localities: [...new Set((r.offices || []).map((o) => o.name).filter(Boolean))] };
  } catch (e: any) {
    return e?.status === 404 ? { notFound: true } : {};
  }
}
