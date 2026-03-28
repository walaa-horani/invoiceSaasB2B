import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider, SignInButton, Show } from "@clerk/nextjs";
import { ConvexClientProvider } from "./ConvexClientProvider";
import { UserSync } from "./components/UserSync";
import { Sidebar } from "./components/Sidebar";
import { Navbar } from "./components/Navbar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BalanceFlow",
  description: "High-end Accounting Dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="h-full flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
        <ClerkProvider>
          <ConvexClientProvider>
            <UserSync />
            <div className="flex h-screen overflow-hidden">
              <Show when="signed-in">
                <Sidebar />
              </Show>
              <div className="flex-1 flex flex-col overflow-hidden">
                <Navbar />
                <main className="flex-1 overflow-y-auto p-8 relative">
                  <Show when="signed-out">
                    <div className="flex flex-col items-center justify-center h-full gap-4">
                      <h2 className="text-xl font-bold">Please sign in to access BalanceFlow</h2>
                      <div className="bg-white text-zinc-950 px-4 py-2 rounded-md font-medium hover:bg-zinc-200 transition-colors">
                        <SignInButton mode="modal" />
                      </div>
                    </div>
                  </Show>
                  <Show when="signed-in">
                    {children}
                  </Show>
                </main>
              </div>
            </div>
          </ConvexClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
