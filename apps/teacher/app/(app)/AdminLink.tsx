import Link from "next/link";
import { isAdmin } from "@lemmory/db/admin";
import { requireTeacher } from "@/lib/session";

/** A way to the admin page from pages with no sidebar. Nothing for everyone else. */
export async function AdminLink() {
  if (!isAdmin(await requireTeacher())) return null;
  return (
    <Link href="/admin" className="font-semibold text-ink/60 hover:text-ink">
      Admin
    </Link>
  );
}
