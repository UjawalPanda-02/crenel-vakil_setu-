import Link from "next/link";
import { Intro } from "@/components/shared";
export default function Missing() {
  return (
    <div className="wrap inside">
      <Intro label="404" title="Page unavailable">
        This address may have changed. You can start again from the homepage.
      </Intro>
      <Link className="button primary" href="/">
        Return home
      </Link>
    </div>
  );
}
