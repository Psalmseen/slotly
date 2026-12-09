import Link from "next/link";

export default function BookLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <nav className="flex justify-between text-sm">
        <Link href="/book" className="underline">
          All services
        </Link>
        {/* A plain link: /dashboard is a route handler that redirects by role. */}
        <a href="/dashboard" className="underline">
          My dashboard
        </a>
      </nav>
      {children}
    </main>
  );
}
