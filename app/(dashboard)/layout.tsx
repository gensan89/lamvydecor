"use client";

import { useState, createContext, useContext } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Store, Users, Settings, LogOut, Menu, X, ChevronRight } from "lucide-react";
import { auth } from "@/src/lib/firebase";
import { signOut } from "firebase/auth";

/* ─── Mobile Header Actions Context ───────── */
interface MobileHeaderContextType {
  setHeaderActions: (actions: React.ReactNode) => void;
}
const MobileHeaderContext = createContext<MobileHeaderContextType>({
  setHeaderActions: () => {},
});
export const useMobileHeader = () => useContext(MobileHeaderContext);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [headerActions, setHeaderActions] = useState<React.ReactNode>(null);

  const navItems = [
    { name: "Nhà cung cấp", href: "/vendor", icon: Store },
    { name: "Khách hàng", href: "/customers", icon: Users },
    { name: "Cài đặt", href: "/settings", icon: Settings },
  ];

  const currentPageTitle = navItems.find((item) => pathname.startsWith(item.href))?.name ?? "Trang chủ";

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      window.location.href = "/login";
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <div className="min-h-screen flex bg-bg-secondary">
      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden animate-fade-in"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* ── Sidebar ──────────────────────────── */}
      <aside
        className={`fixed lg:sticky lg:top-0 inset-y-0 left-0 z-50 w-[260px] h-dvh bg-bg-sidebar flex flex-col transition-transform duration-200 ease-out ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Logo */}
        <div className="h-14 flex items-center px-5 border-b border-border-sidebar shrink-0">
          <Link
            href="/vendor"
            className="flex items-center gap-2.5 text-text-sidebar-active"
          >
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center text-white text-sm font-bold">
              L
            </div>
            <span className="font-semibold text-[15px] tracking-[-0.01em]">
              Lam Vy Decor
            </span>
          </Link>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="ml-auto lg:hidden p-1 text-text-sidebar hover:text-text-sidebar-active"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
          {navItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 h-9 px-2.5 rounded-lg text-[13.5px] font-medium transition-colors ${
                  isActive
                    ? "bg-bg-sidebar-active text-text-sidebar-active"
                    : "text-text-sidebar hover:bg-bg-sidebar-hover hover:text-text-sidebar-active"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-border-sidebar" style={{ paddingBottom: `max(12px, env(safe-area-inset-bottom))` }}>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2.5 w-full h-9 px-2.5 rounded-lg text-[13.5px] font-medium text-text-sidebar hover:bg-bg-sidebar-hover hover:text-red-400 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* ── Main ─────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="lg:hidden h-12 bg-bg-primary border-b border-border-primary flex items-center px-3 shrink-0 sticky top-0 z-30">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-1.5 -ml-1 text-text-secondary hover:text-text-primary rounded-lg shrink-0"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="text-[15px] font-semibold text-text-primary ml-2 truncate">
            {currentPageTitle}
          </h1>
          <div className="ml-auto flex items-center gap-0.5 shrink-0">
            {headerActions}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-8">
            <MobileHeaderContext.Provider value={{ setHeaderActions }}>
              {children}
            </MobileHeaderContext.Provider>
          </div>
        </main>
      </div>
    </div>
  );
}
