import type { Metadata } from "next";
import type { ReactNode } from "react";

import "@/app/globals.css";
import { AssessmentDisclaimerModal } from "@/components/assessment-disclaimer-modal";
import { AuthModal } from "@/components/auth-modal";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { ThemeProvider } from "@/lib/theme-context";
import { ToastProvider } from "@/lib/toast-context";
import { UserProvider } from "@/lib/user-context";
import { WishlistProvider } from "@/lib/wishlist-context";

export const metadata: Metadata = {
  title: "Airbnb | Holiday rentals, cabins, beach houses & more",
  description: "Explore unique homes, cabins, villas, and apartments across the world.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("airbnb_theme");var d=t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d){document.documentElement.classList.add("dark");}}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-screen flex-col bg-surface font-sans text-ink antialiased">
        <ThemeProvider>
          <ToastProvider>
            <UserProvider>
              <WishlistProvider>
                <Navbar />
                <main className="mx-auto w-full max-w-[1800px] flex-1 px-4 py-4 sm:px-6 lg:px-10">
                  {children}
                </main>
                <Footer />
                <AuthModal />
                <AssessmentDisclaimerModal />
              </WishlistProvider>
            </UserProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
