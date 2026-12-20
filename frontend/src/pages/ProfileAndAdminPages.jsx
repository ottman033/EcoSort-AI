import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin, User, FileText, Bell, Check, Mail, ShieldCheck,
  AlertTriangle, TrendingUp, Clock, Truck, MapPinned, Sparkles,
  X, CheckCircle2, XCircle, Users, Plus, BookOpen, Trash2,
  MessageSquare, ChevronRight, ArrowRight, Building2, Activity,
  ShieldAlert, UserCheck, UserX, Filter, Layers,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  analyticsApi, authApi, feedbackApi, recyclingApi,
} from "../services/api";
import {
  Badge, ErrorAlert, Loading, SuccessAlert,
} from "../components/common/UI";

/* ─────────────────────────  TOKENS  ───────────────────────── */

const EASE = [0.22, 1, 0.36, 1];

const rise = {
  hidden: { opacity: 0, y: 24, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const INPUT =
  "w-full rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] text-sm text-[#143A2B] placeholder:text-[#6B776E]/70 outline-none transition focus:border-[#3E8E63] focus:ring-4 focus:ring-[#3E8E63]/10";

function Reveal({ children, delay = 0, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function PageHero({ eyebrow, title, accent, subtitle, right }) {
  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="show"
      className="flex flex-wrap items-end justify-between gap-4"
    >
      <div>
        <motion.p variants={rise} className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">
          {eyebrow}
        </motion.p>
        <motion.h1
          variants={rise}
          className="mt-2 font-display text-3xl font-bold leading-[1.05] tracking-[-0.02em] text-[#143A2B] sm:text-4xl"
        >
          {title} {accent && <span className="italic font-serif text-[#3E8E63]">{accent}</span>}
        </motion.h1>
        {subtitle && (
          <motion.p variants={rise} className="mt-2 max-w-2xl text-sm text-[#6B776E]">
            {subtitle}
          </motion.p>
        )}
      </div>
      {right && <motion.div variants={rise}>{right}</motion.div>}
    </motion.div>
  );
}

function Panel({ title, subtitle, action, children, className = "", delay = 0 }) {
  return (
    <Reveal delay={delay} className={className}>
      <div className="h-full rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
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
      </div>
    </Reveal>
  );
}

/* ─────────────────────────  PROFILE PAGE  ───────────────────────── */

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    city: user?.city || "",
    neighborhood: user?.neighborhood || "",
    bio: user?.bio || "",
  });
  const [notifs, setNotifs] = useState([]);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    feedbackApi.notifications()
      .then(({ data }) => setNotifs(data.results || []))
      .catch(() => {});
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.updateProfile(form);
      await refreshProfile();
      setMsg("Profile saved.");
      setTimeout(() => setMsg(""), 3000);
    } finally {
      setSaving(false);
    }
  };

  const markAllRead = async () => {
    setMarking(true);
    try {
      await feedbackApi.readAll();
      setNotifs((n) => n.map((x) => ({ ...x, is_read: true })));
    } finally {
      setMarking(false);
    }
  };

  const unreadCount = notifs.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-8">
      <PageHero
        eyebrow="Account"
        title="Profile & Privacy"
        accent="Settings"
        subtitle="Update your personal details and manage notifications."
        right={
          <Link
            to="/privacy"
            className="group inline-flex items-center gap-1.5 rounded-full border border-[#1E2A22]/10 bg-white px-4 py-2 text-xs font-semibold text-[#143A2B] transition hover:border-[#3E8E63]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#3E8E63]" />
            Privacy Policy
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </Link>
        }
      />

      {/* Profile card */}
      <Reveal>
        <div className="relative overflow-hidden rounded-[28px] bg-[#143A2B] p-7 text-white shadow-xl shadow-[#143A2B]/20 sm:p-10">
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

          <div className="relative flex flex-wrap items-start justify-between gap-6">
            <div className="flex items-center gap-5">
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-[#D6F27A] text-[#143A2B] shadow-lg">
                <User className="h-9 w-9" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D6F27A]">
                  {user?.role || "Citizen"}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
                  {user?.username}
                </h2>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-[#C5D4CA]">
                  <MapPin className="h-4 w-4 text-[#D6F27A]" />
                  {user?.city || "No city set"}
                  {user?.neighborhood ? `, ${user.neighborhood}` : ""}
                </p>
              </div>
            </div>

            {unreadCount > 0 && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="rounded-2xl border border-[#D6F27A]/30 bg-[#D6F27A]/10 px-4 py-3 backdrop-blur"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#D6F27A]">
                  Unread
                </p>
                <p className="mt-0.5 font-display text-3xl font-bold text-white">
                  {unreadCount}
                </p>
              </motion.div>
            )}
          </div>
        </div>
      </Reveal>

      {/* Two-column: Form + Notifications */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Preferences form */}
        <div className="lg:col-span-7">
          <Panel
            title="Account Preferences"
            subtitle="Tell the community where you sort waste"
            delay={0.05}
          >
            <form onSubmit={save} className="space-y-4">
              <AnimatePresence>
                {msg && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: -8 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -8 }}
                    transition={{ duration: 0.3, ease: EASE }}
                  >
                    <SuccessAlert message={msg} />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                    City
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
                    <input
                      placeholder="City"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className={`${INPUT} py-2.5 pl-10 pr-3`}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                    Neighborhood
                  </label>
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
                    <input
                      placeholder="Neighborhood"
                      value={form.neighborhood}
                      onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                      className={`${INPUT} py-2.5 pl-10 pr-3`}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                  Bio
                </label>
                <div className="relative">
                  <FileText className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#6B776E]" />
                  <textarea
                    placeholder="Share a bit about your environmental journey..."
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    rows={4}
                    className={`${INPUT} resize-none py-2.5 pl-10 pr-3`}
                  />
                </div>
              </div>

              <motion.button
                type="submit"
                disabled={saving}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="group inline-flex items-center gap-2 rounded-xl bg-[#143A2B] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="inline-block h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
                    />
                    Saving...
                  </>
                ) : (
                  <>
                    Save Profile
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </motion.button>
            </form>
          </Panel>
        </div>

        {/* Notifications */}
        <div className="lg:col-span-5">
          <Panel
            title="Notifications"
            subtitle={`${unreadCount} unread`}
            delay={0.1}
            action={
              notifs.length > 0 && (
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={markAllRead}
                  disabled={marking || unreadCount === 0}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#1E2A22]/10 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#143A2B] transition hover:border-[#3E8E63] disabled:opacity-40"
                >
                  <Check className="h-3 w-3 text-[#3E8E63]" />
                  Mark all read
                </motion.button>
              )
            }
          >
            {notifs.length ? (
              <div className="space-y-2.5">
                {notifs.map((n, i) => (
                  <motion.div
                    key={n.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.4, ease: EASE }}
                    className={`group relative overflow-hidden rounded-2xl border p-3.5 transition-colors ${
                      n.is_read
                        ? "border-[#1E2A22]/10 bg-[#F4F1E8]"
                        : "border-[#3E8E63]/25 bg-[#EFF6F0]"
                    }`}
                  >
                    {!n.is_read && (
                      <div className="pointer-events-none absolute -right-8 -top-8 h-20 w-20 rounded-full bg-[#D6F27A]/30 blur-2xl" />
                    )}
                    <div className="relative">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {!n.is_read ? (
                            <span className="mt-1 flex h-2 w-2 shrink-0 rounded-full bg-[#3E8E63]">
                              <span className="absolute h-2 w-2 animate-ping rounded-full bg-[#3E8E63] opacity-60" />
                            </span>
                          ) : (
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B776E]" />
                          )}
                          <div>
                            <p className="text-xs font-bold text-[#143A2B]">{n.title}</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-[#4E5A51]">{n.message}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] p-8 text-center">
                <Bell className="mx-auto h-8 w-8 text-[#6B776E]/50" />
                <p className="mt-2 text-sm font-semibold text-[#143A2B]">All quiet</p>
                <p className="mt-1 text-xs text-[#6B776E]">
                  Notifications about your pickups and reports will appear here.
                </p>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────  MUNICIPAL OPS PAGE  ───────────────────────── */

function StatTile({ label, value, hint, icon: Icon, delay = 0, accent = "forest" }) {
  const accents = {
    forest: "bg-[#143A2B] text-[#D6F27A]",
    lime: "bg-[#D6F27A] text-[#143A2B]",
    green: "bg-[#3E8E63] text-white",
    amber: "bg-[#FEF6E6] text-[#8A5A10]",
  };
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
            {Icon && (
              <span className={`flex h-10 w-10 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${accents[accent]}`}>
                <Icon className="h-4 w-4" />
              </span>
            )}
          </div>
          <p className="mt-3 font-display text-4xl font-bold tracking-tight text-[#143A2B]">
            {value}
          </p>
          {hint && <p className="mt-1.5 text-xs text-[#6B776E]">{hint}</p>}
        </div>
      </motion.div>
    </Reveal>
  );
}

export function MunicipalOpsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dismissing, setDismissing] = useState(null);

  const load = () => {
    analyticsApi.municipalOverview()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.detail || "Administrator access required."))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const dismiss = async (key) => {
    setDismissing(key);
    try {
      await analyticsApi.dismissInsight(key, "Reviewed by admin");
      load();
    } finally {
      setDismissing(null);
    }
  };

  if (loading) return <Loading label="Loading municipal operations..." />;
  if (error) return <ErrorAlert message={error} />;

  return (
    <div className="space-y-8">
      <PageHero
        eyebrow="Municipal Operations"
        title="Operations"
        accent="Dashboard"
        subtitle="Operational metrics calculated strictly from actual stored reports and pickup requests."
        right={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6F27A] px-4 py-2 text-xs font-bold text-[#143A2B]">
            <Building2 className="h-3.5 w-3.5" /> Admin
          </span>
        }
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Total Reports"
          value={data.reports.total}
          hint={`${data.reports.open} open • ${data.reports.overdue_7d} overdue (>7d)`}
          icon={AlertTriangle}
          delay={0}
          accent="amber"
        />
        <StatTile
          label="Resolved Reports"
          value={data.reports.resolved}
          hint={data.reports.avg_resolution_hours ? `Avg ${data.reports.avg_resolution_hours}h` : "No resolved timestamps yet"}
          icon={CheckCircle2}
          delay={0.06}
          accent="green"
        />
        <StatTile
          label="Pickup Requests"
          value={data.pickups.total}
          hint={`${data.pickups.completion_rate_percent}% completion rate`}
          icon={Truck}
          delay={0.12}
          accent="forest"
        />
        <StatTile
          label="Active Hotspots"
          value={data.hotspots.length}
          icon={MapPinned}
          delay={0.18}
          accent="lime"
        />
      </div>

      {/* Insights */}
      {!!data.insights?.length && (
        <Panel
          title="Data-Derived Operational Insights"
          subtitle={`${data.insights.length} active insight${data.insights.length === 1 ? "" : "s"}`}
          delay={0.05}
        >
          <div className="space-y-2.5">
            <AnimatePresence mode="popLayout">
              {data.insights.map((ins, i) => (
                <motion.div
                  key={ins.key}
                  layout
                  initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, x: -30, height: 0 }}
                  transition={{ duration: 0.45, ease: EASE, delay: i * 0.05 }}
                  className="group relative overflow-hidden rounded-2xl border border-[#E5D4A1] bg-gradient-to-br from-[#FDF8E8] to-[#F8F1DC] p-4"
                >
                  <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#F5C97A]/20 blur-2xl" />
                  <div className="relative flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7B5D12] text-[#F5C97A]">
                        <Sparkles className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="font-display text-sm font-bold text-[#7B5D12]">{ins.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#7B5D12]/80">
                          {ins.detail} <span className="font-semibold">({ins.comparison_period})</span>
                        </p>
                      </div>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => dismiss(ins.key)}
                      disabled={dismissing === ins.key}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#7B5D12] shadow-sm transition hover:shadow-md disabled:opacity-50"
                    >
                      {dismissing === ins.key ? (
                        <motion.span
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          className="inline-block h-3 w-3 rounded-full border-2 border-[#7B5D12]/30 border-t-[#7B5D12]"
                        />
                      ) : (
                        <Check className="h-3 w-3" />
                      )}
                      Dismiss
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </Panel>
      )}
    </div>
  );
}

/* ─────────────────────────  ADMIN PAGE  ───────────────────────── */

export function AdminDashboardPage() {
  const [users, setUsers] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [categories, setCategories] = useState([]);
  const [ruleForm, setRuleForm] = useState({
    category: "",
    title: "",
    city: "",
    rule_source_type: "official_local",
    instructions: "",
  });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyUser, setBusyUser] = useState(null);
  const [busyFeedback, setBusyFeedback] = useState(null);

  const load = () => {
    Promise.all([authApi.adminUsers(), feedbackApi.list(), recyclingApi.categories()])
      .then(([u, f, c]) => {
        setUsers(u.data.results || []);
        setFeedback(f.data.results || []);
        setCategories(c.data || []);
        if (!ruleForm.category && c.data?.length) {
          setRuleForm((r) => ({ ...r, category: String(c.data[0].id) }));
        }
      })
      .catch((err) => setError(err.response?.data?.detail || "Administrator privileges required."));
  };
  useEffect(load, []);

  const toggleRestrict = async (u) => {
    setBusyUser(u.id);
    try {
      await authApi.adminUpdateUser(u.id, {
        is_restricted: !u.is_restricted,
        restriction_reason: "Moderated by admin",
      });
      load();
    } finally {
      setBusyUser(null);
    }
  };

  const moderate = async (id, moderation_status) => {
    setBusyFeedback(id);
    try {
      await feedbackApi.moderate(id, {
        moderation_status,
        moderation_note: `Marked ${moderation_status}`,
      });
      load();
    } finally {
      setBusyFeedback(null);
    }
  };

  const addRule = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await recyclingApi.createRule({
        ...ruleForm,
        category: Number(ruleForm.category),
        source_attribution: "Administrator Console",
      });
      setMsg("Recycling rule added.");
      setRuleForm({ ...ruleForm, title: "", instructions: "" });
      setTimeout(() => setMsg(""), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (error) return <ErrorAlert message={error} />;

  const pendingFeedback = feedback.filter((f) => f.moderation_status === "pending");
  const resolvedFeedback = feedback.filter((f) => f.moderation_status !== "pending");

  return (
    <div className="space-y-8">
      <PageHero
        eyebrow="Administration"
        title="Platform"
        accent="Administration"
        subtitle="Manage recycling rules, user accounts, and community feedback."
        right={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6F27A] px-4 py-2 text-xs font-bold text-[#143A2B]">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin Console
          </span>
        }
      />

      <AnimatePresence>
        {msg && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -8 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <SuccessAlert message={msg} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top row: Add rule + Users */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Add rule */}
        <div className="lg:col-span-5">
          <Panel
            title="Add Recycling Rule"
            subtitle="Publish guidance to the knowledge base"
            delay={0.05}
          >
            <form onSubmit={addRule} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                  Category
                </label>
                <div className="relative">
                  <Layers className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
                  <select
                    value={ruleForm.category}
                    onChange={(e) => setRuleForm({ ...ruleForm, category: e.target.value })}
                    className={`${INPUT} appearance-none py-2.5 pl-10 pr-3`}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                  Rule Title
                </label>
                <div className="relative">
                  <BookOpen className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
                  <input
                    required
                    placeholder="Rule title"
                    value={ruleForm.title}
                    onChange={(e) => setRuleForm({ ...ruleForm, title: e.target.value })}
                    className={`${INPUT} py-2.5 pl-10 pr-3`}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                    City (optional)
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
                    <input
                      placeholder="City"
                      value={ruleForm.city}
                      onChange={(e) => setRuleForm({ ...ruleForm, city: e.target.value })}
                      className={`${INPUT} py-2.5 pl-10 pr-3`}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                    Source Type
                  </label>
                  <select
                    value={ruleForm.rule_source_type}
                    onChange={(e) => setRuleForm({ ...ruleForm, rule_source_type: e.target.value })}
                    className={`${INPUT} appearance-none py-2.5 px-3`}
                  >
                    <option value="official_local">Official Local</option>
                    <option value="general_guidance">General Guidance</option>
                    <option value="demo">Demo</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                  Instructions
                </label>
                <div className="relative">
                  <FileText className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#6B776E]" />
                  <textarea
                    required
                    placeholder="Instructions for citizens..."
                    value={ruleForm.instructions}
                    onChange={(e) => setRuleForm({ ...ruleForm, instructions: e.target.value })}
                    rows={3}
                    className={`${INPUT} resize-none py-2.5 pl-10 pr-3`}
                  />
                </div>
              </div>

              <motion.button
                type="submit"
                disabled={saving}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="group inline-flex items-center gap-2 rounded-xl bg-[#143A2B] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="inline-block h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
                    />
                    Saving...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 text-[#D6F27A]" /> Save Rule
                  </>
                )}
              </motion.button>
            </form>
          </Panel>
        </div>

        {/* Users */}
        <div className="lg:col-span-7">
          <Panel
            title="User Accounts"
            subtitle={`${users.length} registered`}
            delay={0.1}
            action={
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-1 text-[11px] font-semibold text-[#143A2B]">
                <Users className="h-3 w-3 text-[#3E8E63]" />
                {users.length}
              </span>
            }
          >
            {users.length ? (
              <div className="space-y-2.5">
                {users.map((u, i) => (
                  <motion.div
                    key={u.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03, duration: 0.4, ease: EASE }}
                    className={`group flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 transition-colors ${
                      u.is_restricted
                        ? "border-red-200 bg-red-50"
                        : "border-[#1E2A22]/10 bg-[#F4F1E8] hover:border-[#3E8E63]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${
                        u.is_restricted
                          ? "bg-red-100 text-red-700"
                          : "bg-[#143A2B] text-[#D6F27A]"
                      }`}>
                        {u.is_restricted ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#143A2B]">{u.username}</p>
                        <p className="text-[11px] text-[#6B776E] capitalize">{u.role}</p>
                      </div>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => toggleRestrict(u)}
                      disabled={busyUser === u.id}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                        u.is_restricted
                          ? "border border-[#3E8E63]/25 bg-white text-[#3E8E63] hover:bg-[#EFF6F0]"
                          : "border border-red-200 bg-white text-red-700 hover:bg-red-50"
                      }`}
                    >
                      {busyUser === u.id ? (
                        <motion.span
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          className="inline-block h-3 w-3 rounded-full border-2 border-current border-t-transparent"
                        />
                      ) : u.is_restricted ? (
                        <UserCheck className="h-3 w-3" />
                      ) : (
                        <UserX className="h-3 w-3" />
                      )}
                      {u.is_restricted ? "Unrestrict" : "Restrict"}
                    </motion.button>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] p-8 text-center">
                <Users className="mx-auto h-8 w-8 text-[#6B776E]/50" />
                <p className="mt-2 text-sm font-semibold text-[#143A2B]">No users</p>
              </div>
            )}
          </Panel>
        </div>
      </div>

      {/* Feedback moderation */}
      <Panel
        title="Feedback Moderation Queue"
        subtitle={`${pendingFeedback.length} pending • ${resolvedFeedback.length} resolved`}
        delay={0.15}
        action={
          pendingFeedback.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6F27A] px-3 py-1 text-[11px] font-bold text-[#143A2B]">
              <MessageSquare className="h-3 w-3" /> {pendingFeedback.length} pending
            </span>
          )
        }
      >
        {feedback.length ? (
          <div className="space-y-3">
            {/* Pending first */}
            {pendingFeedback.length > 0 && (
              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B776E]">
                  Needs Review
                </p>
                <AnimatePresence mode="popLayout">
                  {pendingFeedback.map((f) => (
                    <motion.div
                      key={f.id}
                      layout
                      initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, x: -30, height: 0 }}
                      transition={{ duration: 0.45, ease: EASE }}
                      className="group relative mb-2.5 overflow-hidden rounded-2xl border border-[#E5D4A1] bg-gradient-to-br from-[#FDF8E8] to-[#F8F1DC] p-4"
                    >
                      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#F5C97A]/20 blur-2xl" />
                      <div className="relative flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7B5D12] text-[#F5C97A]">
                            <MessageSquare className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-sm font-bold text-[#7B5D12]">
                              [{f.target_type}] {f.feedback_type}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#7B5D12]/70">
                              by {f.username}
                            </p>
                            <p className="mt-2 text-xs leading-relaxed text-[#7B5D12]">
                              {f.comment}
                              {f.suggested_correction && (
                                <span className="block mt-1 italic">
                                  Suggested: {f.suggested_correction}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => moderate(f.id, "validated")}
                            disabled={busyFeedback === f.id}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#143A2B] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0E2A1F] disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3 w-3 text-[#D6F27A]" /> Validate
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => moderate(f.id, "rejected")}
                            disabled={busyFeedback === f.id}
                            className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            <XCircle className="h-3 w-3" /> Reject
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}

            {/* Resolved */}
            {resolvedFeedback.length > 0 && (
              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B776E]">
                  Resolved
                </p>
                <div className="space-y-2">
                  {resolvedFeedback.map((f, i) => (
                    <motion.div
                      key={f.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03, duration: 0.4, ease: EASE }}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#143A2B]">
                          [{f.target_type}] {f.feedback_type} by {f.username}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#6B776E]">
                          {f.comment}
                        </p>
                      </div>
                      <Badge value={f.moderation_status} />
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] p-8 text-center">
            <MessageSquare className="mx-auto h-8 w-8 text-[#6B776E]/50" />
            <p className="mt-2 text-sm font-semibold text-[#143A2B]">All clear</p>
            <p className="mt-1 text-xs text-[#6B776E]">No feedback to moderate yet.</p>
          </div>
        )}
      </Panel>
    </div>
  );
}