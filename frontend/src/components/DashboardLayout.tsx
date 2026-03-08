import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  Bot, Upload, ScrollText, LogOut, ClipboardList,
  Menu, X, User, Plus, ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import collegeLogo from "@/assets/college-logo.png";

const navItems = [
  { label: "Chatbot", icon: Bot, path: "/dashboard/chat", desc: "Ask questions" },
  { label: "Policies", icon: ScrollText, path: "/dashboard/policies", desc: "College policies" },
];

const adminItems = [
  { label: "Upload Documents", icon: Upload, path: "/dashboard/upload", desc: "Add to knowledge base" },
  { label: "Query Logs", icon: ClipboardList, path: "/dashboard/logs", desc: "All user queries" },
];

const roleColors: Record<string, string> = {
  Admin: "bg-amber-500/20 text-amber-400 border-amber-500/20",
  Staff: "bg-emerald-500/20 text-emerald-400 border-emerald-500/20",
  Student: "bg-blue-500/20 text-blue-400 border-blue-500/20",
};

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const allItems =
    user?.role === "Admin"
      ? [...navItems.slice(0, 1), ...adminItems, ...navItems.slice(1)]
      : navItems;

  const handleNav = (path: string) => {
    navigate(path);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-foreground/30 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ─── Sidebar ─────────────────────────────────────────────────── */}
      <aside
        className={`
          fixed md:static z-50 h-full w-64 flex flex-col
          bg-[hsl(224,71%,8%)] text-[hsl(214,32%,80%)]
          border-r border-white/5
          transition-transform duration-300 ease-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
      >
        {/* Brand header */}
        <div className="h-[60px] flex items-center gap-3 px-5 border-b border-white/5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
            <img src={collegeLogo} alt="Logo" className="w-5 h-5 object-contain" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-white text-sm truncate tracking-tight">CampusHive</p>
            <p className="text-[10px] text-white/35 truncate">AI Campus Assistant</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden text-white/50 hover:text-white h-7 w-7 p-0"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* New Chat button */}
        <div className="px-3 pt-4 pb-2 shrink-0">
          <button
            onClick={() => handleNav("/dashboard/chat")}
            className="
              w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold
              bg-[hsl(221,83%,53%)] text-white shadow-[0_4px_14px_-4px_hsl(221,83%,53%,0.6)]
              hover:bg-[hsl(221,83%,58%)] hover:shadow-[0_6px_18px_-4px_hsl(221,83%,53%,0.7)]
              hover:-translate-y-px active:translate-y-0
              transition-all duration-150
            "
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>New Chat</span>
          </button>
        </div>



        {/* Divider */}
        <div className="mx-4 border-t border-white/5 shrink-0" />

        {/* Navigation */}
        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
          <p className="px-3 text-[10px] font-semibold text-white/25 uppercase tracking-widest mb-2">
            Navigation
          </p>
          {allItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                className={`
                  group w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm relative
                  transition-all duration-150
                  ${isActive
                    ? "bg-white/10 text-white font-medium shadow-inner"
                    : "text-white/50 hover:bg-white/5 hover:text-white/80"
                  }
                `}
              >
                {/* Active indicator */}
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-[hsl(221,83%,60%)] rounded-r-full" />
                )}
                <item.icon className={`h-4 w-4 shrink-0 ${isActive ? "text-[hsl(221,83%,70%)]" : "text-white/35 group-hover:text-white/60"}`} />
                <div className="flex-1 text-left">
                  <span>{item.label}</span>
                </div>
                <ChevronRight className={`h-3.5 w-3.5 shrink-0 transition-opacity ${isActive ? "opacity-60" : "opacity-0 group-hover:opacity-30"}`} />
              </button>
            );
          })}
        </nav>

        {/* User section */}
        <div className="shrink-0 border-t border-white/5 p-3">
          {/* Role badge */}
          <div className="px-3 pb-2.5 flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
              <User className="h-3.5 w-3.5 text-white/60" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white/80 truncate">{user?.name || "User"}</p>
              <p className="text-[10px] text-white/30 truncate">{user?.email}</p>
            </div>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${roleColors[user?.role || "Student"]}`}>
              {user?.role}
            </span>
          </div>
          <button
            onClick={() => { logout(); navigate("/"); }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-white/35 hover:bg-red-500/10 hover:text-red-400 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* ─── Main content ─────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header */}
        <header className="h-[60px] shrink-0 border-b bg-white/80 backdrop-blur-md flex items-center justify-between px-5">
          {/* Mobile hamburger */}
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden h-9 w-9 p-0 text-foreground/60 hover:text-foreground"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>

          {/* Page title (desktop) */}
          <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{allItems.find(i => i.path === location.pathname)?.label ?? "Dashboard"}</span>
          </div>

          {/* Right: user pill */}
          <div className="flex items-center gap-3">
            <span className={`hidden sm:inline-flex text-xs font-semibold px-2.5 py-1 rounded-full border ${roleColors[user?.role || "Student"]}`}>
              {user?.role}
            </span>
            <div className="flex items-center gap-2.5 bg-secondary/60 rounded-xl pl-3 pr-1 py-1 border border-border/50">
              <span className="text-sm font-semibold text-foreground whitespace-nowrap">{user?.name || "User"}</span>
              <div className="w-7 h-7 rounded-lg gradient-primary flex items-center justify-center shrink-0">
                <User className="h-3.5 w-3.5 text-primary-foreground" />
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
