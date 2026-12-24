
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bouge tes fesses !",
  description: "Les aventures quotidiennes de Louise et Clément",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
