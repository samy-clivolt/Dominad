import type { Metadata } from "next";

import { Poppins, Libre_Baskerville, IBM_Plex_Mono } from "next/font/google";
import { ErrorBoundaryProvider } from "@/components/ErrorBoundaryProvider";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
  weight: ["300", "400", "500", "600", "700"],
});

const libreBaskerville = Libre_Baskerville({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif",
  weight: ["400", "700"],
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "DominAD | Spy on any competitor's ads",
  description: "Get instant access to winning ad strategies. DominAD is an AI-powered competitive intelligence platform that helps you track competitors and analyze advertising strategies.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${poppins.variable} ${libreBaskerville.variable} ${ibmPlexMono.variable}`} suppressHydrationWarning>
      <body className="subpixel-antialiased" suppressHydrationWarning>
        <ErrorBoundaryProvider>
          <ThemeProvider>
            {children}
          </ThemeProvider>
        </ErrorBoundaryProvider>
      </body>
    </html>
  );
}