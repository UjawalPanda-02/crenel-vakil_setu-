import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hash } from "@/server/db";
import Register from "./register";
export const metadata = {
  title: "Firm matters",
  robots: { index: false, follow: false },
};
export default async function Page() {
  const token = (await cookies()).get("__Host-vakil")?.value;
  if (!token) redirect("/sign-in");
  return <Register binding={hash("tab:" + token)} />;
}
