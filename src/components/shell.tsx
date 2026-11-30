"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  ListOrdered,
  Stethoscope,
  Bug,
  Radar,
  FileCheck2,
  Settings as SettingsIcon,
  ShieldAlert,
  Code2,
  Zap,
  PanelLeftClose,
  PanelLeftOpen,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { coastyModePublic } from "@/lib/coasty";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/queue", label: "Auth Queue", icon: ListOrdered },
  { href: "/patient/john-doe", label: "Patient", icon: Stethoscope },
  { href: "/portal", label: "Chaos Portal", icon: Bug },
  { href: "/mission", label: "Mission", icon: Radar },
  { href: "/report/latest", label: "Audit", icon: FileCheck2 },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("sidebar-collapsed") === "true";
  });
  const [fullscreen, setFullscreen] = useState(false);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);

  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem("sidebar-collapsed", String(!c));
      // Exiting fullscreen when un-collapsing for clarity.
      if (c) setFullscreen(false);
      return !c;
    });
  };

  const toggleFullscreen = () => {
    setFullscreen((f) => {
      // When entering fullscreen, also collapse the sidebar to give max room.
      if (!f) setCollapsed(true);
      return !f;
    });
  };

  const sidebarVisible = !fullscreen;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Left nav rail — animated width for collapse, hide entirely for fullscreen */}
      <AnimatePresence initial={false}>
        {sidebarVisible && (
          <motion.aside
            key="sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{
              width: collapsed ? 56 : 200,
              opacity: 1,
            }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeInOut" }}
            className="sticky top-0 z-30 flex h-screen shrink-0 flex-col overflow-hidden border-r border-hairline bg-[color-mix(in_oklch,var(--card),var(--background)_30%)] backdrop-blur-xl"
          >
            {/* Brand header */}
            <div
              className={cn(
                "flex h-14 items-center gap-2.5",
                collapsed ? "justify-center px-0" : "px-3.5",
              )}
            >
              <Link
                href="/"
                className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand text-white shadow-sm transition-transform hover:scale-105"
                title="Back to landing"
              >
                <Zap className="size-3.5" strokeWidth={2.5} />
              </Link>
              <AnimatePresence>
                {!collapsed && (
                  <motion.div
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -6 }}
                    transition={{ duration: 0.12 }}
                    className="min-w-0 leading-tight"
                  >
                    <div className="truncate text-[13px] font-semibold tracking-tight">
                      PortalSentry
                    </div>
                    <div className="truncate text-[10px] text-muted-foreground">
                      Prior Auth Ops
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Divider */}
            <div className="mx-3 mb-1 h-px bg-border/60" />

            {/* Nav items */}
            <nav
              className={cn(
                "flex flex-1 flex-col gap-1 py-1.5",
                collapsed ? "items-center px-1.5" : "px-2",
              )}
            >
              {nav.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href.split("?")[0]) &&
                      item.href !== "/";
                const Icon = item.icon;
                const hovered = hoveredHref === item.href;
                return (
                  <div
                    key={item.href}
                    className="relative"
                    onMouseEnter={() => setHoveredHref(item.href)}
                    onMouseLeave={() => setHoveredHref(null)}
                  >
                    <Link
                      href={item.href}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-lg text-[13px] font-medium transition-all duration-150",
                        collapsed
                          ? "h-9 w-9 justify-center"
                          : "h-8 px-2.5",
                        active
                          ? "bg-brand/12 text-foreground shadow-[inset_0_0_0_1px_rgba(94,106,210,0.18)]"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground",
                      )}
                    >
                      {active && !collapsed && (
                        <motion.span
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                          className="ml-auto size-1.5 shrink-0 rounded-full bg-brand"
                          aria-hidden
                        />
                      )}
                      <Icon
                        className={cn(
                          "shrink-0 transition-colors",
                          collapsed ? "size-[18px]" : "size-4",
                          active
                            ? "text-brand"
                            : "text-muted-foreground group-hover:text-foreground",
                        )}
                        strokeWidth={active ? 2.25 : 1.75}
                      />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>

                    {/* Floating tooltip when collapsed + hovering */}
                    <AnimatePresence>
                      {collapsed && hovered && (
                        <motion.div
                          initial={{ opacity: 0, x: -4 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -4 }}
                          transition={{ duration: 0.1 }}
                          className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-md border border-hairline bg-popover px-2.5 py-1 text-[12px] font-medium text-popover-foreground shadow-md"
                        >
                          {item.label}
                          <span className="absolute -left-1 top-1/2 size-2 -translate-y-1/2 rotate-45 border-b border-l border-hairline bg-popover" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </nav>

            {/* Footer */}
            <div
              className={cn(
                "border-t border-hairline pt-2.5 pb-3",
                collapsed ? "px-1.5" : "px-2",
              )}
            >
              <div
                className={cn(
                  "flex items-center gap-2 rounded-md bg-accent/60",
                  collapsed ? "justify-center p-2" : "px-2.5 py-2",
                )}
              >
                <ShieldAlert
                  className="size-3.5 shrink-0 text-warning"
                  strokeWidth={1.75}
                />
                {!collapsed && (
                  <span className="truncate text-[10px] text-muted-foreground">
                    Synthetic data
                  </span>
                )}
              </div>
              <Link
                href="https://github.com/coasty-ai/open-cowork"
                target="_blank"
                rel="noreferrer"
                title={collapsed ? "Challenge repo" : undefined}
                className={cn(
                  "mt-2 flex items-center gap-2 rounded-md text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                  collapsed ? "justify-center p-2" : "px-2.5 py-1",
                )}
              >
                <Code2 className="size-3.5 shrink-0" strokeWidth={1.75} />
                {!collapsed && <span className="truncate">Challenge repo</span>}
              </Link>
            </div>

            {/* Collapse toggle inside sidebar bottom */}
            <button
              onClick={toggle}
              className="mx-auto mb-2 mt-1 flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-3.5" strokeWidth={1.75} />
              ) : (
                <PanelLeftClose className="size-3.5" strokeWidth={1.75} />
              )}
            </button>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          fullscreen={fullscreen}
          onToggleFullscreen={toggleFullscreen}
        />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}

function TopBar({
  fullscreen,
  onToggleFullscreen,
}: {
  fullscreen: boolean;
  onToggleFullscreen: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-hairline bg-background/80 px-6 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <span className="text-[13px] text-muted-foreground">
          Memorial Hospital — Prior Authorization Operations
        </span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span
            className={cn(
              "size-1.5 rounded-full",
              coastyModePublic === "live"
                ? "bg-success live-pulse"
                : coastyModePublic === "test" || coastyModePublic === "vps"
                  ? "bg-brand"
                  : "bg-warning",
            )}
          />
          {coastyModePublic === "vps"
            ? "Runner self-hosted"
            : coastyModePublic === "live"
              ? "Coasty connected"
              : coastyModePublic === "test"
                ? "Coasty sandbox"
                : "Coasty sim mode"}
        </div>
        <button
          onClick={onToggleFullscreen}
          className="flex h-7 items-center gap-1.5 rounded-md border border-hairline bg-card px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          title={fullscreen ? "Show sidebar" : "Hide sidebar for full screen"}
          aria-label={fullscreen ? "Show sidebar" : "Hide sidebar for full screen"}
        >
          {fullscreen ? (
            <>
              <Minimize2 className="size-3" strokeWidth={1.75} />
              Show sidebar
            </>
          ) : (
            <>
              <Maximize2 className="size-3" strokeWidth={1.75} />
              Full screen
            </>
          )}
        </button>
        <div className="flex items-center gap-1.5 rounded-lg border border-hairline bg-accent/60 px-2.5 py-1 text-[11px]">
          <Zap className="size-3 text-brand" strokeWidth={2} />
          <span className="text-muted-foreground">Credits</span>
          <span className="font-mono tnum text-foreground">$100.00</span>
        </div>
      </div>
    </header>
  );
}
