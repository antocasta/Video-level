import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Video Level — Analisi consapevolezza Schwartz",
  description:
    "Analizza video, link o script e scopri il livello di consapevolezza del pubblico secondo Eugene Schwartz.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
