"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import {
  getRefreshToken,
  getToken,
  clearToken,
  storeRefreshToken,
  storeToken,
  AUTH_CHANGE_EVENT,
} from "@/lib/auth";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

import Logo from "../../../public/logo/phause-logo.png";
import RegistrationModal from "@/components/registration/RegistrationModal";
import LoginModal from "@/components/auth/LoginModal";
import { logoutUser } from "@/services/auth.service";
import { NAV_LINKS, ROUTES } from "@/lib/routes";

type NavbarLink = { id?: string; parentId?: string | null; label: string; href: string };

function subscribeToAuthChanges(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(AUTH_CHANGE_EVENT, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(AUTH_CHANGE_EVENT, onChange);
  };
}

export default function Navbar({
  initialBrandName = "Phause",
  initialLogoUrl = "/logo/phause-logo.png",
  initialNavigation = NAV_LINKS,
}: {
  initialBrandName?: string;
  initialLogoUrl?: string;
  initialNavigation?: NavbarLink[];
} = {}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [expandedMobileGroup, setExpandedMobileGroup] = useState<string | null>(null);
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [navLinks, setNavLinks] = useState<NavbarLink[]>(initialNavigation);
  const [brandName, setBrandName] = useState(initialBrandName);
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl);
  const pathname = usePathname();
  const isLoggedIn = useSyncExternalStore(
    subscribeToAuthChanges,
    () => Boolean(getToken()),
    () => false,
  );

  const isActiveRoute = (href: string) => href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
  const topLevelLinks = navLinks.filter((link) => !link.parentId || !navLinks.some((candidate) => candidate.id === link.parentId));
  const childrenFor = (link: NavbarLink) => link.id ? navLinks.filter((candidate) => candidate.parentId === link.id) : [];
  // Two menu items can open the same page, so only the first match is highlighted.
  const activeLink = topLevelLinks.find((link) => isActiveRoute(link.href) || childrenFor(link).some((child) => isActiveRoute(child.href)));
  const linkKey = (link: NavbarLink, index: number) => link.id ?? `${link.label}-${link.href}-${index}`;

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = params.get("access_token");
    if (!accessToken) return;

    const refreshToken = params.get("refresh_token");
    storeToken(accessToken);
    if (refreshToken) storeRefreshToken(refreshToken);
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${window.location.search}`,
    );
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;

    let active = true;
    let checking = false;
    const checkSession = async () => {
      const token = getToken();
      if (!active || checking || !token) return;
      checking = true;
      try {
        const response = await fetch("/api/shared-auth/session", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const session = await response.json().catch(() => null);
        if (response.status === 401 || (response.ok && session?.valid !== true)) {
          clearToken();
        } else if (!response.ok) {
          console.error(`Session check failed with HTTP ${response.status}.`);
        }
      } catch (error) {
        console.error("Could not verify the website login session.", error);
      } finally {
        checking = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void checkSession();
    };

    void checkSession();
    const timer = window.setInterval(() => void checkSession(), 10_000);
    window.addEventListener("focus", checkSession);
    window.addEventListener("pageshow", checkSession);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", checkSession);
      window.removeEventListener("pageshow", checkSession);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isLoggedIn]);

  const handleWorkplace = () => {
    const token = getToken();
    if (!token) {
      setLoginOpen(true);
      return;
    }

    const dashboardUrl = new URL("https://phause-sumit.vercel.app/auth/sso");
    const handoff = new URLSearchParams({ access_token: token });
    const refreshToken = getRefreshToken();
    if (refreshToken) handoff.set("refresh_token", refreshToken);
    dashboardUrl.hash = handoff.toString();
    window.location.assign(dashboardUrl.toString());
  };

  useEffect(() => {
    const loadNavigation = async () => {
      try {
        const response = await fetch("/api/navigation", { cache: "no-store" });
        if (!response.ok) throw new Error("Navigation request failed.");
        const payload = await response.json();

        if (!Array.isArray(payload?.navigation?.items)) throw new Error("Navigation response is invalid.");
        setNavLinks(payload.navigation.items
          .filter((item: { status?: string; deletedAt?: string | null }) => item.status !== "DRAFT" && item.status !== "ARCHIVED" && !item.deletedAt)
          .map((item: { id?: string; parentId?: string | null; label: string; href: string }) => ({
            id: item.id,
            parentId: item.parentId,
            label: item.label,
            href: item.href,
          })));

        try {
          const settingsResponse = await fetch("/api/settings", { cache: "no-store" });
          const settingsPayload = await settingsResponse.json();
          if (settingsPayload?.settings?.siteName) setBrandName(settingsPayload.settings.siteName);
          if (settingsPayload?.settings?.logoUrl) setLogoUrl(settingsPayload.settings.logoUrl);
        } catch {
          // published settings fallback is handled by the API
        }

        if (payload?.navigation?.label) {
          setBrandName(payload.navigation.label.replace(" navigation", ""));
        }
      } catch {
        setNavLinks(initialNavigation);
      }
    };

    void loadNavigation();
  }, [initialNavigation]);

  return (
    <>
      <motion.nav
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={`fixed left-0 right-0 top-0 z-50 transition-all duration-500 ${
          scrolled ? "glass py-3 shadow-[0_8px_40px_rgba(0,216,201,0.08)]" : "py-6"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
          <motion.div whileHover={{ scale: 1.05 }}>
            <Link href={ROUTES.home} className="flex items-center gap-3" aria-label={brandName}>
              {logoUrl.startsWith("http") ? (
                <img src={logoUrl} alt={brandName || "Phause Logo"} width={600} height={200} className="h-20 w-auto" />
              ) : (
                <Image src={logoUrl || Logo} alt={brandName || "Phause Logo"} width={600} height={200} className="h-20 w-auto" priority />
              )}
            </Link>
          </motion.div>

          <div className="hidden min-w-0 items-center gap-5 xl:flex">
            {topLevelLinks.map((link, i) => {
              const children = childrenFor(link);
              const key = linkKey(link, i);
              const active = link === activeLink;
              const dropdownId = `navbar-dropdown-${i}`;
              return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * i }}
                className="relative"
                onMouseEnter={() => children.length > 0 && setActiveDropdown(key)}
                onMouseLeave={() => setActiveDropdown((current) => current === key ? null : current)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setActiveDropdown(null);
                }}
              >
                <div className="flex items-center gap-0.5">
                  <Link
                    href={link.href}
                    onClick={() => setActiveDropdown(null)}
                    className={`group relative whitespace-nowrap text-xs font-medium transition-colors 2xl:text-sm ${active ? "text-phause-cyan" : "text-slate-300 hover:text-phause-cyan"}`}
                  >
                    {link.label}
                    <span className={`absolute -bottom-1 left-0 h-[2px] bg-phause-cyan transition-all duration-300 ${active ? "w-full" : "w-0 group-hover:w-full"}`} />
                  </Link>
                  {children.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setActiveDropdown((current) => current === key ? null : key)}
                      aria-label={`Toggle ${link.label} dropdown`}
                      aria-haspopup="true"
                      aria-expanded={activeDropdown === key}
                      aria-controls={dropdownId}
                      className={`rounded-full p-1 transition-colors hover:bg-white/5 ${active ? "text-phause-cyan" : "text-slate-400 hover:text-phause-cyan"}`}
                    >
                      <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${activeDropdown === key ? "rotate-180" : ""}`} />
                    </button>
                  ) : null}
                </div>
                <AnimatePresence>
                  {children.length > 0 && activeDropdown === key ? (
                    <motion.div
                      id={dropdownId}
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute left-1/2 top-full z-50 w-72 -translate-x-1/2 pt-4"
                    >
                      <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/95 p-2 shadow-[0_24px_70px_rgba(0,0,0,0.5)] backdrop-blur-2xl">
                        <div className="px-3 pb-2 pt-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">{link.label}</div>
                        <div className="space-y-1">
                          {children.map((child, childIndex) => (
                            <Link
                              key={linkKey(child, childIndex)}
                              href={child.href}
                              onClick={() => setActiveDropdown(null)}
                              className={`group flex items-center justify-between rounded-xl px-3 py-3 text-sm transition-colors ${isActiveRoute(child.href) ? "bg-phause-cyan/10 text-phause-cyan" : "text-slate-300 hover:bg-white/[0.06] hover:text-white"}`}
                            >
                              {child.label}
                              <ArrowRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-70" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </motion.div>
              );
            })}

            {isLoggedIn ? (
              <>
                <button
                  type="button"
                  onClick={handleWorkplace}
                  className="rounded-full border border-phause-cyan/40 px-5 py-2.5 text-sm font-semibold text-phause-cyan transition-all duration-300 hover:bg-phause-cyan/10 hover:shadow-[0_0_20px_rgba(0,216,201,0.35)]"
                >
                  Go to Workplace
                </button>
                <button
                  type="button"
                  onClick={() => void logoutUser()}
                  className="rounded-full border border-phause-cyan/40 px-5 py-2.5 text-sm font-semibold text-phause-cyan transition-all duration-300 hover:bg-phause-cyan/10 hover:shadow-[0_0_20px_rgba(0,216,201,0.35)]"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setLoginOpen(true)}
                  className="rounded-full border border-phause-cyan/40 px-5 py-2.5 text-sm font-semibold text-phause-cyan transition-all duration-300 hover:bg-phause-cyan/10 hover:shadow-[0_0_20px_rgba(0,216,201,0.35)]"
                >
                  Login
                </button>
                <motion.button
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setRegistrationOpen(true)}
                  className="group relative flex items-center gap-1.5 overflow-hidden rounded-full px-6 py-2.5 text-sm font-bold text-phause-dark"
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-phause-cyan via-cyan-400 to-phause-teal bg-[length:200%_100%] transition-all duration-500 group-hover:bg-[position:100%_0]" />
                  <span className="relative flex items-center gap-1.5">
                    Register <ArrowRight className="h-4 w-4" />
                  </span>
                </motion.button>
              </>
            )}
          </div>

          <button
            onClick={() => setOpen(!open)}
            className="p-2 text-phause-cyan xl:hidden"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" />}
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="glass mx-4 mt-3 overflow-hidden rounded-2xl"
            >
              <div className="flex flex-col gap-5 p-6">
                {topLevelLinks.map((link, index) => {
                  const children = childrenFor(link);
                  const key = linkKey(link, index);
                  const active = link === activeLink;
                  return (
                    <div key={key} className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <Link
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className={`font-medium transition-colors ${active ? "text-phause-cyan" : "text-slate-200 hover:text-phause-cyan"}`}
                        >
                          {link.label}
                        </Link>
                        {children.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setExpandedMobileGroup((current) => current === key ? null : key)}
                            aria-label={`Toggle ${link.label} dropdown`}
                            aria-haspopup="true"
                            aria-expanded={expandedMobileGroup === key}
                            className="rounded-full p-2 text-slate-400 transition-colors hover:bg-white/5 hover:text-phause-cyan"
                          >
                            <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${expandedMobileGroup === key ? "rotate-180" : ""}`} />
                          </button>
                        ) : null}
                      </div>
                      <AnimatePresence initial={false}>
                        {children.length > 0 && expandedMobileGroup === key ? (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="ml-1 space-y-1 overflow-hidden border-l border-phause-cyan/20 pl-4"
                          >
                            {children.map((child, childIndex) => (
                              <Link
                                key={linkKey(child, childIndex)}
                                href={child.href}
                                onClick={() => setOpen(false)}
                                className={`block rounded-lg px-3 py-2 text-sm transition-colors ${isActiveRoute(child.href) ? "text-phause-cyan" : "text-slate-400 hover:text-white"}`}
                              >
                                {child.label}
                              </Link>
                            ))}
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  );
                })}
                {isLoggedIn ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        handleWorkplace();
                      }}
                      className="w-full rounded-full border border-phause-cyan/40 px-4 py-2.5 text-center font-semibold text-phause-cyan"
                    >
                      Go to Workplace
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        void logoutUser();
                      }}
                      className="w-full rounded-full border border-phause-cyan/40 px-4 py-2.5 text-center font-semibold text-phause-cyan"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <div className="flex gap-4 border-t border-phause-border pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        setLoginOpen(true);
                      }}
                      className="flex-1 rounded-full border border-phause-cyan/40 px-4 py-2.5 text-center font-semibold text-phause-cyan"
                    >
                      Login
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        setRegistrationOpen(true);
                      }}
                      className="flex-1 rounded-full bg-gradient-to-r from-phause-cyan to-phause-teal px-4 py-2.5 text-center font-bold text-phause-dark"
                    >
                      Register
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
      <RegistrationModal open={registrationOpen} onClose={() => setRegistrationOpen(false)} />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </>
  );
}
