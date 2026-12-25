import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle, Camera, CheckCircle2, Info, Recycle, ShieldAlert,
  Sparkles, Truck, Upload, X, Image as ImageIcon, MapPin,
  ArrowRight, FileText, Trash, ShieldCheck, Layers, Clock,
  ScanLine, RefreshCw, Flag,
} from "lucide-react";
import { recyclingApi, scanApi, apiBaseUrl } from "../services/api";
import { Badge, ErrorAlert, SuccessAlert } from "../components/common/UI";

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

/* ─────────────────────────  ANALYZING SKELETON  ───────────────────────── */

function AnalyzingState() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <motion.span
          animate={{ scale: [1, 1.2, 1], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]"
        >
          <ScanLine className="h-5 w-5" />
        </motion.span>
        <div>
          <p className="font-display text-base font-bold text-[#143A2B]">
            Analyzing with PyTorch CLIP
          </p>
          <p className="mt-0.5 text-xs text-[#6B776E]">
            OpenCV diagnostics + material classification…
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F1E8]">
        <motion.div
          initial={{ x: "-100%" }}
          animate={{ x: "100%" }}
          transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
          className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#3E8E63] to-transparent"
        />
      </div>

      {/* Skeleton cards */}
      <div className="space-y-3">
        {[
          { icon: Layers, label: "Detecting object & material" },
          { icon: ShieldCheck, label: "Checking contamination risks" },
          { icon: Recycle, label: "Looking up recycling guidance" },
        ].map(({ icon: Icon, label }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.25, duration: 0.4, ease: EASE }}
            className="flex items-center gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-3.5"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#3E8E63]">
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-xs font-medium text-[#4E5A51]">{label}</span>
            <motion.span
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.2 }}
              className="ml-auto text-[10px] font-bold uppercase tracking-[0.1em] text-[#6B776E]"
            >
              Running
            </motion.span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────  SCANNER PAGE  ───────────────────────── */

export default function ScannerPage() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [city, setCity] = useState("Casablanca");
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [scan, setScan] = useState(null);
  const [categories, setCategories] = useState([]);
  const [manualCategory, setManualCategory] = useState("");
  const [correcting, setCorrecting] = useState(false);

  useEffect(() => {
    recyclingApi.categories().then(({ data }) => setCategories(data)).catch(() => {});
  }, []);

  const onFileSelect = (selected) => {
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setScan(null);
    setError("");
    setSuccess("");
  };

  const clearFile = () => {
    setFile(null);
    setPreview("");
    setScan(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) onFileSelect(e.dataTransfer.files[0]);
  };

  const analyze = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    setSuccess("");
    const fd = new FormData();
    fd.append("image", file);
    fd.append("city", city);
    try {
      const { data } = await scanApi.upload(fd);
      setScan(data);
      setManualCategory(data.result?.effective_category_slug || "");
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        (!err.response ? `Cannot reach classification API (${apiBaseUrl}).` : "Classification failed.");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const correctCategory = async () => {
    if (!scan || !manualCategory) return;
    setCorrecting(true);
    try {
      const { data } = await scanApi.correct(scan.id, manualCategory);
      setScan(data);
      setSuccess("Category updated and recycling guidance refreshed.");
    } catch {
      setError("Failed to update category.");
    } finally {
      setCorrecting(false);
    }
  };

  const submitFeedback = async () => {
    if (!scan) return;
    await scanApi.feedback(scan.id, {
      feedback_type: "classification_review",
      comment: "Flagged from AI Scanner UI for admin review.",
      suggested_correction: manualCategory,
    });
    setSuccess("Feedback submitted for administrator review.");
  };

  const res = scan?.result;
  const confPercent = res ? Math.round(res.confidence_score * 100) : 0;

  return (
    <div className="space-y-8">
      <PageHero
        eyebrow="Computer Vision Triage"
        title="AI Waste"
        accent="Scanner"
        subtitle="Upload or capture an item photo. OpenCV verifies visual quality while PyTorch CLIP identifies the material and disposal path."
        right={
          <Link
            to="/history"
            className="group inline-flex items-center gap-1.5 rounded-full border border-[#1E2A22]/10 bg-white px-4 py-2 text-xs font-semibold text-[#143A2B] transition hover:border-[#3E8E63]"
          >
            <Clock className="h-3.5 w-3.5 text-[#3E8E63]" />
            Scan History
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* ── LEFT: Upload panel ── */}
        <div className="lg:col-span-5">
          <Reveal>
            <div className="relative overflow-hidden rounded-[28px] border border-[#1E2A22]/10 bg-white p-6 sm:p-8">
              <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#D6F27A]/25 blur-3xl" />

              <div className="relative">
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">
                      Step 1
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-[#143A2B]">
                      Capture or <span className="italic font-serif text-[#3E8E63]">Upload Item</span>
                    </h3>
                  </div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
                    <Camera className="h-5 w-5" />
                  </span>
                </div>

                <div className="space-y-4">
                  {/* Dropzone */}
                  <AnimatePresence mode="wait">
                    {preview ? (
                      <motion.div
                        key="preview"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.4, ease: EASE }}
                        className="relative overflow-hidden rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8]"
                      >
                        <img
                          src={preview}
                          alt="Waste preview"
                          className="max-h-72 w-full object-contain"
                        />
                        {!loading && (
                          <button
                            type="button"
                            onClick={clearFile}
                            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/95 text-[#143A2B] shadow-lg backdrop-blur transition hover:bg-white"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                        {loading && (
                          <>
                            <div className="pointer-events-none absolute inset-0 bg-[#143A2B]/25 backdrop-blur-sm" />
                            <motion.div
                              initial={{ top: "0%" }}
                              animate={{ top: ["0%", "100%", "0%"] }}
                              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                              className="pointer-events-none absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#D6F27A] to-transparent shadow-lg shadow-[#D6F27A]/50"
                            />
                          </>
                        )}
                      </motion.div>
                    ) : (
                      <motion.label
                        key="dropzone"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.4, ease: EASE }}
                        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                        onDragLeave={() => setDragActive(false)}
                        onDrop={handleDrop}
                        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
                          dragActive
                            ? "border-[#3E8E63] bg-[#EFF6F0] scale-[1.02]"
                            : "border-[#1E2A22]/15 bg-[#F4F1E8] hover:border-[#3E8E63] hover:bg-white"
                        }`}
                      >
                        <motion.span
                          animate={dragActive ? { scale: [1, 1.15, 1], rotate: [0, 8, 0] } : {}}
                          transition={{ duration: 0.6, repeat: dragActive ? Infinity : 0 }}
                          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]"
                        >
                          <Upload className="h-6 w-6" />
                        </motion.span>
                        <span className="mt-4 text-sm font-bold text-[#143A2B]">
                          {dragActive ? "Drop it here!" : "Drop waste photo here, or browse"}
                        </span>
                        <span className="mt-1 text-xs text-[#6B776E]">
                          JPG, PNG, WEBP up to 10 MB
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => onFileSelect(e.target.files?.[0])}
                        />
                      </motion.label>
                    )}
                  </AnimatePresence>

                  {/* Camera capture */}
                  {!preview && (
                    <label className="group inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#1E2A22]/10 bg-white py-2.5 text-sm font-semibold text-[#143A2B] transition hover:border-[#3E8E63]">
                      <Camera className="h-4 w-4 text-[#3E8E63] transition-transform group-hover:scale-110" />
                      Capture with Camera
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => onFileSelect(e.target.files?.[0])}
                      />
                    </label>
                  )}

                  {/* City input */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                      City (for local rule lookup)
                    </label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
                      <input
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g., Casablanca, Rabat"
                        className={`${INPUT} py-2.5 pl-10 pr-3`}
                      />
                    </div>
                  </div>

                  {/* Analyze button */}
                  <motion.button
                    whileHover={{ scale: !file || loading ? 1 : 1.02 }}
                    whileTap={{ scale: !file || loading ? 1 : 0.98 }}
                    transition={{ type: "spring", stiffness: 400, damping: 18 }}
                    onClick={analyze}
                    disabled={!file || loading}
                    className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#143A2B] py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                  >
                    {loading ? (
                      <>
                        <motion.span
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          className="inline-block h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
                        />
                        Analyzing with PyTorch CLIP...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 text-[#D6F27A] transition-transform group-hover:rotate-12" />
                        Analyze Waste Item
                      </>
                    )}
                  </motion.button>

                  {/* Alerts */}
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, y: -8 }}
                        animate={{ opacity: 1, height: "auto", y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -8 }}
                        transition={{ duration: 0.3, ease: EASE }}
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
                      >
                        <SuccessAlert message={success} onClose={() => setSuccess("")} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        {/* ── RIGHT: Results panel ── */}
        <div className="lg:col-span-7">
          <Reveal delay={0.05}>
            <div className="relative h-full overflow-hidden rounded-[28px] border border-[#1E2A22]/10 bg-white p-6 sm:p-8">
              <div className="relative">
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">
                      Step 2
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-[#143A2B]">
                      Identification & <span className="italic font-serif text-[#3E8E63]">Sorting Report</span>
                    </h3>
                  </div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
                    <Sparkles className="h-5 w-5" />
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  {/* Loading state */}
                  {loading && (
                    <motion.div
                      key="loading"
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.4, ease: EASE }}
                    >
                      <AnalyzingState />
                    </motion.div>
                  )}

                  {/* Empty state */}
                  {!loading && !res && (
                    <motion.div
                      key="empty"
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.5, ease: EASE }}
                      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] px-6 py-16 text-center"
                    >
                      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
                        <Recycle className="h-7 w-7" />
                      </span>
                      <p className="mt-5 font-display text-lg font-bold text-[#143A2B]">
                        Ready for classification
                      </p>
                      <p className="mt-2 max-w-sm text-sm text-[#6B776E]">
                        Upload a waste photo on the left to view the detected object, material, confidence score, contamination risks, and preparation instructions.
                      </p>
                    </motion.div>
                  )}

                  {/* Result */}
                  {res && !loading && (
                    <motion.div
                      key="result"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.6, ease: EASE }}
                      className="space-y-5"
                    >
                      {/* Object header */}
                      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-5">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B776E]">
                            Identified Object
                          </p>
                          <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#143A2B]">
                            {res.detected_object}
                          </h3>
                          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#4E5A51]">
                            <span className="inline-flex items-center gap-1.5">
                              <Recycle className="h-3.5 w-3.5 text-[#3E8E63]" />
                              <strong className="text-[#143A2B]">{res.main_material}</strong>
                            </span>
                            <span className="text-[#1E2A22]/20">•</span>
                            <span className="inline-flex items-center gap-1.5">
                              <Layers className="h-3.5 w-3.5 text-[#3E8E63]" />
                              <span className="font-semibold text-[#143A2B]">{res.effective_category_name}</span>
                            </span>
                          </p>
                        </div>
                        <Badge value={res.confidence_tier} label={`${res.confidence_tier} confidence`} />
                      </div>

                      {/* Confidence bar */}
                      <div>
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                            Model Confidence Score
                          </span>
                          <span className="font-display text-lg font-bold text-[#143A2B]">
                            {confPercent}%
                          </span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-[#F4F1E8]">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, Math.max(8, confPercent))}%` }}
                            transition={{ duration: 1, ease: EASE, delay: 0.2 }}
                            className={`h-full rounded-full ${
                              res.confidence_tier === "high"
                                ? "bg-gradient-to-r from-[#143A2B] to-[#3E8E63]"
                                : res.confidence_tier === "medium"
                                ? "bg-gradient-to-r from-[#8A5A10] to-[#F5C97A]"
                                : "bg-gradient-to-r from-[#9B2C2C] to-[#F2C6C6]"
                            }`}
                          />
                        </div>
                      </div>

                      {/* Info tiles */}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="flex items-start gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A]">
                            <CheckCircle2 className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                              Recyclability Status
                            </p>
                            <p className="mt-1 font-display text-sm font-bold capitalize text-[#143A2B]">
                              {res.recyclability_status.replaceAll("_", " ")}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF6E6] text-[#8A5A10]">
                            <ShieldAlert className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                              Contamination Check
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[#4E5A51]">
                              {res.possible_contamination || "None noted."}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Instructions */}
                      <div className="space-y-4 rounded-2xl border border-[#1E2A22]/10 bg-white p-5">
                        <div className="flex items-start gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3E8E63] text-white">
                            <FileText className="h-4 w-4" />
                          </span>
                          <div>
                            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#143A2B]">
                              Sorting Instructions
                            </h4>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#4E5A51]">
                              {res.sorting_instructions}
                            </p>
                          </div>
                        </div>

                        <div className="border-t border-[#1E2A22]/5 pt-4">
                          <div className="flex items-start gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3E8E63] text-white">
                              <Trash className="h-4 w-4" />
                            </span>
                            <div>
                              <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#143A2B]">
                                Preparation & Disposal
                              </h4>
                              <p className="mt-1.5 text-xs leading-relaxed text-[#4E5A51]">
                                {res.disposal_recommendations}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Uncertainty */}
                      <div
                        className={`flex items-start gap-3 rounded-2xl border p-4 text-xs leading-relaxed ${
                          res.confidence_tier === "high"
                            ? "border-[#3E8E63]/25 bg-[#EFF6F0] text-[#143A2B]"
                            : "border-[#E5D4A1] bg-gradient-to-br from-[#FDF8E8] to-[#F8F1DC] text-[#7B5D12]"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            res.confidence_tier === "high"
                              ? "bg-[#143A2B] text-[#D6F27A]"
                              : "bg-[#7B5D12] text-[#F5C97A]"
                          }`}
                        >
                          {res.confidence_tier === "high" ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <AlertCircle className="h-4 w-4" />
                          )}
                        </span>
                        <span className="pt-1">{res.uncertainty_message}</span>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2.5 border-t border-[#1E2A22]/5 pt-5">
                        <motion.div
                          whileHover={{ scale: 1.04 }}
                          whileTap={{ scale: 0.97 }}
                          transition={{ type: "spring", stiffness: 400, damping: 18 }}
                        >
                          <Link
                            to={`/pickups?category=${res.effective_category}&scan=${scan.id}`}
                            className="group inline-flex items-center gap-2 rounded-xl bg-[#143A2B] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F]"
                          >
                            <Truck className="h-4 w-4 text-[#D6F27A] transition-transform group-hover:rotate-6" />
                            Request Pickup
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </motion.div>

                        <Link
                          to={`/scans/${scan.id}`}
                          className="group inline-flex items-center gap-1.5 rounded-xl border border-[#1E2A22]/10 bg-white px-4 py-2.5 text-sm font-semibold text-[#143A2B] transition hover:border-[#3E8E63]"
                        >
                          <Info className="h-4 w-4 text-[#3E8E63]" />
                          Full Report
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </Link>

                        <motion.button
                          whileHover={{ scale: 1.04 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={submitFeedback}
                          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-medium text-[#6B776E] transition hover:text-[#143A2B]"
                        >
                          <Flag className="h-3.5 w-3.5" />
                          Report Misclassification
                        </motion.button>
                      </div>

                      {/* Manual override */}
                      <div className="rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
                        <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                          <RefreshCw className="h-3.5 w-3.5 text-[#3E8E63]" />
                          Manual Category Override
                        </label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <select
                            value={manualCategory}
                            onChange={(e) => setManualCategory(e.target.value)}
                            className={`${INPUT} flex-1 appearance-none px-3 py-2.5`}
                          >
                            {categories.map((c) => (
                              <option key={c.slug} value={c.slug}>{c.name}</option>
                            ))}
                          </select>
                          <motion.button
                            whileHover={{ scale: 1.04 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={correctCategory}
                            disabled={correcting}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#143A2B] bg-white px-4 py-2.5 text-sm font-semibold text-[#143A2B] transition hover:bg-[#EFF6F0] disabled:opacity-50"
                          >
                            {correcting ? (
                              <>
                                <motion.span
                                  animate={{ rotate: 360 }}
                                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                  className="inline-block h-3.5 w-3.5 rounded-full border-2 border-[#143A2B]/30 border-t-[#143A2B]"
                                />
                                Applying...
                              </>
                            ) : (
                              "Apply"
                            )}
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}