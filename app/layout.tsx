import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Biliardo FPS",
  description: "Biliardo FPS con pistola - WebGPU + R3F + Rapier",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it">
      <body style={{ margin: 0, padding: 0, overflow: "hidden" }}>
        {children}
      </body>
    </html>
  );
}
