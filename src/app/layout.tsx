import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { Brand } from "@/components/shared";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "Vakil Setu — Case preparation for Indian advocates",
    template: "%s | Vakil Setu",
  },
  description:
    "Explore Vakil Setu’s private pilot for Indian litigation teams, bringing case documents, source-linked evidence and hearing briefs together.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <footer>
          <div className="wrap">
            <Brand />
            <nav aria-label="Footer">
              <Link href="/workflow">Workflow</Link>
              <Link href="/about">About</Link>
              <Link href="/security">Security</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/pilot">Private pilot</Link>
            </nav>
            <small>© Crenel Private Limited</small>
          </div>
        </footer>
      </body>
    </html>
  );
}
