import { Redirect } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';

// start screen: the dashboard when signed in, otherwise the welcome screen
export default function Index() {
  const { user } = useAuth();
  return <Redirect href={user ? '/home' : '/welcome'} />;
}
