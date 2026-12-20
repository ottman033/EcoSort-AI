import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useInView, animate } from "framer-motion";
import {
  AlertTriangle, ArrowRight, Award, Bot, Camera, CheckCircle,
  Recycle, ShoppingBag, Truck, Sparkles, TrendingUp, MapPin,
  Clock, ChevronRight, Flame, Target, Activity, ArrowUpRight,
} from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { useAuth } from "../context/AuthContext";
import { analyticsApi, authApi, challengeApi } from "../services/api";
import { Badge, EmptyState, Loading } from "../components/common/UI";

/* ─────────────────────────  TOKENS  ───────────────────────── */

const CHART_COLORS = ["#143A2B", "#3E8E63", "#7BAF8E", "#D6F27A", "#A8C97F", "#0E2A1F"];

const EASE = [0.22, 1, 0.36, 1];

/* ─────────────────────────  MOTION  ───────────────────────── */

const rise = {
  hidden: { opacity: 0, y: 28, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

function Reveal({ children, delay = 0, className = "", y = 32 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Counter({ to, duration = 1.6, suffix = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, Number(to) || 0, {
      duration,
      ease: EASE,
      onUpdate: (v) => setVal(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, to, duration]);

  return <span ref={ref}>{val}{suffix}</span>;
}

/* ─────────────────────────  UI PRIMITIVES  ───────────────────────── */

function Panel({ title, subtitle, action, children, className = "", delay = 0 }) {
  return (
    <Reveal delay={delay} className={className}>
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
        className="h-full rounded-[24px] border border-[#1E2A22]/10 bg-white p-6 transition-shadow hover:shadow-2xl hover:shadow-[#143A2B]/10"
      >
        {(title || action) && (
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              {title && (
                <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">
                  {title}
                </h3>
              )}
              {subtitle && <p className="mt-0.5 text-xs text-[#6B776E]">{subtitle}</p>}
            </div>
            {action}
          </div>
        )}
        {children}
      </motion.div>
    </Reveal>
  );
}

function DashStat({ label, value, hint, icon: Icon, delay = 0 }) {
  return (
    <Reveal delay={delay}>
      <motion.div
        whileHover={{ y: -6 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="group relative overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white p-6 transition-shadow hover:shadow-2xl hover:shadow-[#143A2B]/10"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#D6F27A]/25 blur-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        <div className="relative">
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6B776E]">{label}</p>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
              <Icon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-4xl font-bold tracking-tight text-[#143A2B]">
            <Counter to={value} />
          </p>
          {hint && <p className="mt-1.5 text-xs text-[#6B776E]">{hint}</p>}
        </div>
      </motion.div>
    </Reveal>
  );
}

function EcoTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-xl border border-[#1E2A22]/10 bg-white/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="font-semibold text-[#143A2B]">{p.category}</p>
      <p className="mt-0.5 text-[#6B776E]">{p.count} scans</p>
    </div>
  );
}

/* ─────────────────────────  HERO  ───────────────────────── */

function Hero({ user, overview }) {
  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="show"
      className="relative overflow-hidden rounded-[28px] bg-[#143A2B] p-7 text-white shadow-xl shadow-[#143A2B]/20 sm:p-10"
    >
      {/* Ambient orbs */}
      <motion.div
        animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#D6F27A]/20 blur-3xl"
      />
      <motion.div
        animate={{ x: [0, -24, 0], y: [0, 20, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-[#3E8E63]/40 blur-3xl"
      />

      {/* Rotating ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        className="pointer-events-none absolute right-8 top-8 hidden h-32 w-32 rounded-full border-2 border-dashed border-[#D6F27A]/25 md:block"
      />

      <div className="relative grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <motion.p
            variants={rise}
            className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D6F27A]"
          >
            Personal Environmental Hub
          </motion.p>
          <motion.h1
            variants={rise}
            className="mt-3 font-display text-3xl font-bold leading-[1.05] tracking-[-0.02em] sm:text-4xl lg:text-5xl"
          >
            Welcome back,{" "}
            <span className="italic font-serif text-[#D6F27A]">{user?.username}</span>
          </motion.h1>
          <motion.p
            variants={rise}
            className="mt-4 max-w-xl text-sm leading-relaxed text-[#C5D4CA] sm:text-base"
          >
            Scan everyday items, follow sorting guidance, track your pickup requests, and keep your neighborhood clean.
          </motion.p>

          <motion.div variants={rise} className="mt-7 flex flex-wrap gap-2.5">
            <motion.div
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 18 }}
            >
              <Link
                to="/scanner"
                className="group inline-flex items-center gap-2 rounded-xl bg-[#D6F27A] px-5 py-3 text-sm font-bold text-[#143A2B] shadow-lg shadow-[#D6F27A]/20 transition hover:bg-[#E4FA92]"
              >
                <Camera className="h-4 w-4 transition-transform group-hover:rotate-6" /> Launch AI Scanner
              </Link>
            </motion.div>
            <motion.div
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 18 }}
            >
              <Link
                to="/assistant"
                className="group inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:border-[#D6F27A] hover:bg-white/10"
              >
                <Bot className="h-4 w-4 transition-transform group-hover:scale-110" /> Ask AI Agent
              </Link>
            </motion.div>
          </motion.div>
        </div>

        {/* Mini impact tiles */}
        <motion.div variants={rise} className="grid grid-cols-2 gap-3 lg:col-span-4">
          {[
            { label: "Scans", value: overview?.total_scans ?? 0, icon: Sparkles },
            { label: "Recyclable", value: `${overview?.recyclable_rate_percent ?? 0}%`, icon: Recycle },
            { label: "Pickups", value: overview?.pickup_requests?.total ?? 0, icon: Truck },
            { label: "Reports", value: overview?.waste_reports?.total ?? 0, icon: AlertTriangle },
          ].map(({ label, value, icon: Icon }) => (
            <motion.div
              key={label}
              whileHover={{ y: -4 }}
              className="rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur"
            >
              <Icon className="h-4 w-4 text-[#D6F27A]" />
              <p className="mt-2 font-display text-xl font-bold text-white">{value}</p>
              <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#C5D4CA]/70">{label}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </motion.div>
  );
}

/* ─────────────────────────  QUICK ACTIONS  ───────────────────────── */

const QUICK_ACTIONS = [
  { to: "/pickups", icon: Truck, label: "Request Waste Pickup", sub: "Schedule recyclable or e-waste collection" },
  { to: "/reports/new", icon: AlertTriangle, label: "Report Dumping / Overflow", sub: "Submit location & photo evidence" },
  { to: "/marketplace", icon: ShoppingBag, label: "Publish Material Offer", sub: "Share sorted recyclables locally" },
];

function QuickActions() {
  return (
    <Reveal delay={0.05}>
      <div className="h-full rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
        <div className="mb-4">
          <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">Quick Actions</h3>
          <p className="mt-0.5 text-xs text-[#6B776E]">Jump straight into civic workflows</p>
        </div>
        <div className="space-y-2.5">
          {QUICK_ACTIONS.map(({ to, icon: Icon, label, sub }, i) => (
            <motion.div
              key={to}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.08, duration: 0.5, ease: EASE }}
              whileHover={{ x: 4 }}
            >
              <Link
                to={to}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-3.5 transition-colors hover:border-[#3E8E63] hover:bg-white"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#143A2B]">{label}</p>
                    <p className="text-[11px] text-[#6B776E]">{sub}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#6B776E] transition-transform group-hover:translate-x-0.5 group-hover:text-[#3E8E63]" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </Reveal>
  );
}

/* ─────────────────────────  ACTIVITY  ───────────────────────── */

function ActivityRow({ to, title, subtitle, badge, icon: Icon, iconBg = "bg-[#143A2B] text-[#D6F27A]" }) {
  const Comp = to ? Link : "div";
  const props = to ? { to } : {};
  return (
    <motion.div whileHover={{ x: 4 }} transition={{ type: "spring", stiffness: 300, damping: 22 }}>
      <Comp
        {...props}
        className="group flex items-center justify-between gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-3 transition-colors hover:border-[#3E8E63] hover:bg-white"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${iconBg}`}>
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#143A2B]">{title}</p>
            <p className="truncate text-[11px] text-[#6B776E]">{subtitle}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {badge}
          {to && <ChevronRight className="h-3.5 w-3.5 text-[#6B776E] transition-transform group-hover:translate-x-0.5" />}
        </div>
      </Comp>
    </motion.div>
  );
}

/* ─────────────────────────  PAGE  ───────────────────────── */

export default function DashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [activity, setActivity] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.overview(),
      analyticsApi.categories(),
      authApi.activity(),
      challengeApi.list(),
    ])
      .then(([ov, cat, act, ch]) => {
        setOverview(ov.data);
        setCategories(cat.data.by_category || []);
        setActivity(act.data);
        setChallenges((ch.data.challenges || []).slice(0, 3));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading label="Loading your environmental hub..." />;

  const scans = activity?.recent?.scans || [];
  const pickups = activity?.recent?.pickups || [];
  const reports = activity?.recent?.reports || [];

  return (
    <div className="space-y-6">
      {/* ── HERO ── */}
      <Hero user={user} overview={overview} />

      {/* ── QUICK ACTIONS ── */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Reveal>
            <div className="rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
              <div className="mb-4">
                <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">Quick Actions</h3>
                <p className="mt-0.5 text-xs text-[#6B776E]">Jump straight into civic workflows</p>
              </div>
              <div className="grid gap-2.5 md:grid-cols-3">
                {QUICK_ACTIONS.map(({ to, icon: Icon, label, sub }, i) => (
                  <motion.div
                    key={to}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.08, duration: 0.5, ease: EASE }}
                    whileHover={{ y: -4 }}
                  >
                    <Link
                      to={to}
                      className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4 transition-colors hover:border-[#3E8E63] hover:bg-white"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#143A2B]">{label}</p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#6B776E]">{sub}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 self-end text-[#6B776E] transition-transform group-hover:translate-x-0.5 group-hover:text-[#3E8E63]" />
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>

        {/* Monthly insights mini-panel */}
        <div className="lg:col-span-5">
          <Reveal delay={0.1}>
            <div className="relative h-full overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
              <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#D6F27A]/20 blur-3xl" />
              <div className="relative">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">Eco Snapshot</h3>
                    <p className="mt-0.5 text-xs text-[#6B776E]">Your activity at a glance</p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#D6F27A] text-[#143A2B]">
                    <Flame className="h-5 w-5" />
                  </span>
                </div>

                <div className="mt-5 space-y-3">
                  {[
                    { label: "Recyclable objects", value: overview?.recyclable_objects ?? 0, icon: Recycle, max: Math.max(overview?.total_scans ?? 1, 1) },
                    { label: "Open pickups", value: overview?.pickup_requests?.open ?? 0, icon: Truck, max: Math.max(overview?.pickup_requests?.total ?? 1, 1) },
                    { label: "Resolved reports", value: overview?.waste_reports?.resolved ?? 0, icon: CheckCircle, max: Math.max(overview?.waste_reports?.total ?? 1, 1) },
                  ].map(({ label, value, icon: Icon, max }) => {
                    const pct = Math.min(100, Math.round((value / max) * 100));
                    return (
                      <div key={label}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 text-[#4E5A51]">
                            <Icon className="h-3.5 w-3.5 text-[#3E8E63]" /> {label}
                          </span>
                          <span className="font-bold text-[#143A2B]">{value}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#F4F1E8]">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${pct}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 1, ease: EASE, delay: 0.3 }}
                            className="h-full rounded-full bg-gradient-to-r from-[#143A2B] to-[#3E8E63]"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      {/* ── STATS ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DashStat label="Total Scanned" value={overview?.total_scans ?? 0} icon={Recycle} delay={0} />
        <DashStat
          label="Recyclable Objects"
          value={overview?.recyclable_objects ?? 0}
          hint={`${overview?.recyclable_rate_percent ?? 0}% recoverable`}
          icon={CheckCircle}
          delay={0.06}
        />
        <DashStat
          label="Active Pickups"
          value={overview?.pickup_requests?.open ?? 0}
          hint={`${overview?.pickup_requests?.total ?? 0} total submitted`}
          icon={Truck}
          delay={0.12}
        />
        <DashStat
          label="Waste Reports"
          value={overview?.waste_reports?.total ?? 0}
          hint={`${overview?.waste_reports?.resolved ?? 0} resolved`}
          icon={AlertTriangle}
          delay={0.18}
        />
      </div>

      {/* ── ACTIVITY GRID ── */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Pie chart */}
        <Panel
          title="Recycling Activity Overview"
          subtitle="Computed from your classified scans"
          className="lg:col-span-5"
          delay={0.05}
        >
          {categories.length ? (
            <div className="space-y-4">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categories}
                      dataKey="count"
                      nameKey="category"
                      innerRadius={52}
                      outerRadius={85}
                      paddingAngle={3}
                      animationDuration={900}
                      animationEasing="ease-out"
                    >
                      {categories.map((entry, idx) => (
                        <Cell key={entry.category_slug} fill={CHART_COLORS[idx % CHART_COLORS.length]} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip content={<EcoTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {categories.slice(0, 4).map((c, idx) => (
                  <motion.div
                    key={c.category_slug}
                    initial={{ opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.15 + idx * 0.06, duration: 0.4, ease: EASE }}
                    className="flex items-center justify-between rounded-xl bg-[#F4F1E8] px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 text-[#4E5A51]">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      {c.category}
                    </span>
                    <span className="font-bold text-[#143A2B]">
                      {c.count} <span className="font-medium text-[#6B776E]">({c.percentage}%)</span>
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={Camera}
              title="No scans recorded yet"
              description="Scan your first waste item to build a live breakdown of your recycling habits."
              action={
                <Link
                  to="/scanner"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#143A2B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0E2A1F]"
                >
                  <Camera className="h-3.5 w-3.5" /> Open AI Scanner
                </Link>
              }
            />
          )}
        </Panel>

        {/* Right column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Recent Scans */}
          <Panel
            title="Recent Waste Scans"
            action={
              <Link
                to="/history"
                className="group inline-flex items-center gap-1 text-xs font-semibold text-[#3E8E63] transition hover:text-[#143A2B]"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            }
          >
            {scans.length ? (
              <div className="space-y-2.5">
                {scans.slice(0, 4).map((s, i) => (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.1 + i * 0.06, duration: 0.4, ease: EASE }}
                  >
                    <ActivityRow
                      to={`/scans/${s.id}`}
                      icon={Recycle}
                      title={s.result__detected_object || "Pending scan"}
                      subtitle={s.result__category__name || "Unclassified"}
                      badge={<Badge value={s.result__confidence_tier || "submitted"} />}
                    />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] p-6 text-center">
                <Camera className="mx-auto h-7 w-7 text-[#6B776E]/50" />
                <p className="mt-2 text-sm font-semibold text-[#143A2B]">No scans yet</p>
                <p className="mt-1 text-xs text-[#6B776E]">Your latest scans will appear here.</p>
              </div>
            )}
          </Panel>

          {/* Pickups + Reports */}
          <div className="grid gap-5 sm:grid-cols-2">
            <Panel
              title="Active Pickup Requests"
              action={
                <Link
                  to="/pickups"
                  className="group inline-flex items-center gap-1 text-xs font-semibold text-[#3E8E63] transition hover:text-[#143A2B]"
                >
                  Manage <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              }
            >
              <div className="space-y-2.5">
                {pickups.slice(0, 3).map((p, i) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.1 + i * 0.06, duration: 0.4, ease: EASE }}
                  >
                    <ActivityRow
                      to={`/pickups/${p.id}`}
                      icon={Truck}
                      title={`#${p.id} ${p.category__name}`}
                      subtitle={p.city}
                      badge={<Badge value={p.status} />}
                    />
                  </motion.div>
                ))}
                {!pickups.length && (
                  <div className="rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] p-5 text-center">
                    <Truck className="mx-auto h-6 w-6 text-[#6B776E]/50" />
                    <p className="mt-2 text-xs font-semibold text-[#143A2B]">No pickups yet</p>
                  </div>
                )}
              </div>
            </Panel>

            <Panel
              title="Recent Reports"
              action={
                <Link
                  to="/reports"
                  className="group inline-flex items-center gap-1 text-xs font-semibold text-[#3E8E63] transition hover:text-[#143A2B]"
                >
                  View map <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              }
            >
              <div className="space-y-2.5">
                {reports.slice(0, 3).map((r, i) => (
                  <motion.div
                    key={r.id}
                    initial={{ opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.1 + i * 0.06, duration: 0.4, ease: EASE }}
                  >
                    <ActivityRow
                      icon={MapPin}
                      iconBg="bg-[#FEF6E6] text-[#8A5A10]"
                      title={`#${r.id} ${r.report_type.replaceAll("_", " ")}`}
                      subtitle={`${r.city} • Priority ${r.priority_score}`}
                      badge={<Badge value={r.status} />}
                    />
                  </motion.div>
                ))}
                {!reports.length && (
                  <div className="rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] p-5 text-center">
                    <AlertTriangle className="mx-auto h-6 w-6 text-[#6B776E]/50" />
                    <p className="mt-2 text-xs font-semibold text-[#143A2B]">No reports yet</p>
                  </div>
                )}
              </div>
            </Panel>
          </div>
        </div>
      </div>

      {/* ── CHALLENGES ── */}
      <Panel
        title="Suggested Eco Challenges"
        action={
          <Link
            to="/challenges"
            className="group inline-flex items-center gap-1 text-xs font-semibold text-[#3E8E63] transition hover:text-[#143A2B]"
          >
            Explore all <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        }
        delay={0.1}
      >
        <div className="grid gap-4 md:grid-cols-3">
          {challenges.map((c, idx) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 + idx * 0.08, duration: 0.5, ease: EASE }}
              whileHover={{ y: -6 }}
              className="group relative overflow-hidden rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-5 transition-shadow hover:shadow-xl hover:shadow-[#143A2B]/10"
            >
              <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#D6F27A]/30 blur-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
                    <Award className="h-4 w-4" />
                  </span>
                  <span className="rounded-full bg-[#D6F27A] px-2.5 py-1 text-[11px] font-bold text-[#143A2B]">
                    {c.points} pts
                  </span>
                </div>
                <h3 className="mt-4 font-display text-base font-bold tracking-tight text-[#143A2B]">
                  {c.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4E5A51]">{c.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </Panel>
    </div>
  );
}