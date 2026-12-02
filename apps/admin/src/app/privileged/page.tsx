import { redirect } from "next/navigation";

/** Legacy path — privileged shell now lives under /admin. */
export default function PrivilegedRedirectPage() {
  redirect("/admin");
}
