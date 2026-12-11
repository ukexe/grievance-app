'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Header from '@/components/Header';
import ProtectedRoute from '@/components/ProtectedRoute';
import { supabase } from '@/lib/supabase';

interface EmployeeProfile {
  id: string;
  category_id: number | null;
  designation: 'Lead' | 'Senior' | 'Junior' | null;
}

interface Person {
  name: string;
  designation: string | null;
}

interface GrievanceAction {
  id: number;
  action_text: string;
  created_at: string;
  employee: Person | null;
}

interface Delegation {
  id: number;
  delegated_at: string;
  from_profile: Person | null;
  to_profile: Person | null;
}

interface RawGrievance {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  location: string;
  language: string;
  created_at: string;
  updated_at: string;
  file_url: string | null;
  category_id: number;
  assigned_employee_id: string | null;
  categories: { name: string } | { name: string }[] | null;
  assignee: Person | Person[] | null;
  grievance_actions: Array<Omit<GrievanceAction, 'employee'> & {
    employee: Person | Person[] | null;
  }> | null;
  grievance_delegations: Array<Omit<Delegation, 'from_profile' | 'to_profile'> & {
    from_profile: Person | Person[] | null;
    to_profile: Person | Person[] | null;
  }> | null;
}

interface Grievance {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  location: string;
  language: string;
  created_at: string;
  updated_at: string;
  file_url: string | null;
  category: { name: string } | null;
  assignee: Person | null;
  actions: GrievanceAction[];
  delegations: Delegation[];
}

function firstRelation<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to load grievance details.';
}

export default function EmployeeGrievanceDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [grievance, setGrievance] = useState<Grievance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadGrievance = async () => {
      try {
        setLoading(true);
        setError(null);

        const grievanceId = Number(id);
        if (!Number.isInteger(grievanceId) || grievanceId <= 0) {
          throw new Error('Invalid grievance identifier.');
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error('You must sign in to view this grievance.');

        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, category_id, designation')
          .eq('id', session.user.id)
          .eq('role', 'employee')
          .maybeSingle();

        if (profileError || !profileData) {
          throw new Error('Employee profile not found.');
        }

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
            description,
            status,
            priority,
            location,
            language,
            created_at,
            updated_at,
            file_url,
            category_id,
            assigned_employee_id,
            categories!category_id (name),
            assignee:profiles!grievances_assigned_employee_id_fkey (name, designation),
            grievance_actions!grievance_id (
              id,
              action_text,
              created_at,
              employee:profiles!grievance_actions_employee_id_fkey (name, designation)
            ),
            grievance_delegations!grievance_id (
              id,
              delegated_at,
              from_profile:from_employee_id (name, designation),
              to_profile:to_employee_id (name, designation)
            )
          `)
          .eq('id', grievanceId);

        if (profile.designation === 'Lead') {
          query = query.eq('category_id', profile.category_id);
        } else {
          query = query.in('assigned_employee_id', allowedEmployeeIds);
        }

        const { data, error: grievanceError } = await query.maybeSingle();
        if (grievanceError) throw grievanceError;
        if (!data) throw new Error('Grievance not found or you do not have access.');

        const raw = data as unknown as RawGrievance;
        const normalized: Grievance = {
          id: raw.id,
          title: raw.title,
          description: raw.description,
          status: raw.status,
          priority: raw.priority,
          location: raw.location,
          language: raw.language,
          created_at: raw.created_at,
          updated_at: raw.updated_at,
          file_url: raw.file_url,
          category: firstRelation(raw.categories),
          assignee: firstRelation(raw.assignee),
          actions: (raw.grievance_actions || [])
            .map((action) => ({
              id: action.id,
              action_text: action.action_text,
              created_at: action.created_at,
              employee: firstRelation(action.employee),
            }))
            .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
          delegations: (raw.grievance_delegations || [])
            .map((delegation) => ({
              id: delegation.id,
              delegated_at: delegation.delegated_at,
              from_profile: firstRelation(delegation.from_profile),
              to_profile: firstRelation(delegation.to_profile),
            }))
            .sort((a, b) => Date.parse(b.delegated_at) - Date.parse(a.delegated_at)),
        };

        if (active) setGrievance(normalized);
      } catch (caught: unknown) {
        if (active) setError(messageFrom(caught));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadGrievance();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <ProtectedRoute role="employee">
      <div className="min-h-screen bg-gray-100">
        <Header role="employee" />
        <main className="mx-auto max-w-5xl p-6 md:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-bold text-gray-900">Grievance Details</h1>
            <Link
              href="/dashboard/employee"
              className="rounded-lg bg-gray-700 px-4 py-2 text-white hover:bg-gray-800"
            >
              Back to Dashboard
            </Link>
          </div>

          {loading && <p className="rounded-lg bg-white p-5 text-gray-600">Loading grievance...</p>}
          {error && <p className="rounded-lg bg-red-50 p-5 text-red-700">{error}</p>}

          {grievance && (
            <div className="space-y-6">
              <section className="rounded-xl bg-white p-6 shadow">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-semibold text-gray-900">{grievance.title}</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Created {new Date(grievance.created_at).toLocaleString()} · Updated{' '}
                      {new Date(grievance.updated_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-700">
                      {grievance.status}
                    </span>
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-sm text-orange-700">
                      {grievance.priority}
                    </span>
                  </div>
                </div>

                <dl className="grid gap-4 md:grid-cols-2">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Category</dt>
                    <dd className="text-gray-900">{grievance.category?.name || 'Unknown'}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Location</dt>
                    <dd className="text-gray-900">{grievance.location}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Language</dt>
                    <dd className="text-gray-900">{grievance.language}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Assigned employee</dt>
                    <dd className="text-gray-900">
                      {grievance.assignee
                        ? `${grievance.assignee.name} (${grievance.assignee.designation || 'Employee'})`
                        : 'Unassigned'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5">
                  <h3 className="text-sm font-medium text-gray-500">Description</h3>
                  <p className="mt-1 whitespace-pre-wrap text-gray-900">{grievance.description}</p>
                </div>

                {grievance.file_url && (
                  <a
                    href={grievance.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-block text-blue-700 underline"
                  >
                    Open submitted attachment
                  </a>
                )}
              </section>

              <section className="rounded-xl bg-white p-6 shadow">
                <h2 className="mb-4 text-xl font-semibold text-gray-900">Action History</h2>
                {grievance.actions.length === 0 ? (
                  <p className="text-gray-500">No actions recorded.</p>
                ) : (
                  <div className="space-y-3">
                    {grievance.actions.map((action) => (
                      <article key={action.id} className="rounded-lg border border-gray-200 p-4">
                        <p className="text-gray-900">{action.action_text}</p>
                        <p className="mt-2 text-sm text-gray-500">
                          {action.employee?.name || 'Unknown employee'} ·{' '}
                          {new Date(action.created_at).toLocaleString()}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-xl bg-white p-6 shadow">
                <h2 className="mb-4 text-xl font-semibold text-gray-900">Delegation History</h2>
                {grievance.delegations.length === 0 ? (
                  <p className="text-gray-500">No delegation history recorded.</p>
                ) : (
                  <div className="space-y-3">
                    {grievance.delegations.map((delegation) => (
                      <article key={delegation.id} className="rounded-lg border border-gray-200 p-4">
                        <p className="text-gray-900">
                          {delegation.from_profile?.name || 'Unknown'} →{' '}
                          {delegation.to_profile?.name || 'Unknown'}
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                          {new Date(delegation.delegated_at).toLocaleString()}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
