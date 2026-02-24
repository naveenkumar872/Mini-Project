import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Bot, ClipboardList, Upload, ScrollText, LogOut, Menu, X, User, Plus, Share2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import collegeLogo from "@/assets/college-logo.png";

const navItems = [
  { label: "Chatbot", icon: Bot, path: "/dashboard/chat" },
  { label: "Query Logs", icon: ClipboardList, path: "/dashboard/logs" },
  { label: "Policies", icon: ScrollText, path: "/dashboard/policies" },
];

const adminItems = [
  { label: "Upload Documents", icon: Upload, path: "/dashboard/upload" },
];

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const allItems = user?.role === "Admin" ? [...navItems.slice(0, 1), ...adminItems, ...navItems.slice(1)] : navItems;

  const handleNav = (path: string) => {
    navigate(path);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar overlay on mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-foreground/20 backdrop-blur-sm z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed md:static z-50 h-full w-64 bg-sidebar text-sidebar-foreground flex flex-col transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
        <div className="p-4 flex items-center gap-3 border-b border-sidebar-border">
          <img src={collegeLogo} alt="Logo" className="h-9 w-9 object-contain rounded-lg bg-sidebar-accent p-1" />
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-xl tracking-wide text-sidebar-primary-foreground truncate uppercase">
              {user?.role === "Admin" ? "CAMPUSHIVE ADMIN" : user?.role === "Staff" ? "CAMPUSHIVE STAFF" : "CAMPUSHIVE"}
            </h1>
          </div>
          <Button variant="ghost" size="sm" className="md:hidden text-sidebar-foreground h-8 w-8 p-0" onClick={() => setSidebarOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-3 space-y-1.5">
          <button
            onClick={() => { handleNav("/dashboard/chat"); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-sidebar-primary text-sidebar-primary-foreground shadow-md hover:opacity-90 transition-opacity"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>New Chat</span>
          </button>
          <button
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span>Share</span>
          </button>
          <button
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
          >
            <Search className="h-4 w-4 shrink-0" />
            <span>Search</span>
          </button>
        </div>

        <div className="mx-3 border-t border-sidebar-border my-1" />

        <nav className="flex-1 p-3 space-y-1">
          {allItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${isActive ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium shadow-md" : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"}`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          <button
            onClick={() => { logout(); navigate("/"); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:bg-destructive/10 hover:text-destructive transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header */}
        <header className="h-14 border-b bg-card/80 backdrop-blur-sm flex items-center justify-between px-4 shrink-0">
          <Button variant="ghost" size="sm" className="md:hidden h-9 w-9 p-0" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
          <div className="hidden md:block" />
          <div className="flex items-center gap-3 flex-nowrap">
            <span className="font-semibold text-base text-foreground whitespace-nowrap">
              {user?.name || "User"}
            </span>
            <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center shrink-0">
              <User className="h-4 w-4 text-primary-foreground" />
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
