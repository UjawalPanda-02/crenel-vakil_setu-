import { Access } from "@/components/access";
export const metadata = {
  title: "Accept invitation",
  robots: { index: false },
};
export default function Page() {
  return <Access screen="invite" />;
}
