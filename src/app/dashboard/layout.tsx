import { cookies } from 'next/headers';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { DashboardSidebar } from '@/components/dashboard/Sidebar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Toaster } from '@/components/ui/sonner';
import { CompetitorProvider } from '@/contexts/CompetitorContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { requireAuth } from '@/lib/auth/session';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Require authentication - will redirect to login if not authenticated
  const user = await requireAuth();

  const cookieStore = await cookies();
  const sidebarState = cookieStore.get('sidebar_state');
  const defaultOpen = sidebarState?.value === 'true';

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <DashboardSidebar userEmail={user.email} />
      <SidebarInset>
        <DashboardHeader />
        <ErrorBoundary>
          <CompetitorProvider>
            <div className="p-6">{children}</div>
          </CompetitorProvider>
        </ErrorBoundary>
      </SidebarInset>
      <Toaster />
    </SidebarProvider>
  );
}
