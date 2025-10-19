"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LandingNav } from "@/components/landing/LandingNav";
import { HeroSection } from "@/components/landing/HeroSection";
import { AISearchBar } from "@/components/landing/AISearchBar";
import { SuggestionChips } from "@/components/landing/SuggestionChips";
import { BlurredSignupOverlay } from "@/components/landing/BlurredSignupOverlay";
import { PreSignupDialog } from "@/components/landing/PreSignupDialog";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function LandingPage() {
  const [showPreSignup, setShowPreSignup] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  // Optionally redirect authenticated users to dashboard
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      // Show a welcome message for authenticated users
      toast.success("Welcome back! Redirecting to your dashboard...");
      setTimeout(() => {
        router.push("/dashboard");
      }, 1500);
    }
  }, [isAuthenticated, isLoading, router]);

  const handleSend = () => {
    // Show pre-signup dialog first
    setShowPreSignup(true);
  };

  const handleProceedToSignup = () => {
    // Close pre-signup dialog and show signup overlay
    setShowPreSignup(false);
    setShowSignup(true);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setSearchQuery(suggestion);
  };

  return (
    <>
      <LandingNav />
      <main
        className={cn(
          "min-h-screen flex flex-col items-center justify-center px-4 pt-16",
          (showSignup || showPreSignup) && "blur-content"
        )}
      >
        <div className="w-full max-w-5xl mx-auto space-y-12">
          <HeroSection />
          <div className="space-y-6">
            <AISearchBar
              onSend={handleSend}
              value={searchQuery}
              onChange={setSearchQuery}
            />
            <SuggestionChips onSuggestionClick={handleSuggestionClick} />
          </div>
        </div>
      </main>
      <PreSignupDialog
        open={showPreSignup}
        onOpenChange={setShowPreSignup}
        onProceedToSignup={handleProceedToSignup}
      />
      <BlurredSignupOverlay
        isOpen={showSignup}
        onClose={() => setShowSignup(false)}
      />
    </>
  );
}
