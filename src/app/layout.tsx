import type { Metadata } from "next";
import { Frame } from "@/components/frame";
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
        <Frame>{children}</Frame>{" "}
      </body>
    </html>
  );
}
