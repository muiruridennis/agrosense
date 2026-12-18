"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Bird } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
}

const publicNavItems: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/features" },
  { label: "Pricing", href: "/pricing" },
  { label: "Market", href: "/market" },
  { label: "Resources", href: "/resources" },
  { label: "About", href: "/about" },
];

const MOBILE_MENU_ID = "public-mobile-navigation";

function isNavItemActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const pathname = usePathname();

  // Track scroll position for the navbar surface.
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close the mobile menu after navigation.
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Allow keyboard users to dismiss the mobile menu.
  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 w-full",
        "transition-all duration-300 ease-out",
        isScrolled
          ? "border-b border-[#E9E7E1] bg-white/95 shadow-sm backdrop-blur-xl"
          : "border-b border-[#E9E7E1]/70 bg-[#FAFAF8]/90 backdrop-blur-lg",
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between lg:h-[76px]">
          {/* Brand */}
          <Link
            href="/"
            aria-label="AgroSense home"
            className="group flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A32] focus-visible:ring-offset-4"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#17243A] shadow-sm transition-transform duration-200 group-hover:-translate-y-0.5">
              <Bird className="h-[19px] w-[19px] text-[#E8AD4A]" />
            </div>

            <span className="text-[21px] font-bold tracking-[-0.8px] text-[#17243A]">
              Agro<span className="text-[#C68A2B]">Sense</span>
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {publicNavItems.map((item) => {
              const isActive = isNavItemActive(pathname, item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative rounded-lg px-3.5 py-2 text-[13px] font-semibold",
                    "transition-colors duration-200",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A32]",
                    isActive
                      ? "text-[#17243A]"
                      : "text-[#687386] hover:bg-[#F1F0EC] hover:text-[#17243A]",
                  )}
                >
                  {item.label}

                  {isActive && (
                    <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#D99A32]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop actions and mobile menu toggle */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-3 lg:flex">
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-[13px] font-semibold text-[#536074] transition-colors hover:text-[#17243A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A32]"
              >
                Sign in
              </Link>

              <Link
                href="/register"
                className={cn(
                  "inline-flex items-center justify-center rounded-lg",
                  "bg-[#17243A] px-5 py-2.5 text-[13px] font-semibold text-white",
                  "shadow-sm transition-all duration-200",
                  "hover:-translate-y-0.5 hover:bg-[#243752] hover:shadow-md",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A32] focus-visible:ring-offset-2",
                )}
              >
                Get Started
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              aria-label={
                isMobileMenuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              aria-expanded={isMobileMenuOpen}
              aria-controls={MOBILE_MENU_ID}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-lg lg:hidden",
                "text-[#344258] transition-colors",
                "hover:bg-[#F0EFEA] hover:text-[#17243A]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A32]",
              )}
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile navigation */}
      <div
        id={MOBILE_MENU_ID}
        hidden={!isMobileMenuOpen}
        className={cn(
          "border-t border-[#E9E7E1] bg-white shadow-lg lg:hidden",
          isMobileMenuOpen && "animate-fade-in",
        )}
      >
        <nav
          aria-label="Mobile navigation"
          className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6"
        >
          {publicNavItems.map((item) => {
            const isActive = isNavItemActive(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "rounded-lg px-4 py-3 text-sm font-semibold transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A32]",
                  isActive
                    ? "bg-[#F5F1E8] text-[#17243A]"
                    : "text-[#687386] hover:bg-[#F7F6F2] hover:text-[#17243A]",
                )}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="my-2 border-t border-[#EAE8E2]" />

          <Link
            href="/login"
            className="rounded-lg px-4 py-3 text-center text-sm font-semibold text-[#536074] transition-colors hover:bg-[#F7F6F2] hover:text-[#17243A]"
          >
            Sign in
          </Link>

          <Link
            href="/register"
            className="rounded-lg bg-[#17243A] px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#243752]"
          >
            Get Started
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
