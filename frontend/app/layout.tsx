import type { Metadata } from "next";
import type { ReactNode } from "react";

import "@/app/globals.css";
import { AuthModal } from "@/components/auth-modal";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { UserProvider } from "@/lib/user-context";
import { WishlistProvider } from "@/lib/wishlist-context";

export const metadata: Metadata = {
  title: "Airbnb | Holiday rentals, cabins, beach houses & more",
  description: "Explore unique homes, cabins, villas, and apartments across the world.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-screen flex-col bg-white font-sans text-ink antialiased">
        <UserProvider>
          <WishlistProvider>
            <Navbar />
            <main className="mx-auto w-full max-w-[1800px] flex-1 px-4 py-4 sm:px-6 lg:px-10">
              {children}
            </main>
            <Footer />
            <AuthModal />
          </WishlistProvider>
        </UserProvider>
      </body>
    </html>
  );
}
