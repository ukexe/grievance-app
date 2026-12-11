'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import ProtectedRoute from '@/components/ProtectedRoute';
import { supabase } from '@/lib/supabase';

interface EmployeeProfile {
  id: string;
  category_id: number | null;
  designation: 'Lead' | 'Senior' | 'Junior' | null;
}

interface ResolvedGrievance {
  id: number;
  title: string;
  status: 'Resolved' | 'Closed';
  priority: 'Low' | 'Medium' | 'High';
  created_at: string;
  updated_at: string;
  category: { name: string } | null;
  assignee: { name: string; designation: string | null } | null;
}

interface RawResolvedGrievance {
  id: number;
  title: string;
  status: 'Resolved' | 'Closed';
  priority: 'Low' | 'Medium' | 'High';
  created_at: string;
  updated_at: string;
  categories: { name: string } | { name: string }[] | null;
  assignee:
    | { name: string; designation: string | null }
    | Array<{ name: string; designation: string | null }>
    | null;
}

function firstRelation<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to load resolved grievances.';
}

export default function ResolvedGrievancesPage() {
  const [grievances, setGrievances] = useState<ResolvedGrievance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadResolved = async () => {
      try {
        setLoading(true);
        setError(null);

        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error('You must sign in to view the resolved archive.');

        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, category_id, designation')
          .eq('id', session.user.id)
          .eq('role', 'employee')
          .maybeSingle();

        if (profileError || !profileData) throw new Error('Employee profile not found.');

        const profile = profileData as EmployeeProfile;
        if (!profile.category_id || !profile.designation) {
          throw new Error('Employee department or designation is not configured.');
        }

        let allowedEmployeeIds = [profile.id];
        if (profile.designation === 'Senior') {
          const { data: reports, error: reportsError } = await supabase
            .from('department_hierarchy')
            .select('employee_id')
            .eq('parent_employee_id', profile.id)
            .eq('category_id', profile.category_id);

          if (reportsError) throw reportsError;
          allowedEmployeeIds = [
            profile.id,
            ...((reports || []) as Array<{ employee_id: string }>).map((report) => report.employee_id),
          ];
        }

        let query = supabase
          .from('grievances')
          .select(`
            id,
            title,
            status,
            priority,
            created_at,
            updated_at,
            categories!category_id (name),
            assignee:profiles!grievances_assigned_employee_id_fkey (name, designation)
          `)
          .in('status', ['Resolved', 'Closed'])
          .order('updated_at', { ascending: false })
          .limit(100);

        if (profile.designation === 'Lead') {
          query = query.eq('category_id', profile.category_id);
        } else {
          query = query.in('assigned_employee_id', allowedEmployeeIds);
        }

        const { data, error: queryError } = await query;
        if (queryError) throw queryError;

        const normalized = ((data || []) as unknown as RawResolvedGrievance[]).map((item) => ({
          id: item.id,
          title: item.title,
          status: item.status,
          priority: item.priority,
          created_at: item.created_at,
          updated_at: item.updated_at,
          category: firstRelation(item.categories),
          assignee: firstRelation(item.assignee),
        }));

        if (active) setGrievances(normalized);
      } catch (caught: unknown) {
        if (active) setError(errorMessage(caught));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadResolved();
    return () => {
      active = false;
    };
  }, []);

  return (
    <ProtectedRoute role="employee">
      <div className="min-h-screen bg-gray-100">
        <Header role="employee" />
        <main className="mx-auto max-w-6xl p-6 md:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Resolved Archive</h1>
              <p className="mt-1 text-gray-600">Resolved and closed grievances within your employee scope.</p>
            </div>
            <Link
              href="/dashboard/employee"
              className="rounded-lg bg-gray-700 px-4 py-2 text-white hover:bg-gray-800"
            >
              Back to Dashboard
            </Link>
          </div>

          {loading && <p className="rounded-lg bg-white p-5 text-gray-600">Loading archive...</p>}
          {error && <p className="rounded-lg bg-red-50 p-5 text-red-700">{error}</p>}

          {!loading && !error && grievances.length === 0 && (
            <p className="rounded-lg bg-white p-5 text-gray-600">No resolved grievances are available.</p>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {grievances.map((grievance) => (
              <article key={grievance.id} className="rounded-xl bg-white p-5 shadow">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold text-gray-900">{grievance.title}</h2>
                  <span className="rounded-full bg-green-50 px-3 py-1 text-sm text-green-700">
                    {grievance.status}
                  </span>
                </div>
                <dl className="mt-4 grid gap-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-gray-500">Category</dt>
                    <dd className="text-right text-gray-900">{grievance.category?.name || 'Unknown'}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-gray-500">Priority</dt>
                    <dd className="text-right text-gray-900">{grievance.priority}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-gray-500">Assigned employee</dt>
                    <dd className="text-right text-gray-900">{grievance.assignee?.name || 'Unassigned'}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-gray-500">Updated</dt>
                    <dd className="text-right text-gray-900">
                      {new Date(grievance.updated_at || grievance.created_at).toLocaleString()}
                    </dd>
                  </div>
                </dl>
                <Link
                  href={`/dashboard/employee/grievance/${grievance.id}`}
                  className="mt-5 inline-block text-blue-700 underline"
                >
                  Open details
                </Link>
              </article>
            ))}
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}
