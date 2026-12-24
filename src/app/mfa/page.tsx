import { Access } from "@/components/access";
export const metadata = {
  title: "Two-step verification",
  robots: { index: false },
};
export default function Page() {
  return <Access screen="mfa" />;
}
