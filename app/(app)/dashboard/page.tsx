import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import LogoutButton from './LogoutButton';

export default async function DashboardPage() {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.getUser();

  if (!data?.user || error) {
    redirect('/login');
  }

  return (
    <main style={{ padding: 32 }}>
      <h1>Dashboard</h1>
      <p>Welcome, {data.user.email}</p>
      <LogoutButton />
    </main>
  );
}

