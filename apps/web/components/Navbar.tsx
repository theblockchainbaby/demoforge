"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 bg-forge-600 rounded-md flex items-center justify-center text-sm font-bold">
            D
          </div>
          <span className="font-semibold text-lg">DemoForge</span>
        </Link>

        <div className="flex items-center gap-6 text-sm">
          <NavLink href="/" current={pathname}>
            Dashboard
          </NavLink>
          <NavLink href="/projects" current={pathname}>
            Projects
          </NavLink>
        </div>
      </div>
    </nav>
  );
}

function NavLink({
  href,
  current,
  children,
}: {
  href: string;
  current: string;
  children: React.ReactNode;
}) {
  const active = current === href;
  return (
    <Link
      href={href}
      className={`${
        active ? "text-white" : "text-gray-400 hover:text-gray-200"
      } transition-colors`}
    >
      {children}
    </Link>
  );
}
