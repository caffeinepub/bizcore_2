import { cn } from "@/lib/utils";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Archive,
  ChevronRight,
  CreditCard,
  Database,
  FilePlus,
  FileText,
  LayoutDashboard,
  Menu,
  Tag,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/" },
  { label: "Daily Entry", icon: FilePlus, path: "/daily-entry" },
  { label: "Payment Logs", icon: CreditCard, path: "/payment-logs" },
  { label: "Invoices", icon: FileText, path: "/invoices" },
  { label: "Clients", icon: Users, path: "/clients" },
  { label: "Slot Types", icon: Tag, path: "/slot-types" },
  { label: "Archive", icon: Archive, path: "/archive" },
  { label: "Backup", icon: Database, path: "/backup" },
];

interface LayoutProps {
  children: React.ReactNode;
  title: string;
}

export default function Layout({ children, title }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const currentPath = location.pathname;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile overlay */}
      {sidebarOpen && (
        // biome-ignore lint/a11y/useKeyWithClickEvents: overlay dismiss
        <div
          role="presentation"
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-30 flex h-full w-60 flex-col transition-transform duration-300 no-print",
          "bg-[#CFE6D8]",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#b8d5c3]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1F2326] flex items-center justify-center">
              <span className="text-white text-xs font-bold">B</span>
            </div>
            <span className="text-[#1F2326] font-bold text-lg tracking-tight">
              BizCore
            </span>
          </div>
          <button
            type="button"
            className="lg:hidden text-[#1F2326] hover:text-black"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === "/"
                ? currentPath === "/"
                : currentPath.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                data-ocid={`nav.${item.label.toLowerCase().replace(" ", "-")}.link`}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
                  isActive
                    ? "bg-[#1F2326] text-white shadow-xs"
                    : "text-[#2d4a3a] hover:bg-[#b8d5c3] hover:text-[#1F2326]",
                )}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {isActive && (
                  <ChevronRight size={14} className="ml-auto opacity-60" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-[#b8d5c3]">
          <p className="text-[10px] text-[#4a7a60] text-center leading-relaxed">
            &copy; {new Date().getFullYear()}. Built with &hearts; using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[#1F2326]"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col min-w-0 lg:pl-60">
        {/* Top bar */}
        <header className="no-print sticky top-0 z-10 flex items-center gap-4 bg-white/80 backdrop-blur border-b border-border px-4 py-3 shadow-xs">
          <button
            type="button"
            className="lg:hidden text-foreground hover:text-primary"
            onClick={() => setSidebarOpen(true)}
            data-ocid="nav.menu.button"
          >
            <Menu size={22} />
          </button>
          <h1 className="text-base font-semibold text-foreground">{title}</h1>
          <div className="ml-auto flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-[#3E8F73] flex items-center justify-center">
              <span className="text-white text-xs font-bold">A</span>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
