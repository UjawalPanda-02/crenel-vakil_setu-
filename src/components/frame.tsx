"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/header";
import { Brand } from "@/components/shared";
export function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/app" || path === "/firm")
    return (
      <main id="main" tabIndex={-1}>
        {children}
      </main>
    );
  return (
    <>
      {" "}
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
    </>
  );
}
