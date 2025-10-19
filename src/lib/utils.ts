import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Get the base URL for the application
 * - In production, uses NEXT_PUBLIC_SITE_URL
 * - On Vercel, falls back to VERCEL_URL
 * - In local development, defaults to http://localhost:PORT
 */
export function getBaseUrl(): string {
  // In production, use NEXT_PUBLIC_SITE_URL
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL
  }

  // Fallback for Vercel deployments without explicit URL
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`
  }

  // Local development fallback
  return `http://localhost:${process.env.PORT || 3000}`
}

