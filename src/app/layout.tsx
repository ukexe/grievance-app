import { supabase } from '../lib/supabase';
import './globals.css';
import { redirect } from 'next/navigation';

export const metadata = {
  title: 'Grievance Management System',
  description: 'A system to submit and track grievances',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Handle session in individual page components or layouts instead of here
  // This prevents redirection issues in server components

  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-100">
        {children}
      </body>
    </html>
  );
}