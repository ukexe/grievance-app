'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

type UserRole = 'user' | 'employee' | 'admin';

function isUserRole(value: unknown): value is UserRole {
  return value === 'user' || value === 'employee' || value === 'admin';
}

export default function LandingPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;

    const redirectAuthenticatedUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!active) return;

      if (!session) {
        setCheckingSession(false);
        return;
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!active) return;

      if (!error && isUserRole(profile?.role)) {
        router.replace(`/dashboard/${profile.role}`);
        return;
      }

      setCheckingSession(false);
    };

    void redirectAuthenticatedUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        void redirectAuthenticatedUser();
      } else if (event === 'SIGNED_OUT' && active) {
        setCheckingSession(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-blue-500 to-indigo-600 text-white">
        <p className="text-lg">Checking your session...</p>
      </div>
    );
  }

  return (
    <>
      <style jsx>{`
        .fade-in {
          animation: fadeIn 1s ease-in-out;
        }
        @keyframes fadeIn {
          0% {
            opacity: 0;
            transform: translateY(20px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-r from-blue-500 to-indigo-600 text-white fade-in">
        <h1 className="text-5xl font-bold mb-6 tracking-tight drop-shadow-lg">
          Grievance Management System
        </h1>
        <p className="text-xl mb-10 font-light tracking-wide opacity-90">
          Submit and track your grievances with ease.
        </p>
        <div className="space-x-6">
          <Link href="/sign-in">
            <button className="px-8 py-3 bg-white text-blue-600 rounded-lg shadow-md hover:bg-gray-100 hover:scale-105 transition-all duration-300 font-semibold">
              Sign In
            </button>
          </Link>
          <Link href="/sign-up">
            <button className="px-8 py-3 bg-white text-blue-600 rounded-lg shadow-md hover:bg-gray-100 hover:scale-105 transition-all duration-300 font-semibold">
              Sign Up
            </button>
          </Link>
        </div>
      </div>
    </>
  );
}