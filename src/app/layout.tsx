import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Prompt } from "next/font/google";
import AppShell from "../components/layout/AppShell";
import BottomBar from "../components/ui/bottombar";
import './globals.css'


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const prompt = Prompt({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-prompt",
});

export const metadata: Metadata = {
  title: "About Dog Staff",
  description: "About Dog Staff - ระบบจัดการพนักงานดูแลสุนัข",
  icons: {
    icon: "/images/animal-svgrepo-com.svg",
    apple: "/images/animal-svgrepo-com.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className="h-full">
      <body className={`${prompt.variable} ${geistMono.variable} font-prompt antialiased min-h-screen overflow-x-hidden`}>
        <AppShell>
          {children}
        </AppShell>
        {/* <BottomBar /> */}
      </body>
    </html>
  );
}

