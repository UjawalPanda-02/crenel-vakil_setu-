import { Access } from "@/components/access";
export const metadata = { title: "Sign in", robots: { index: false } };
export default function Page() {
  return <Access screen="login" />;
}
