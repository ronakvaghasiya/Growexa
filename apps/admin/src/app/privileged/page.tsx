import { redirect } from "next/navigation";

/** Legacy SCRUM-8 path — privileged shell now lives under /admin. */
export default function PrivilegedRedirectPage() {
  redirect("/admin");
}
