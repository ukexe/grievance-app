'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

export default function LandingPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in and redirect to dashboard if they are
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session) {
          // User is logged in, get their role
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', session.user.id)
            .single();
          
          if (profile && profile.role) {
            // Redirect to the appropriate dashboard
            router.push(`/dashboard/${profile.role}`);
            return;
          }
        }
        
        // If we get here, user is not logged in or has no profile
        setIsLoading(false);
      } catch (error) {
        console.error('Auth check error:', error);
        setIsLoading(false);
      }
    };
    
    checkAuth();
  }, [router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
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