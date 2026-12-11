'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

// Dynamically import AIAssistant with no SSR to avoid hydration issues
const AIAssistant = dynamic(() => import('@/components/AIAssistant'), {
  ssr: false,
});

type UserRole = 'user' | 'employee' | 'admin';

function isUserRole(value: unknown): value is UserRole {
  return value === 'user' || value === 'employee' || value === 'admin';
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!active) return;

      if (!session) {
        router.replace('/sign-in');
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!active) return;

      if (profileError || !isUserRole(profile?.role)) {
        setError('Your account does not have a valid dashboard profile.');
        return;
      }

      setError(null);
      setUserRole(profile.role);
    };

    void loadProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        router.replace('/sign-in');
      } else if (event === 'SIGNED_IN') {
        void loadProfile();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
        <p className="max-w-lg rounded-lg bg-red-50 p-4 text-center text-red-700">{error}</p>
      </div>
    );
  }

  if (!userRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-gray-600">Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <>
      {children}
      <AIAssistant userRole={userRole} />
    </>
  );
} 