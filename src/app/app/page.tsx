import { Workspace } from "@/features/workspace/workspace";
import "./workspace.css";
import "./preparation.css";
export const metadata = {
  title: "Local workspace",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <Workspace />;
}
