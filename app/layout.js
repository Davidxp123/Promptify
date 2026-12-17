import { Fraunces, IBM_Plex_Mono, Inter } from "next/font/google";
import "./globals.css";

// The editorial look depends on this trio doing separate jobs: Fraunces
// carries the headlines, Inter keeps the tool readable, and Plex Mono
// labels the machinery — routing, quotas, model IDs, and playbooks.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  style: ["normal", "italic"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

export const metadata = {
  title: "Promptify — Dump the rough thought. Get a prompt worth pasting.",
  description:
    "Promptify turns rough notes into precise, ready-to-paste prompts. Four personas, sixteen internal playbooks, and routing across free models with fallbacks.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${fraunces.variable} ${inter.variable} ${plexMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
