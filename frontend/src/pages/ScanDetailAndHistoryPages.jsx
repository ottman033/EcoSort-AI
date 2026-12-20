import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Camera, Trash2, Truck, Sparkles, Recycle, Trash,
  ShieldCheck, Info, Clock, ChevronRight, ArrowRight, AlertTriangle,
  Package, ScanLine, Leaf, Layers, FileText, Search,
} from "lucide-react";
import { scanApi } from "../services/api";
import { Badge, EmptyState, Loading } from "../components/common/UI";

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

/* ─────────────────────────  SCAN HISTORY PAGE  ───────────────────────── */

export function ScanHistoryPage() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    scanApi.list().then(({ data }) => setScans(data.results || [])).finally(() => setLoading(false));
  }, []);

  const remove = async (id) => {
    setDeleting(id);
    try {
      await scanApi.remove(id);
      setScans((prev) => prev.filter((s) => s.id !== id));
    } finally {
      setDeleting(null);
    }
  };

  if (loading) return <Loading label="Loading scan history..." />;

  const filtered = scans.filter((s) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (s.result?.detected_object || "").toLowerCase().includes(q) ||
      (s.result?.effective_category_name || "").toLowerCase().includes(q) ||
      (s.result?.main_material || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <PageHero
        eyebrow="Personal Records"
        title="Scan"
        accent="History"
        subtitle="Inspect or permanently delete your uploaded waste scan records and stored images."
        right={
          <motion.div
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
          >
            <Link
              to="/scanner"
              className="group inline-flex items-center gap-1.5 rounded-xl bg-[#143A2B] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] hover:shadow-xl"
            >
              <Camera className="h-4 w-4 text-[#D6F27A] transition-transform group-hover:rotate-6" />
              New Scan
            </Link>
          </motion.div>
        }
      />

      {scans.length ? (
        <>
          {/* Search + count */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
            className="flex flex-wrap items-center gap-3 rounded-[24px] border border-[#1E2A22]/10 bg-white p-4 shadow-lg shadow-[#143A2B]/5"
          >
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by object, category, or material..."
                className="w-full rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] py-2.5 pl-10 pr-3 text-sm text-[#143A2B] placeholder:text-[#6B776E]/70 outline-none transition focus:border-[#3E8E63] focus:ring-4 focus:ring-[#3E8E63]/10"
              />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3.5 py-1.5 text-[11px] font-bold text-[#143A2B]">
              {filtered.length} {filtered.length === 1 ? "result" : "results"}
            </span>
          </motion.div>

          {/* Scans list */}
          <div className="rounded-[28px] border border-[#1E2A22]/10 bg-white p-3 sm:p-4">
            <AnimatePresence mode="popLayout">
              {filtered.map((s, i) => (
                <motion.div
                  key={s.id}
                  layout
                  initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, x: -30, height: 0, marginBottom: 0 }}
                  transition={{ duration: 0.45, ease: EASE, delay: i * 0.03 }}
                  className="group relative"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-transparent p-3.5 transition-colors hover:border-[#1E2A22]/10 hover:bg-[#F4F1E8]">
                    {/* Left: image + info */}
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      {s.image ? (
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8]">
                          <img
                            src={s.image}
                            alt=""
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                        </div>
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#F4F1E8]">
                          <Package className="h-6 w-6 text-[#6B776E]" />
                        </div>
                      )}

                      <div className="min-w-0">
                        <Link
                          to={`/scans/${s.id}`}
                          className="group/link inline-flex items-center gap-1.5 font-display text-base font-bold text-[#143A2B] transition hover:text-[#3E8E63]"
                        >
                          <span className="truncate">
                            {s.result?.detected_object || `Scan #${s.id}`}
                          </span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-[#6B776E] transition-transform group-hover/link:translate-x-0.5 group-hover/link:text-[#3E8E63]" />
                        </Link>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B776E]">
                          <span className="inline-flex items-center gap-1">
                            <Layers className="h-3 w-3 text-[#3E8E63]" />
                            {s.result?.effective_category_name || "Unclassified"}
                          </span>
                          <span className="text-[#1E2A22]/20">•</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(s.created_at).toLocaleString()}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Right: actions */}
                    <div className="flex items-center gap-2.5">
                      <Badge value={s.result?.confidence_tier || s.status} />
                      <motion.button
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.92 }}
                        transition={{ type: "spring", stiffness: 400, damping: 18 }}
                        onClick={() => remove(s.id)}
                        disabled={deleting === s.id}
                        title="Delete scan"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-white text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        {deleting === s.id ? (
                          <motion.span
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="inline-block h-3.5 w-3.5 rounded-full border-2 border-red-300 border-t-red-700"
                          />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {!filtered.length && (
              <div className="rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] p-8 text-center m-3">
                <Search className="mx-auto h-8 w-8 text-[#6B776E]/50" />
                <p className="mt-2 text-sm font-semibold text-[#143A2B]">No matches</p>
                <p className="mt-1 text-xs text-[#6B776E]">
                  Try a different search term or clear the filter.
                </p>
              </div>
            )}
          </div>
        </>
      ) : (
        <EmptyState
          icon={Camera}
          title="No scans in your history"
          description="Uploaded scans appear here and can be deleted at any time."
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
    </div>
  );
}

/* ─────────────────────────  SCAN DETAIL PAGE  ───────────────────────── */

export function ScanDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [scan, setScan] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    scanApi.get(id).then(({ data }) => setScan(data));
  }, [id]);

  const remove = async () => {
    setDeleting(true);
    try {
      await scanApi.remove(scan.id);
      navigate("/history");
    } finally {
      setDeleting(false);
    }
  };

  if (!scan) return <Loading label="Loading scan details..." />;
  const r = scan.result;
  const confPct = r ? Math.round(r.confidence_score * 100) : 0;
  const confTier = r?.confidence_tier || "unknown";

  return (
    <div className="space-y-6">
      {/* ── Top bar ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <motion.div initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: EASE }}>
          <Link
            to="/history"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#3E8E63] transition hover:text-[#143A2B]"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            Back to History
          </Link>
        </motion.div>

        <motion.button
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={remove}
          disabled={deleting}
          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
        >
          {deleting ? (
            <>
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="inline-block h-3.5 w-3.5 rounded-full border-2 border-red-300 border-t-red-700"
              />
              Deleting...
            </>
          ) : (
            <>
              <Trash2 className="h-3.5 w-3.5" /> Delete Scan
            </>
          )}
        </motion.button>
      </div>

      {/* ── Hero header ── */}
      <motion.div
        initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.7, ease: EASE }}
        className="relative overflow-hidden rounded-[28px] bg-[#143A2B] p-7 text-white shadow-xl shadow-[#143A2B]/20 sm:p-10"
      >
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
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D6F27A]">
              Scan Result
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold leading-[1.05] tracking-[-0.02em] sm:text-4xl">
              {r?.detected_object || `Scan #${scan.id}`}
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[#C5D4CA]">
              <Sparkles className="h-4 w-4 text-[#D6F27A]" />
              Model: <span className="font-semibold text-white">{r?.model_name || "N/A"}</span>
              {r?.effective_category_name && (
                <>
                  <span className="text-white/20">•</span>
                  <Layers className="h-4 w-4 text-[#D6F27A]" />
                  {r.effective_category_name}
                </>
              )}
            </p>
          </div>

          {r && (
            <div className="flex flex-col items-end gap-2">
              <Badge value={confTier} />
              <span className="text-[11px] font-medium text-[#C5D4CA]/70">
                {new Date(scan.created_at).toLocaleDateString()}
              </span>
            </div>
          )}
        </div>
      </motion.div>

      {/* ── Split: Image + Details ── */}
      {r && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Image + Confidence */}
          <div className="space-y-6 lg:col-span-5">
            {/* Image */}
            {scan.image && (
              <Reveal>
                <div className="overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white p-4">
                  <div className="overflow-hidden rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8]">
                    <img
                      src={scan.image}
                      alt="Waste scan"
                      className="max-h-[420px] w-full object-contain"
                    />
                  </div>
                </div>
              </Reveal>
            )}

            {/* Confidence */}
            <Reveal delay={0.05}>
              <div className="rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                      Confidence
                    </p>
                    <p className="mt-1 font-display text-4xl font-bold text-[#143A2B]">
                      {confPct}%
                    </p>
                  </div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                </div>

                {/* Confidence bar */}
                <div className="h-2 overflow-hidden rounded-full bg-[#F4F1E8]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${confPct}%` }}
                    transition={{ duration: 1.2, ease: EASE, delay: 0.3 }}
                    className={`h-full rounded-full ${
                      confTier === "high"
                        ? "bg-gradient-to-r from-[#143A2B] to-[#3E8E63]"
                        : confTier === "medium"
                        ? "bg-gradient-to-r from-[#8A5A10] to-[#F5C97A]"
                        : "bg-gradient-to-r from-[#9B2C2C] to-[#F2C6C6]"
                    }`}
                  />
                </div>

                <p className="mt-3 text-xs text-[#6B776E]">
                  Tier: <span className="font-semibold text-[#143A2B] capitalize">{confTier}</span>
                </p>
              </div>
            </Reveal>
          </div>

          {/* Details */}
          <div className="space-y-6 lg:col-span-7">
            {/* Material + Category */}
            <Reveal delay={0.05}>
              <div className="rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
                <div className="mb-4">
                  <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">
                    Classification
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B776E]">
                    What the AI detected in your scan
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A]">
                      <Recycle className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                        Material
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#143A2B]">
                        {r.main_material || "—"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A]">
                      <Layers className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                        Category
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#143A2B]">
                        {r.effective_category_name || "—"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Sorting + Disposal */}
            <Reveal delay={0.1}>
              <div className="rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
                <div className="mb-4">
                  <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">
                    How to Sort & Dispose
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B776E]">
                    Practical steps for proper handling
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-start gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3E8E63] text-white">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                        Sorting Instructions
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[#4E5A51]">
                        {r.sorting_instructions || "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3E8E63] text-white">
                      <Trash className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                        Disposal Recommendations
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[#4E5A51]">
                        {r.disposal_recommendations || "—"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Environmental info */}
            {r.environmental_information && (
              <Reveal delay={0.15}>
                <div className="relative overflow-hidden rounded-[24px] border border-[#3E8E63]/25 bg-[#EFF6F0] p-6">
                  <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#D6F27A]/40 blur-3xl" />
                  <div className="relative flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A]">
                      <Leaf className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#3E8E63]">
                        Environmental Info
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#4E5A51]">
                        {r.environmental_information}
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            )}

            {/* Uncertainty message */}
            {r.uncertainty_message && (
              <Reveal delay={0.2}>
                <div className="relative overflow-hidden rounded-[24px] border border-[#E5D4A1] bg-gradient-to-br from-[#FDF8E8] to-[#F8F1DC] p-5">
                  <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#F5C97A]/20 blur-2xl" />
                  <div className="relative flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7B5D12] text-[#F5C97A]">
                      <AlertTriangle className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#7B5D12]">
                        Uncertainty Notice
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#7B5D12]">
                        {r.uncertainty_message}
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            )}

            {/* CTA */}
            <Reveal delay={0.25}>
              <motion.div
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
              >
                <Link
                  to={`/pickups?category=${r.effective_category}&scan=${scan.id}`}
                  className="group flex items-center justify-between gap-4 rounded-[24px] bg-[#143A2B] p-5 text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] hover:shadow-xl"
                >
                  <div className="flex items-center gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#D6F27A] text-[#143A2B] transition-transform group-hover:rotate-6 group-hover:scale-110">
                      <Truck className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-display text-base font-bold">Request Pickup</p>
                      <p className="mt-0.5 text-xs text-[#C5D4CA]">
                        Schedule collection for this item
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-[#D6F27A] transition-transform group-hover:translate-x-1" />
                </Link>
              </motion.div>
            </Reveal>
          </div>
        </div>
      )}
    </div>
  );
}