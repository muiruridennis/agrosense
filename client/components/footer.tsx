
"use client";

import Link from "next/link";
import { Bird, ArrowUpRight } from "lucide-react";

const footerGroups = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/features" },
      { label: "Market", href: "/market" },
    ],
  },
  {
    title: "Explore",
    links: [
      { label: "Resources", href: "/resources" },
      { label: "About AgroSense", href: "/about" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Get Started", href: "/register" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
      { label: "Cookie Policy", href: "/cookies" },
    ],
  },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#17243A] text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Main footer */}
        <div className="grid grid-cols-1 gap-12 py-14 md:grid-cols-2 lg:grid-cols-12 lg:gap-10 lg:py-16">

          {/* Brand */}
          <div className="lg:col-span-4">
            <Link
              href="/"
              aria-label="AgroSense home"
              className="group inline-flex items-center gap-2.5"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 transition-colors group-hover:bg-white/15">
                <Bird className="h-5 w-5 text-[#E8AD4A]" />
              </div>

              <span className="text-[21px] font-bold tracking-[-0.8px]">
                Agro<span className="text-[#E8AD4A]">Sense</span>
              </span>
            </Link>

            <h3 className="mt-6 max-w-sm text-2xl font-semibold leading-snug tracking-tight text-white">
              Better visibility.
              <span className="block text-[#E8AD4A]">
                Better poultry operations.
              </span>
            </h3>

            <p className="mt-4 max-w-sm text-sm leading-7 text-white/65">
              Manage your flocks, production, inventory and business
              operations from one connected platform.
            </p>

            <Link
              href="/register"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#E8AD4A] transition-colors hover:text-white"
            >
              Get started with AgroSense
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Navigation groups */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-4 lg:col-span-8 lg:pl-10">
            {footerGroups.map((group) => (
              <div key={group.title}>
                <h4 className="mb-5 text-xs font-bold uppercase tracking-[0.14em] text-white/90">
                  {group.title}
                </h4>

                <ul className="space-y-3.5">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="inline-block text-sm text-white/60 transition-all duration-200 hover:translate-x-1 hover:text-[#E8AD4A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8AD4A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17243A]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col gap-4 border-t border-white/10 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-white/45">
            © {currentYear} AgroSense. All rights reserved.
          </p>

          <p className="text-xs text-white/45">
            Built for better poultry business management.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
