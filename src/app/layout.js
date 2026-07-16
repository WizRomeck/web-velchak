import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Creator Hub | Galería de Fanarts & Streamer",
  description: "Explora la galería de fanarts de nuestra comunidad de Discord y únete a nuestras transmisiones en vivo. El espacio creativo para gamers y artistas.",
  keywords: "streamer, discord bot, fanarts, comunidad de dibujo, arte gaming, twitch streamer, next.js",
  authors: [{ name: "Creator & Community" }],
  openGraph: {
    title: "Creator Hub | Galería de Fanarts de la Comunidad",
    description: "Explora la galería oficial alimentada directamente por nuestro servidor de Discord.",
    type: "website",
  }
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100 selection:bg-purple-500/30 selection:text-purple-200">
        <Navbar />
        <main className="flex-grow flex flex-col">{children}</main>
      </body>
    </html>
  );
}
