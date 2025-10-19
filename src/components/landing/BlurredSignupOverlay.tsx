"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SignupForm } from "@/components/auth/SignupForm";
import { LoginForm } from "@/components/auth/LoginForm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

interface BlurredSignupOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BlurredSignupOverlay({ isOpen, onClose }: BlurredSignupOverlayProps) {
  const [showLogin, setShowLogin] = useState(false);
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  // If user is already authenticated, redirect to dashboard
  useEffect(() => {
    if (isOpen && isAuthenticated) {
      router.push('/dashboard');
      onClose();
    }
  }, [isOpen, isAuthenticated, router, onClose]);

  // Prevent scroll when overlay is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  // Reset to signup view when closing
  useEffect(() => {
    if (!isOpen) {
      setShowLogin(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50",
        "bg-background/80 backdrop-blur-md",
        "flex items-center justify-center p-4",
        "animate-in fade-in duration-200"
      )}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-md animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="absolute -top-12 right-0 text-foreground hover:bg-accent"
        >
          <X className="w-6 h-6" />
          <span className="sr-only">Close</span>
        </Button>

        {/* Signup or Login Card */}
        <Card className="w-full">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold">
              {showLogin ? "Welcome back" : "Create an account"}
            </CardTitle>
            <CardDescription>
              {showLogin
                ? "Enter your credentials to access your dashboard"
                : "Enter your details to get started with DominAD"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {showLogin ? <LoginForm /> : <SignupForm />}
            <div className="text-center text-sm text-muted-foreground">
              {showLogin ? (
                <>
                  Don&apos;t have an account?{" "}
                  <button
                    onClick={() => setShowLogin(false)}
                    className="text-primary hover:underline font-medium"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    onClick={() => setShowLogin(true)}
                    className="text-primary hover:underline font-medium"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
