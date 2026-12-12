import type { Metadata } from "next";
import type { ReactNode } from "react";

import "@/app/globals.css";
import { Navbar } from "@/components/navbar";
import { UserProvider } from "@/lib/user-context";

export const metadata: Metadata = {
  title: "Stayly — Book Unique Stays",
  description: "Browse, search, and book curated homes around the world.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <UserProvider>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </UserProvider>
      </body>
    </html>
  );
}
