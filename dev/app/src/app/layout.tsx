import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Aramis SAE 5 app",
  description: "Avant d’arriver en magasin, et que les clients puissent se servir dans les rayons, la marchandise passe par toute une magie logistique. Le but de ce projet est que vous proposiez une solution afin d’assister au quotidien les travailleurs en entrepôt logistique pour assurer l’arrivée de la marchandise à l’heure, et en bon état en points de vente.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
