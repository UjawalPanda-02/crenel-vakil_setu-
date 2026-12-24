"use client";
import Link from "next/link";
import { useRef, useState, useEffect } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { Brand, PilotLink } from "./shared";
import { steps } from "./steps";

export function Header() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const product = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  function close() {
    setOpen(false);
    setExpanded(false);
  }
  useEffect(() => {
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    window.addEventListener("popstate", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      window.removeEventListener("popstate", close);
    };
  }, []);
  return (
    <header
      ref={root}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          if (expanded) {
            setExpanded(false);
            product.current?.focus();
          } else if (open) {
            close();
            toggle.current?.focus();
          }
        }
      }}
    >
      <div className="wrap bar">
        <Brand />
        <button
          type="button"
          className="hamburger"
          aria-label={open ? "Close menu" : "Open menu"}
          ref={toggle}
          aria-controls="navigation"
          aria-expanded={open}
          onClick={() => {
            setExpanded(false);
            setOpen(!open);
          }}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="navigation" aria-label="Main" data-open={open}>
          <div className="navlinks">
            <div
              className="products"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget))
                  setExpanded(false);
              }}
            >
              <button
                type="button"
                ref={product}
                aria-expanded={expanded}
                aria-controls="products"
                onClick={() => setExpanded(!expanded)}
              >
                Product <ChevronDown size={15} />
              </button>
              <div className="dropdown" hidden={!expanded} id="products">
                <Link href="/app">Local workspace</Link>
                {steps.map(({ title, id, icon: Icon }) => (
                  <Link key={id} href={"/workflow#" + id}>
                    <Icon size={18} />
                    {title}
                  </Link>
                ))}
              </div>
            </div>
            {["Workflow", "Security", "About"].map((label) => {
              const href = "/" + label.toLowerCase();
              return (
                <Link
                  key={label}
                  aria-current={path === href ? "page" : undefined}
                  href={href}
                >
                  {label}
                </Link>
              );
            })}
          </div>
          <div className="actions">
            <Link href="/sign-in">Sign in</Link>
            <PilotLink />
          </div>
        </nav>
      </div>
    </header>
  );
}
