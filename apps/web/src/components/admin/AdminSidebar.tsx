"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  Users,
  Mail,
  MessageSquare,
  Music,
  Image as ImageIcon,
  ShoppingBag,
  ShieldAlert,
  UserCheck,
  Sliders,
  Sparkles,
  ArrowUpRight,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { getAdminDisplayName } from "@afreqa/core/events";
import type { AuthUser } from "@afreqa/core";

interface AdminSidebarProps {
  user: AuthUser;
  initialUnreadCount?: number;
  shopEnabled?: boolean;
}

const NAV_ITEMS = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Events & Phases", href: "/admin/events", icon: Calendar },
  { label: "This Week Listings", href: "/admin/community", icon: Sparkles },
  { label: "Artists & Lineup", href: "/admin/artists", icon: Users },
  { label: "Inquiries & Inbox", href: "/admin/inquiries", icon: MessageSquare, badge: true },
  { label: "Spotify Playlists", href: "/admin/playlists", icon: Music, minRole: ["SUPER_ADMIN", "ADMIN"] },
  { label: "Track of the Week", href: "/admin/track-of-the-week", icon: Music },
  { label: "FAQ", href: "/admin/faq", icon: MessageSquare },
  { label: "Subscribers & CRM", href: "/admin/subscribers", icon: Mail, minRole: ["SUPER_ADMIN", "ADMIN", "SUPPORT"] },
  { label: "Email Campaigns", href: "/admin/campaigns", icon: Mail, minRole: ["SUPER_ADMIN", "ADMIN"] },
  { label: "Media & Gallery", href: "/admin/gallery", icon: ImageIcon },
  { label: "Merch & Orders", href: "/admin/shop", icon: ShoppingBag, minRole: ["SUPER_ADMIN", "ADMIN", "SUPPORT"], requiresShop: true },
  { label: "Admins & Staff", href: "/admin/users", icon: UserCheck, minRole: ["SUPER_ADMIN"] },
  { label: "Site Settings", href: "/admin/settings", icon: Sliders, minRole: ["SUPER_ADMIN", "ADMIN"] },
  { label: "Audit Log Trail", href: "/admin/audit", icon: ShieldAlert, minRole: ["SUPER_ADMIN", "ADMIN"] },
];

export function AdminSidebar({ user, initialUnreadCount = 0, shopEnabled = false }: AdminSidebarProps) {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState<number>(initialUnreadCount);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    let isMounted = true;
    const fetchUnread = async () => {
      try {
        const res = await fetch("/api/admin/inquiries/unread-count");
        if (res.ok) {
          const data = await res.json();
          if (isMounted && typeof data.unreadCount === "number") {
            setUnreadCount(data.unreadCount);
          }
        }
      } catch {
        // silent fallback
      }
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 15000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    window.location.href = "/admin/login";
  };

  const navContent = (
    <>
      <div>
        {/* Brand header */}
        <div className="afq-adm-side-top p-5 sm:p-6 border-b border-afreqa-chrome-high/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-pink-500/40 shadow-glow-pink shrink-0">
              <Image src="/brand/logo.jpg" alt="Afreqa" fill className="object-cover" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-extrabold text-sm text-afreqa-chrome-high tracking-wider uppercase truncate">
                AFREQA OPS
              </h2>
              <span className="text-[10px] font-mono uppercase tracking-widest text-pink-400">
                {user.role}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 rounded-lg text-afreqa-silver hover:text-white hover:bg-white/10 transition"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            if (item.requiresShop && !shopEnabled) {
              return null;
            }
            if (item.minRole && !item.minRole.includes(user.role)) {
              return null;
            }

            const isActive =
              item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                  isActive
                    ? "bg-pink-500/15 text-pink-400 border border-pink-500/30 font-bold shadow-glow-pink"
                    : "text-afreqa-silver hover:bg-white/5 hover:text-afreqa-chrome-high"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>

                {item.badge && unreadCount > 0 && (
                  <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-pink-500 text-white shadow-glow-pink animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer user profile & actions */}
      <div className="p-4 border-t border-afreqa-chrome-high/10 space-y-2">
        <Link
          href="/admin/profile"
          onClick={() => setMobileOpen(false)}
          className="block px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 text-xs transition"
        >
          <div className="font-bold text-afreqa-chrome-high truncate">
            {getAdminDisplayName(user.name, user.email)}
          </div>
          <div className="text-[11px] text-afreqa-silver-mid font-mono truncate">{user.email}</div>
        </Link>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Link
            href="/"
            target="_blank"
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-afreqa-silver hover:text-afreqa-chrome-high text-xs font-medium transition"
          >
            <span>Live Site</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs transition"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile / Tablet Top Header Bar */}
      <header className="afq-adm-bar lg:hidden sticky top-0 z-40 w-full bg-afreqa-shadow/95 backdrop-blur-md border-b border-afreqa-chrome-high/10 px-4 py-3 flex items-center justify-between gap-3">
        <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-8 h-8 rounded-full overflow-hidden border border-pink-500/40 shrink-0">
            <Image src="/brand/logo.jpg" alt="Afreqa" fill className="object-cover" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-extrabold text-sm text-afreqa-chrome-high tracking-wider uppercase truncate">
              AFREQA OPS
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-pink-400 truncate">
              {user.role}
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-2 shrink-0">
          {unreadCount > 0 && (
            <Link
              href="/admin/inquiries"
              className="px-2.5 py-1 rounded-full text-[10px] font-mono font-black bg-pink-500 text-white"
            >
              {unreadCount} new
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-afreqa-chrome-high transition"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-afreqa-shadow border-r border-afreqa-chrome-high/10 flex flex-col justify-between overflow-y-auto shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex w-64 bg-afreqa-shadow border-r border-afreqa-chrome-high/10 flex-col justify-between shrink-0 h-screen sticky top-0 overflow-y-auto">
        {navContent}
      </aside>
    </>
  );
}
