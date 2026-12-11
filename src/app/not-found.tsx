import type { Metadata } from "next";
import Link from "next/link";
import { linkClass, titleClass } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-6"
    >
      <h1 className={titleClass}>Page not found</h1>
      <p>The address may be wrong, or what it pointed to is gone.</p>
      <p>
        <Link href="/" className={linkClass}>
          Go to the home page
        </Link>
      </p>
    </main>
  );
}
