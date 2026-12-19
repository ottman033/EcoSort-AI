import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle, Award, BarChart3, Bell, BookOpen, Bot, Camera,
  ChevronDown, History, Leaf, LogOut, MapPin, Menu, Shield,
  ShoppingBag, Truck, User, X, LayoutDashboard,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { feedbackApi } from "../../services/api";
import { DemoBadge } from "../common/UI";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/scanner", label: "AI Scanner", icon: Camera },
      { to: "/assistant", label: "AI Assistant", icon: Bot },
      { to: "/history", label: "Scan History", icon: History },
    ],
  },
  {
    label: "Civic Action",
    items: [
      { to: "/pickups", label: "Pickup Requests", icon: Truck },
      { to: "/reports", label: "Problem Reports", icon: AlertTriangle },
      { to: "/marketplace", label: "Marketplace", icon: ShoppingBag },
    ],
  },
  {
    label: "Knowledge & Progress",
    items: [
      { to: "/guide", label: "Recycling Guide", icon: BookOpen },
      { to: "/centers", label: "Center Locator", icon: MapPin },
      { to: "/challenges", label: "Eco Challenges", icon: Award },
      { to: "/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
];

const ADMIN_GROUP = {
  label: "Operations",
  items: [
    { to: "/municipal", label: "Municipal Ops", icon: Shield },
    { to: "/admin", label: "Administration", icon: Shield },
  ],
};

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const navigate = useNavigate();

  const loadNotifications = () => {
    feedbackApi.notifications().then(({ data }) => setNotifications(data.results || [])).catch(() => {});
  };

  useEffect(loadNotifications, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const groups = isAdmin ? [...NAV_GROUPS, ADMIN_GROUP] : NAV_GROUPS;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-[#E2E6DC] px-5">
          <Link to="/" className="flex items-center gap-2.5 font-display text-base font-bold text-[#174D38]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#174D38] text-[#C7E88B]">
              <Leaf className="h-4 w-4" />
            </span>
            <span>EcoSort AI</span>
          </Link>
          <button className="rounded-lg p-1 text-[#78857C] lg:hidden" onClick={() => setMobileOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-5 p-4">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#78857C]">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                        isActive
                          ? "bg-[#174D38] text-white"
                          : "text-[#4E5A51] hover:bg-[#EFF2EA] hover:text-[#202923]"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-[#E2E6DC] p-4">
        <Link
          to="/profile"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 rounded-xl border border-[#E2E6DC] bg-[#F7F8F3] p-2.5 transition hover:border-[#174D38]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E7F3E9] text-xs font-bold uppercase text-[#174D38]">
            {user?.username?.[0] || "U"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#202923]">{user?.username}</p>
            <p className="truncate text-[11px] text-[#78857C]">{user?.city || "Set location"}</p>
          </div>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F8F3]">
      <aside className="hidden w-64 shrink-0 border-r border-[#E2E6DC] bg-white lg:block">
        {sidebarContent}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-[#202923]/30 lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-64 border-r border-[#E2E6DC] bg-white"
            >
              {sidebarContent}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E6DC] bg-white/95 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 text-[#4E5A51] hover:bg-[#F7F8F3] lg:hidden" onClick={() => setMobileOpen(true)}>
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#E7F3E9] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#174D38]">
                {user?.role?.replace("_", " ")}
              </span>
              <DemoBadge show={user?.is_demo_data} text="Demo Account" />
            </div>
          </div>

          <div className="relative flex items-center gap-2.5">
            <div className="relative">
              <button
                onClick={() => { setNotifOpen((v) => !v); setUserOpen(false); }}
                className="relative rounded-xl border border-[#E2E6DC] bg-white p-2 text-[#4E5A51] transition hover:border-[#174D38]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#174D38] px-1 text-[10px] font-bold text-[#C7E88B]">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E2E6DC] bg-white p-3 shadow-lg"
                  >
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-xs font-bold text-[#202923]">Notifications</span>
                      <button
                        onClick={() => feedbackApi.readAll().then(loadNotifications)}
                        className="text-[11px] font-semibold text-[#174D38] hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-64 space-y-1.5 overflow-y-auto">
                      {notifications.slice(0, 6).map((n) => (
                        <div key={n.id} className={`rounded-xl p-2.5 text-xs ${n.is_read ? "bg-[#F7F8F3]" : "border border-[#BBD7C2] bg-[#E7F3E9]/60"}`}>
                          <p className="font-semibold text-[#202923]">{n.title}</p>
                          <p className="mt-0.5 text-[#5D6A61]">{n.message}</p>
                        </div>
                      ))}
                      {!notifications.length && <p className="py-4 text-center text-xs text-[#78857C]">No notifications yet.</p>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="relative">
              <button
                onClick={() => { setUserOpen((v) => !v); setNotifOpen(false); }}
                className="flex items-center gap-2 rounded-xl border border-[#E2E6DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#202923] transition hover:border-[#174D38]"
              >
                <User className="h-3.5 w-3.5 text-[#174D38]" />
                <span className="hidden sm:inline">{user?.username}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#78857C]" />
              </button>

              <AnimatePresence>
                {userOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute right-0 mt-2 w-48 rounded-2xl border border-[#E2E6DC] bg-white p-1.5 shadow-lg text-xs"
                  >
                    <Link to="/profile" onClick={() => setUserOpen(false)} className="block rounded-xl px-3 py-2 font-medium text-[#202923] hover:bg-[#F7F8F3]">
                      Profile & Settings
                    </Link>
                    <Link to="/history" onClick={() => setUserOpen(false)} className="block rounded-xl px-3 py-2 font-medium text-[#202923] hover:bg-[#F7F8F3]">
                      Scan History
                    </Link>
                    <Link to="/privacy" onClick={() => setUserOpen(false)} className="block rounded-xl px-3 py-2 font-medium text-[#202923] hover:bg-[#F7F8F3]">
                      Privacy Policy
                    </Link>
                    <button onClick={handleLogout} className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 font-semibold text-[#9B2C2C] hover:bg-[#FCECEC]">
                      <LogOut className="h-3.5 w-3.5" /> Logout
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
