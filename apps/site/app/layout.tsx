import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Geist, Source_Sans_3 } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { SITE_URL } from "@lemmory/core/urls";
import { StoreProvider } from "@/lib/store";

// Geist for the main site's headings and text (the same face as Road to College). Source Sans 3 stays
// loaded for the demo, which uses the apps' theme.
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const sourceSans = Source_Sans_3({ variable: "--font-source-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Lemmory: remember every formula",
  description: "Spaced-repetition formula practice for competition math classes.",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "Lemmory: remember every formula",
    description: "Flashcards with spaced repetition, built for competition math.",
    url: SITE_URL,
    siteName: "Lemmory",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${sourceSans.variable} h-full`}>
      <body className="min-h-full font-sans">
        <StoreProvider>{children}</StoreProvider>
        {/* Visit counts for the main website only: no cookies, nothing that identifies a visitor. The student
            and teacher apps don't load it. See the privacy page. */}
        <Analytics />
      </body>
    </html>
  );
}
