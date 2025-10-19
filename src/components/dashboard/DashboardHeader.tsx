"use client";

import { SidebarTrigger } from '@/components/ui/sidebar';
import { ThemeToggle } from '@/components/ui/theme-toggle';

export function DashboardHeader() {
  return (
    <div className="border-b">
      <div className="flex h-16 items-center px-4 justify-between">
        <div className="flex items-center">
          <SidebarTrigger />
          <div className="ml-4">
            <h1 className="text-2xl font-bold">DominAD Dashboard</h1>
          </div>
        </div>
        <ThemeToggle />
      </div>
    </div>
  );
}
