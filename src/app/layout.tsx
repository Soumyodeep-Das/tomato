import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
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
  title: {
    default: "TOMATO — Milestone-Driven Freelance Marketplace",
    template: "%s | TOMATO",
  },
  description:
    "Connect clients and independent specialists through structured milestones, versioned deliverables, and transparent review workflows.",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.ico" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-warm-white text-near-black">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#000103",
              color: "#FFFFFA",
              border: "1px solid rgba(255, 255, 250, 0.14)",
            },
          }}
        />
      </body>
    </html>
  );
}
