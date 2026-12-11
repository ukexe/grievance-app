'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

type UserRole = 'user' | 'employee' | 'admin';

export default function ProtectedRoute({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const checkUser = async () => {
      try {
        if (active) {
          setIsLoading(true);
          setError(null);
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (!active) return;

        if (!session) {
          setIsAuthorized(false);
          router.replace('/sign-in');
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', session.user.id)
          .maybeSingle();

        if (!active) return;

        if (profileError) {
          throw profileError;
        }

        if (profile?.role !== role) {
          setIsAuthorized(false);
          setError(`This page requires the ${role} role.`);
          router.replace(profile?.role ? `/dashboard/${profile.role}` : '/sign-in');
          return;
        }

        setIsAuthorized(true);
      } catch (caught) {
        if (!active) return;
        setIsAuthorized(false);
        setError(caught instanceof Error ? caught.message : 'Unable to verify your account.');
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setIsAuthorized(false);
        router.replace('/sign-in');
      } else if (event === 'SIGNED_IN') {
        void checkUser();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router, role]);

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-100">Loading...</div>;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
        <p className="max-w-lg rounded-lg bg-red-50 p-4 text-center text-red-700">{error}</p>
      </div>
    );
  }

  return isAuthorized ? <>{children}</> : null;
}