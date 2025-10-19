"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LANDING_COPY } from "@/lib/landing/copywriting";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

export function LandingNav() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo/Brand */}
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/dominad-logo.svg"
              alt={LANDING_COPY.nav.brandName}
              width={120}
              height={40}
              className="h-8 w-auto"
              priority
            />
          </Link>

          {/* Center Menu - can be expanded later */}
          <div className="hidden md:flex items-center gap-6">
            {/* Future navigation links can go here */}
          </div>

          {/* Theme Toggle and Auth Buttons */}
          <div className="flex items-center gap-4">
            <ThemeToggle />
            {isLoading ? (
              <Button disabled>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading...
              </Button>
            ) : isAuthenticated ? (
              <Button asChild>
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button variant="outline" asChild>
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button asChild>
                  <Link href="/signup">{LANDING_COPY.cta.signup}</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
