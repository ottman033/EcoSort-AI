import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle, ArrowLeft, Compass, MapPin, Plus, Filter,
  Map as MapIcon, List, Columns, Search, Clock, CheckCircle2,
  Send, Layers, ShieldCheck, Navigation, Info, Activity,
  ArrowRight, X, Image as ImageIcon, Target, TrendingUp,
  FileText, UserCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { reportApi, schemaApi } from "../services/api";
import {
  Badge, DemoBadge, EmptyState, ErrorAlert, Loading, SchemaForm, SuccessAlert,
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

const STATUS_META = {
  submitted: { color: "#3E8E63", bg: "#EFF6F0", label: "Submitted" },
  assigned: { color: "#0E4A6A", bg: "#E8F1F5", label: "Assigned" },
  in_progress: { color: "#8A5A10", bg: "#FEF6E6", label: "In Progress" },
  resolved: { color: "#143A2B", bg: "#D6F27A", label: "Resolved" },
  rejected_duplicate: { color: "#9B2C2C", bg: "#FCECEC", label: "Duplicate" },
};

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

/* ─────────────────────────  HOTSPOT MAP  ───────────────────────── */

function HotspotCoordinatePlot({ markers = [] }) {
  const pts = markers.filter((m) => m.latitude != null && m.longitude != null);

  if (!pts.length) {
    return (
      <div className="flex h-72 flex-col items-center justify-center gap-3 rounded-[24px] border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
          <MapPin className="h-6 w-6" />
        </span>
        <p className="text-sm font-semibold text-[#143A2B]">No geolocated markers</p>
        <p className="max-w-xs text-xs text-[#6B776E]">
          No markers match the current filters. Try clearing the city or status filter.
        </p>
      </div>
    );
  }

  const lats = pts.map((p) => p.latitude);
  const lngs = pts.map((p) => p.longitude);
  const minLat = Math.min(...lats) - 0.15;
  const maxLat = Math.max(...lats) + 0.15;
  const minLng = Math.min(...lngs) - 0.15;
  const maxLng = Math.max(...lngs) + 0.15;

  return (
    <div className="relative h-80 overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-gradient-to-br from-[#EFF6F0] to-[#F4F1E8]">
      <svg viewBox="0 0 600 300" className="h-full w-full">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#C5D4CA" strokeWidth="1" />
          </pattern>
          <radialGradient id="map-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#D6F27A" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#D6F27A" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="600" height="300" fill="url(#grid)" />
        <rect width="600" height="300" fill="url(#map-glow)" />

        {pts.map((p, i) => {
          const x = ((p.longitude - minLng) / Math.max(0.01, maxLng - minLng)) * 520 + 40;
          const y = 260 - ((p.latitude - minLat) / Math.max(0.01, maxLat - minLat)) * 200;
          const isHigh = p.priority_score >= 45;
          const fill = isHigh ? "#9B2C2C" : "#143A2B";

          return (
            <g key={p.id}>
              {/* Pulse ring for high priority */}
              {isHigh && (
                <motion.circle
                  cx={x}
                  cy={y}
                  r={12}
                  fill="#9B2C2C"
                  opacity="0.3"
                  animate={{ r: [12, 22, 12], opacity: [0.3, 0, 0.3] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: i * 0.2 }}
                />
              )}
              <circle cx={x} cy={y} r={isHigh ? 10 : 7} fill={fill} stroke="#FFFFFF" strokeWidth="2.5" opacity="0.95" />
              <text
                x={x + 14}
                y={y + 4}
                fontSize="11"
                fill="#143A2B"
                fontWeight="700"
                style={{ pointerEvents: "none" }}
              >
                #{p.id} {p.area_name || p.city}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 flex gap-3 rounded-full border border-[#1E2A22]/10 bg-white/95 px-3 py-1.5 text-[11px] font-medium backdrop-blur">
        <span className="flex items-center gap-1.5 text-[#143A2B]">
          <span className="h-2.5 w-2.5 rounded-full bg-[#143A2B]" /> Normal
        </span>
        <span className="flex items-center gap-1.5 text-[#9B2C2C]">
          <span className="h-2.5 w-2.5 rounded-full bg-[#9B2C2C]" /> High Priority
        </span>
      </div>

      {/* Count badge */}
      <div className="absolute right-3 top-3 rounded-full border border-[#1E2A22]/10 bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#143A2B] backdrop-blur">
        {pts.length} {pts.length === 1 ? "marker" : "markers"}
      </div>

      {/* Privacy note */}
      <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full border border-[#1E2A22]/10 bg-white/95 px-3 py-1.5 text-[10px] font-medium text-[#6B776E] backdrop-blur">
        <ShieldCheck className="h-3 w-3 text-[#3E8E63]" />
        ~1.1 km privacy grid
      </span>
    </div>
  );
}

/* ─────────────────────────  REPORTS MAP PAGE  ───────────────────────── */

export function ReportsMapPage() {
  const { isAdmin } = useAuth();
  const [reports, setReports] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [markers, setMarkers] = useState([]);
  const [city, setCity] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [viewMode, setViewMode] = useState("split");
  const [loading, setLoading] = useState(true);
  const [busyReport, setBusyReport] = useState(null);

  const load = () => {
    setLoading(true);
    Promise.all([
      reportApi.list({ city, status: statusFilter }),
      reportApi.map({ city, status: statusFilter }),
    ])
      .then(([r, m]) => {
        setReports(r.data.results || []);
        setHotspots(m.data.hotspots || []);
        setMarkers(m.data.markers || []);
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const assign = async (id) => {
    setBusyReport(id);
    try { await reportApi.assign(id); load(); } finally { setBusyReport(null); }
  };

  const updateStatus = async (id, status, extra = {}) => {
    setBusyReport(id);
    try { await reportApi.updateStatus(id, { status, ...extra }); load(); } finally { setBusyReport(null); }
  };

  if (loading) return <Loading label="Loading environmental problem reports..." />;

  return (
    <div className="space-y-8">
      <PageHero
        eyebrow="Civic Reporting"
        title="Environmental Problem"
        accent="Reports"
        subtitle="Track illegal dumping, overflowing public bins, and neighborhood hotspots with explainable priority scores."
        right={
          <motion.div
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
          >
            <Link
              to="/reports/new"
              className="group inline-flex items-center gap-1.5 rounded-xl bg-[#143A2B] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] hover:shadow-xl"
            >
              <Plus className="h-4 w-4 text-[#D6F27A] transition-transform group-hover:rotate-90" />
              Submit Report
            </Link>
          </motion.div>
        }
      />

      {/* ── Filter + View mode bar ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
        className="rounded-[24px] border border-[#1E2A22]/10 bg-white p-4 shadow-lg shadow-[#143A2B]/5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Filter by city..."
                className={`${INPUT} py-2.5 pl-10 pr-3`}
              />
            </div>

            <div className="relative">
              <Filter className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`${INPUT} appearance-none py-2.5 pl-10 pr-8`}
              >
                <option value="">All statuses</option>
                <option value="submitted">Submitted</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#143A2B] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F]"
            >
              Apply Filters
            </motion.button>
          </div>

          {/* View mode switcher */}
          <div className="inline-flex rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-1">
            {[
              { key: "split", icon: Columns, label: "Split" },
              { key: "map", icon: MapIcon, label: "Map" },
              { key: "list", icon: List, label: "List" },
            ].map(({ key, icon: Icon, label }) => {
              const active = viewMode === key;
              return (
                <motion.button
                  key={key}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setViewMode(key)}
                  className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active ? "text-white" : "text-[#6B776E] hover:text-[#143A2B]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="active-view-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-lg bg-[#143A2B]"
                    />
                  )}
                  <Icon className="relative h-3.5 w-3.5" />
                  <span className="relative hidden sm:inline">{label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* ── Map + Hotspots ── */}
      <AnimatePresence mode="wait">
        {viewMode !== "list" && (
          <motion.div
            key="map-section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="grid gap-6 lg:grid-cols-12"
          >
            <Panel
              title="Privacy-Aware Map"
              subtitle="Public coordinates automatically rounded to protect residential privacy"
              className="lg:col-span-7"
              delay={0.05}
              action={
                <span className="rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-1 text-[11px] font-semibold text-[#143A2B]">
                  {markers.length} {markers.length === 1 ? "marker" : "markers"}
                </span>
              }
            >
              <HotspotCoordinatePlot markers={markers} />
            </Panel>

            <Panel
              title="Aggregated Area Hotspots"
              subtitle="Calculated from non-duplicate reports"
              className="lg:col-span-5"
              delay={0.1}
              action={
                <span className="rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-1 text-[11px] font-semibold text-[#143A2B]">
                  {hotspots.length} {hotspots.length === 1 ? "area" : "areas"}
                </span>
              }
            >
              {hotspots.length ? (
                <div className="space-y-2.5">
                  {hotspots.map((h, i) => (
                    <motion.div
                      key={`${h.city}-${h.area_name}`}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05, duration: 0.4, ease: EASE }}
                      whileHover={{ x: 4 }}
                      className="group flex items-center justify-between gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-3.5 transition-colors hover:border-[#3E8E63]"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A] transition-transform duration-300 group-hover:scale-110">
                          <MapPin className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-bold text-[#143A2B]">
                            {h.area_name}, {h.city}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#6B776E]">
                            Total: {h.report_count} • Avg priority: {h.avg_priority}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                        {h.open_count} open
                      </span>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] p-8 text-center">
                  <MapPin className="mx-auto h-8 w-8 text-[#6B776E]/50" />
                  <p className="mt-2 text-sm font-semibold text-[#143A2B]">No hotspots</p>
                  <p className="mt-1 text-xs text-[#6B776E]">No hotspots found for this filter.</p>
                </div>
              )}
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Reports List ── */}
      <AnimatePresence mode="wait">
        {viewMode !== "map" && (
          <motion.div
            key="list-section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <Panel
              title={`Reported Issues`}
              subtitle={`${reports.length} ${reports.length === 1 ? "report" : "reports"} found`}
              delay={0.15}
              action={
                <span className="rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-1 text-[11px] font-semibold text-[#143A2B]">
                  {reports.length}
                </span>
              }
            >
              {reports.length ? (
                <div className="space-y-3">
                  {reports.map((r, i) => {
                    const meta = STATUS_META[r.status] || { color: "#143A2B", bg: "#E3F1E6" };
                    const isHigh = r.priority_score >= 45;
                    return (
                      <motion.div
                        key={r.id}
                        initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        transition={{ delay: i * 0.04, duration: 0.5, ease: EASE }}
                        whileHover={{ y: -3 }}
                        className="group relative overflow-hidden rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-5 transition-colors hover:border-[#3E8E63] hover:bg-white"
                      >
                        {isHigh && (
                          <div className="pointer-events-none absolute -right-8 -top-8 h-20 w-20 rounded-full bg-red-200/40 blur-2xl" />
                        )}

                        <div className="relative">
                          {/* Header */}
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110"
                                style={{ backgroundColor: meta.bg, color: meta.color }}
                              >
                                <AlertTriangle className="h-4 w-4" />
                              </span>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-display text-base font-bold text-[#143A2B]">
                                    #{r.id} {r.title}
                                  </span>
                                  <DemoBadge show={r.is_demo_data} />
                                  {r.suspected_duplicate_of && (
                                    <Badge value="rejected_duplicate" label={`Suspected dup of #${r.suspected_duplicate_of}`} />
                                  )}
                                </div>
                                <p className="mt-0.5 text-[11px] text-[#6B776E]">
                                  {r.report_type.replaceAll("_", " ")} • {r.area_name || r.city}, {r.city}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                  isHigh
                                    ? "border border-red-200 bg-red-50 text-red-700"
                                    : "border border-[#1E2A22]/10 bg-white text-[#143A2B]"
                                }`}
                              >
                                <Target className="h-3 w-3" />
                                Priority {r.priority_score}
                              </span>
                              <Badge value={r.status} />
                            </div>
                          </div>

                          {/* Description */}
                          <p className="mt-3 text-sm leading-relaxed text-[#4E5A51]">{r.description}</p>

                          {/* Meta */}
                          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#1E2A22]/5 pt-3 text-[11px] text-[#6B776E]">
                            <span className="flex items-center gap-1">
                              <Activity className="h-3 w-3 text-[#3E8E63]" />
                              Urgency: <span className="font-semibold text-[#143A2B] capitalize">{r.urgency}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-[#3E8E63]" />
                              {r.area_name || r.city}, {r.city}
                            </span>
                          </div>

                          {/* Admin actions */}
                          {isAdmin && r.status !== "resolved" && r.status !== "rejected_duplicate" && (
                            <motion.div
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.4, ease: EASE, delay: 0.1 }}
                              className="mt-4 flex flex-wrap gap-2"
                            >
                              {r.status === "submitted" && (
                                <motion.button
                                  whileHover={{ scale: 1.04 }}
                                  whileTap={{ scale: 0.96 }}
                                  onClick={() => assign(r.id)}
                                  disabled={busyReport === r.id}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E2A22]/10 bg-white px-3.5 py-2 text-xs font-semibold text-[#143A2B] transition hover:border-[#3E8E63] disabled:opacity-50"
                                >
                                  <UserCheck className="h-3.5 w-3.5 text-[#3E8E63]" />
                                  Assign to Me
                                </motion.button>
                              )}
                              <motion.button
                                whileHover={{ scale: 1.04 }}
                                whileTap={{ scale: 0.96 }}
                                onClick={() => updateStatus(r.id, "in_progress")}
                                disabled={busyReport === r.id}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#8A5A10] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#6E460C] disabled:opacity-50"
                              >
                                <Clock className="h-3.5 w-3.5" />
                                In Progress
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.04 }}
                                whileTap={{ scale: 0.96 }}
                                onClick={() => updateStatus(r.id, "resolved", { resolution_notes: "Resolved via admin console" })}
                                disabled={busyReport === r.id}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#143A2B] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0E2A1F] disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#D6F27A]" />
                                Mark Resolved
                              </motion.button>
                            </motion.div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={AlertTriangle}
                  title="No reports match your filters"
                  description="Submit a report to notify environmental administrators of local waste issues."
                />
              )}
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────────  NEW REPORT PAGE  ───────────────────────── */

export function NewReportPage() {
  const [fields, setFields] = useState([]);
  const [form, setForm] = useState({
    report_type: "illegal_dumping",
    city: "Casablanca",
    urgency: "medium",
    location_consent: false,
    latitude: "",
    longitude: "",
  });
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);

  useEffect(() => {
    schemaApi.get().then(({ data }) => setFields(data.forms?.report || []));
  }, []);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setPhoto(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  };

  const captureGps = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not available in this browser.");
      return;
    }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          location_consent: true,
          latitude: pos.coords.latitude.toFixed(5),
          longitude: pos.coords.longitude.toFixed(5),
        }));
        setGpsBusy(false);
      },
      (err) => {
        setError(err.message || "Could not capture GPS location.");
        setGpsBusy(false);
      }
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => { if (v !== "") fd.append(k, v); });
    if (photo) fd.append("photo", photo);
    try {
      const { data } = await reportApi.create(fd);
      setSuccess(`Report #${data.id} submitted with explainable priority score ${data.priority_score}.`);
      setPhoto(null);
      setPhotoPreview(null);
    } catch (err) {
      setError(err.response?.data?.detail || "Submission failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Back link */}
      <motion.div initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        <Link
          to="/reports"
          className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#3E8E63] transition hover:text-[#143A2B]"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          Back to Reports
        </Link>
      </motion.div>

      {/* Main form card */}
      <motion.div
        initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.7, ease: EASE }}
        className="relative overflow-hidden rounded-[28px] border border-[#1E2A22]/10 bg-white p-6 sm:p-8"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#D6F27A]/25 blur-3xl" />

        <div className="relative">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">
                Civic Reporting
              </p>
              <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#143A2B] sm:text-3xl">
                Report Local <span className="italic font-serif text-[#3E8E63]">Waste Problem</span>
              </h1>
              <p className="mt-1.5 text-xs text-[#6B776E]">
                Upload evidence, set urgency, and optionally share GPS coordinates with consent
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
              <AlertTriangle className="h-5 w-5" />
            </span>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -8 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="mb-4"
              >
                <ErrorAlert message={error} onClose={() => setError("")} />
              </motion.div>
            )}
            {success && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -8 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="mb-4"
              >
                <SuccessAlert message={success} onClose={() => setSuccess("")} />
              </motion.div>
            )}
          </AnimatePresence>

          <SchemaForm
            fields={fields}
            values={form}
            onChange={setForm}
            onSubmit={submit}
            submitLabel="Submit Environmental Report"
            busy={busy}
          >
            {/* Evidence + GPS section */}
            <div className="space-y-3">
              {/* Photo */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                  Supporting Photo
                </label>
                {photoPreview ? (
                  <div className="relative overflow-hidden rounded-2xl border border-[#1E2A22]/10">
                    <img src={photoPreview} alt="Preview" className="h-40 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => { setPhoto(null); setPhotoPreview(null); }}
                      className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-xl bg-white/95 text-[#143A2B] shadow-lg backdrop-blur transition hover:bg-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] text-center transition hover:border-[#3E8E63] hover:bg-white">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A]">
                      <ImageIcon className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-semibold text-[#143A2B]">Click to upload</span>
                    <span className="text-[10px] text-[#6B776E]">JPEG, PNG or WebP</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* GPS capture */}
              <div className={`rounded-2xl border p-4 transition-colors ${
                form.location_consent
                  ? "border-[#3E8E63]/25 bg-[#EFF6F0]"
                  : "border-[#1E2A22]/10 bg-[#F4F1E8]"
              }`}>
                <div className="flex items-start gap-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    form.location_consent
                      ? "bg-[#143A2B] text-[#D6F27A]"
                      : "bg-white text-[#6B776E]"
                  }`}>
                    <Compass className="h-4 w-4" />
                  </span>
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#143A2B]">
                      GPS Location
                    </p>
                    {form.location_consent ? (
                      <motion.p
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-1 text-xs font-medium text-[#143A2B]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#3E8E63]" />
                          Captured: {form.latitude}, {form.longitude}
                        </span>
                      </motion.p>
                    ) : (
                      <p className="mt-1 text-xs text-[#6B776E]">
                        Optional — coordinates are only captured with your explicit consent and rounded for public display.
                      </p>
                    )}
                  </div>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={captureGps}
                    disabled={gpsBusy}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                      form.location_consent
                        ? "border border-[#1E2A22]/10 bg-white text-[#143A2B] hover:border-[#3E8E63]"
                        : "bg-[#143A2B] text-white hover:bg-[#0E2A1F]"
                    }`}
                  >
                    {gpsBusy ? (
                      <>
                        <motion.span
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          className="inline-block h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent"
                        />
                        Locating...
                      </>
                    ) : form.location_consent ? (
                      <>
                        <Navigation className="h-3.5 w-3.5 text-[#3E8E63]" />
                        Update GPS
                      </>
                    ) : (
                      <>
                        <Compass className="h-3.5 w-3.5 text-[#D6F27A]" />
                        Use GPS
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </div>
          </SchemaForm>

          {/* Privacy note */}
          <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#3E8E63]" />
            <p className="text-xs leading-relaxed text-[#4E5A51]">
              Public markers round your coordinates to ~1.1 km to protect residential addresses. Only administrators see raw precision.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}