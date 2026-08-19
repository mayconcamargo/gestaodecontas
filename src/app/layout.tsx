import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans } from "next/font/google";
import { RegistrarServiceWorker } from "@/components/layout/RegistrarServiceWorker";
import { ToastProvider } from "@/components/layout/ToastProvider";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--fonte-display" });
const corpo = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--fonte-corpo" });

export const metadata: Metadata = {
  title: "CamFinx",
  description: "Organize sua vida financeira com o método que fizer sentido pra você.",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "CamFinx" },
};

export const viewport: Viewport = {
  themeColor: "#10233A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${corpo.variable}`}>
      <body>
        <RegistrarServiceWorker />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
