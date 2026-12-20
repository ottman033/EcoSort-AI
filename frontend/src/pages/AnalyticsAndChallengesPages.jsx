import { useEffect, useRef, useState } from "react";
import { motion, useInView, animate } from "framer-motion";
import {
  Award, Trophy, TrendingUp, Recycle, Truck, Sparkles, Target,
  CheckCircle2, ArrowRight, Crown, Medal, Star, Flame, BarChart3,
} from "lucide-react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  AreaChart, Area, Legend,
} from "recharts";
import { analyticsApi, challengeApi } from "../services/api";
import { Badge, Card, ErrorAlert, Loading, StatCard, SuccessAlert } from "../components/common/UI";

/* ─────────────────────────  DESIGN TOKENS  ───────────────────────── */

const C = {
  forest: "#143A2B",
  forestDeep: "#0E2A1F",
  paper: "#F4F1E8",
  lime: "#D6F27A",
  mid: "#3E8E63",
  ink: "#143A2B",
  muted: "#6B776E",
  line: "#1E2A22",
};

const CHART_COLORS = ["#3E8E63", "#D6F27A", "#143A2B", "#7BAF8E", "#A8C97F", "#0E2A1F"];

const EASE = [0.22, 1, 0.36, 1];

/* ─────────────────────────  MOTION PRIMITIVES  ───────────────────────── */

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
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Counter({ to, duration = 1.6, suffix = "", prefix = "" }) {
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

  return <span ref={ref}>{prefix}{val}{suffix}</span>;
}

/* ─────────────────────────  SHARED UI  ───────────────────────── */

function PageHeader({ eyebrow, title, subtitle, accent, right }) {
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

function StyledStat({ label, value, suffix = "", icon: Icon, delay = 0 }) {
  return (
    <Reveal delay={delay}>
      <motion.div
        whileHover={{ y: -6 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="group relative overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white p-6 transition-shadow hover:shadow-2xl hover:shadow-[#143A2B]/10"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#D6F27A]/20 blur-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        <div className="relative flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B776E]">{label}</p>
            <p className="mt-3 font-display text-4xl font-bold tracking-tight text-[#143A2B]">
              <Counter to={value} suffix={suffix} />
            </p>
          </div>
          {Icon && (
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
              <Icon className="h-5 w-5" />
            </span>
          )}
        </div>
      </motion.div>
    </Reveal>
  );
}

function ChartCard({ title, subtitle, children, delay = 0, right }) {
  return (
    <Reveal delay={delay}>
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
        className="h-full rounded-[24px] border border-[#1E2A22]/10 bg-white p-6 transition-shadow hover:shadow-2xl hover:shadow-[#143A2B]/10"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-[#6B776E]">{subtitle}</p>}
          </div>
          {right}
        </div>
        {children}
      </motion.div>
    </Reveal>
  );
}

/* Custom recharts tooltip matching the design system */
function EcoTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[#1E2A22]/10 bg-white/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      {label && <p className="mb-1 font-semibold text-[#143A2B]">{label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-[#4E5A51]">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />
          <span className="capitalize">{p.name || p.dataKey}:</span>
          <span className="font-semibold text-[#143A2B]">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

/* ─────────────────────────  ANALYTICS PAGE  ───────────────────────── */

export function AnalyticsPage() {
  const [overview, setOverview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [activity, setActivity] = useState({ daily: [], monthly: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([analyticsApi.overview(), analyticsApi.categories(), analyticsApi.activity()])
      .then(([ov, cat, act]) => {
        setOverview(ov.data);
        setCategories(cat.data.by_category || []);
        setActivity(act.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading label="Computing Pandas analytics..." />;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Analytics"
        title="Environmental Activity"
        accent="Analytics"
        subtitle={overview?.data_note}
        right={
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1E2A22]/10 bg-white px-4 py-2 text-xs font-semibold text-[#143A2B]">
            <BarChart3 className="h-3.5 w-3.5 text-[#3E8E63]" /> Live from backend
          </div>
        }
      />

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StyledStat label="Total Scans" value={overview?.total_scans ?? 0} icon={Sparkles} delay={0} />
        <StyledStat label="Recyclable Rate" value={overview?.recyclable_rate_percent ?? 0} suffix="%" icon={Recycle} delay={0.06} />
        <StyledStat label="Pickup Requests" value={overview?.pickup_requests?.total ?? 0} icon={Truck} delay={0.12} />
        <StyledStat label="Challenges Completed" value={overview?.eco_challenges?.completed ?? 0} icon={Target} delay={0.18} />
      </div>

      {/* Row 1: Pie + Bar */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Category Distribution"
          subtitle="Scans grouped by material category"
          delay={0.05}
          right={
            <span className="rounded-full bg-[#F4F1E8] px-3 py-1 text-[11px] font-semibold text-[#143A2B]">
              {categories.length} categories
            </span>
          }
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categories}
                  dataKey="count"
                  nameKey="category"
                  outerRadius={90}
                  innerRadius={55}
                  paddingAngle={3}
                  animationDuration={900}
                  animationEasing="ease-out"
                >
                  {categories.map((e, i) => (
                    <Cell key={e.category_slug} fill={CHART_COLORS[i % CHART_COLORS.length]} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<EcoTooltip />} />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ fontSize: 11, color: "#4E5A51" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Daily Activity"
          subtitle="Scans, pickups, and reports over time"
          delay={0.1}
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activity.daily} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E1D3" vertical={false} />
                <XAxis dataKey="date" hide />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#6B776E" }} />
                <Tooltip content={<EcoTooltip />} cursor={{ fill: "#F4F1E8" }} />
                <Bar dataKey="scans" fill="#143A2B" radius={[6, 6, 0, 0]} animationDuration={800} />
                <Bar dataKey="pickups" fill="#3E8E63" radius={[6, 6, 0, 0]} animationDuration={800} />
                <Bar dataKey="reports" fill="#D6F27A" radius={[6, 6, 0, 0]} animationDuration={800} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 2: Line trend (full width) */}
      <ChartCard
        title="Monthly Scan Trend"
        subtitle="Longitudinal scan volume across months"
        delay={0.15}
      >
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activity.monthly}>
              <defs>
                <linearGradient id="scanGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3E8E63" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#3E8E63" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6E1D3" vertical={false} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#6B776E" }} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#6B776E" }} />
              <Tooltip content={<EcoTooltip />} />
              <Area
                type="monotone"
                dataKey="scans"
                stroke="#143A2B"
                strokeWidth={2.5}
                fill="url(#scanGradient)"
                dot={{ fill: "#D6F27A", stroke: "#143A2B", strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, fill: "#D6F27A", stroke: "#143A2B", strokeWidth: 2 }}
                animationDuration={1200}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
}

/* ─────────────────────────  CHALLENGES PAGE  ───────────────────────── */

function ChallengeCard({ challenge: c, userProgress: uc, onJoin, onProgress, idx }) {
  const pct = uc ? Math.min(100, Math.round((uc.progress_count / c.target_count) * 100)) : 0;
  const completed = uc?.status === "completed";
  const isScanVerified = c.verification_mode === "scan_verified";

  return (
    <Reveal delay={idx * 0.06}>
      <motion.div
        whileHover={{ y: -6 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="group relative h-full overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white p-6 transition-shadow hover:shadow-2xl hover:shadow-[#143A2B]/10"
      >
        {completed && (
          <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#D6F27A]/30 blur-3xl" />
        )}

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${
              isScanVerified ? "bg-[#143A2B] text-[#D6F27A]" : "bg-[#F4F1E8] text-[#3E8E63]"
            }`}>
              {isScanVerified ? <Sparkles className="h-5 w-5" /> : <Star className="h-5 w-5" />}
            </span>
            <div>
              <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">{c.title}</h3>
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                {c.frequency} • Target {c.target_count} • {c.points} pts
              </p>
            </div>
          </div>
          <Badge
            value={isScanVerified ? "high" : "medium"}
            label={c.verification_mode}
          />
        </div>

        <p className="relative mt-4 text-sm leading-relaxed text-[#4E5A51]">{c.description}</p>

        {uc ? (
          <div className="relative mt-5 space-y-3">
            {/* Progress bar */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#143A2B]">
                  {uc.progress_count} / {c.target_count}
                </span>
                <span className={`font-semibold ${completed ? "text-[#3E8E63]" : "text-[#6B776E]"}`}>
                  {completed ? "Completed" : `${pct}%`}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#F4F1E8]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.9, ease: EASE, delay: 0.2 }}
                  className={`h-full rounded-full ${completed ? "bg-gradient-to-r from-[#3E8E63] to-[#D6F27A]" : "bg-[#143A2B]"}`}
                />
              </div>
            </div>

            {!completed && (
              <button
                onClick={() => onProgress(c.id)}
                className="group/btn inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#143A2B] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0E2A1F] hover:shadow-lg hover:shadow-[#143A2B]/20"
              >
                Log Progress <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5" />
              </button>
            )}

            {completed && (
              <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#E3F1E6] px-3 py-2 text-xs font-semibold text-[#143A2B]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Challenge Complete
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => onJoin(c.id)}
            className="group/btn relative mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#143A2B]/15 bg-[#F4F1E8] px-3 py-2 text-xs font-semibold text-[#143A2B] transition hover:border-[#143A2B] hover:bg-white"
          >
            Join Challenge <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5" />
          </button>
        )}
      </motion.div>
    </Reveal>
  );
}

export function ChallengesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = () => {
    challengeApi.list().then((res) => setData(res.data)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const join = async (id) => {
    setError("");
    await challengeApi.join(id);
    setSuccess("Enrolled in challenge.");
    load();
  };

  const progress = async (id) => {
    setError("");
    setSuccess("");
    try {
      const res = await challengeApi.progress(id, 1);
      setSuccess(res.data.newly_completed ? "Challenge completed! Points awarded." : "Progress updated.");
      load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not record progress.");
    }
  };

  if (loading) return <Loading label="Loading eco challenges..." />;

  const myRank = (data?.leaderboard || []).findIndex(
    (u) => u.user__username === data?.username
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Challenges"
        title="Eco Challenges &"
        accent="Achievements"
        subtitle="Scan-verified challenges require real AI scans; self-reported habits are clearly labeled."
        right={
          <motion.div
            whileHover={{ scale: 1.04 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            className="relative overflow-hidden rounded-2xl bg-[#143A2B] px-5 py-3 text-white shadow-lg shadow-[#143A2B]/25"
          >
            <div className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full bg-[#D6F27A]/25 blur-2xl" />
            <div className="relative flex items-center gap-3">
              <Flame className="h-5 w-5 text-[#D6F27A]" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#D6F27A]/80">My Points</p>
                <p className="font-display text-2xl font-bold leading-none">
                  <Counter to={data?.my_points ?? 0} />
                </p>
              </div>
            </div>
          </motion.div>
        }
      />

      <ErrorAlert message={error} />
      <SuccessAlert message={success} />

      {/* Challenges grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {(data?.challenges || []).map((c, idx) => (
          <ChallengeCard
            key={c.id}
            challenge={c}
            userProgress={data.my_progress?.[c.id]}
            onJoin={join}
            onProgress={progress}
            idx={idx}
          />
        ))}
      </div>

      {/* Badges + Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Badges */}
        <Reveal delay={0.05}>
          <div className="h-full rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">Earned Badges</h3>
                <p className="mt-0.5 text-xs text-[#6B776E]">Unlocked through real scans and challenges</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
                <Award className="h-5 w-5" />
              </span>
            </div>

            <div className="space-y-2.5">
              {(data?.my_achievements || []).map((b, i) => (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + i * 0.08, duration: 0.5, ease: EASE }}
                  whileHover={{ x: 4 }}
                  className="group flex items-center gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-3.5 transition-colors hover:border-[#3E8E63]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A] transition-transform duration-300 group-hover:scale-110">
                    <Medal className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#143A2B]">{b.title}</p>
                    <p className="truncate text-xs text-[#6B776E]">{b.description}</p>
                  </div>
                </motion.div>
              ))}

              {!(data?.my_achievements || []).length && (
                <div className="rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] p-6 text-center">
                  <Award className="mx-auto h-8 w-8 text-[#6B776E]/50" />
                  <p className="mt-2 text-sm font-semibold text-[#143A2B]">No badges yet</p>
                  <p className="mt-1 text-xs text-[#6B776E]">
                    Complete scans and challenges to unlock badges.
                  </p>
                </div>
              )}
            </div>
          </div>
        </Reveal>

        {/* Leaderboard */}
        <Reveal delay={0.1}>
          <div className="h-full rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">Community Leaderboard</h3>
                <p className="mt-0.5 text-xs text-[#6B776E]">Top contributors ranked by eco points</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#D6F27A] text-[#143A2B]">
                <Trophy className="h-5 w-5" />
              </span>
            </div>

            <div className="space-y-2">
              {(data?.leaderboard || []).map((u, idx) => {
                const isTop3 = idx < 3;
                const isYou = u.user__username === data?.username;
                return (
                  <motion.div
                    key={u.user__username}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + idx * 0.06, duration: 0.5, ease: EASE }}
                    whileHover={{ x: 4 }}
                    className={`flex items-center justify-between rounded-2xl border p-3 transition-colors ${
                      isTop3
                        ? "border-[#3E8E63]/20 bg-gradient-to-r from-[#E3F1E6] to-[#F4F1E8]"
                        : "border-[#1E2A22]/10 bg-[#F4F1E8]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-bold text-sm ${
                        idx === 0
                          ? "bg-[#D6F27A] text-[#143A2B]"
                          : idx === 1
                          ? "bg-[#143A2B] text-[#D6F27A]"
                          : idx === 2
                          ? "bg-[#3E8E63] text-white"
                          : "bg-white text-[#6B776E]"
                      }`}>
                        {idx === 0 ? <Crown className="h-4 w-4" /> : `#${idx + 1}`}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#143A2B]">
                          {u.user__username}
                          {isYou && (
                            <span className="ml-2 rounded-full bg-[#3E8E63] px-2 py-0.5 text-[10px] font-semibold text-white">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[#6B776E]">Rank #{idx + 1}</p>
                      </div>
                    </div>
                    <span className="font-display text-sm font-bold text-[#3E8E63]">
                      <Counter to={u.points} /> pts
                    </span>
                  </motion.div>
                );
              })}

              {!(data?.leaderboard || []).length && (
                <div className="rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] p-6 text-center">
                  <Trophy className="mx-auto h-8 w-8 text-[#6B776E]/50" />
                  <p className="mt-2 text-sm font-semibold text-[#143A2B]">No rankings yet</p>
                  <p className="mt-1 text-xs text-[#6B776E]">Be the first to earn eco points.</p>
                </div>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}