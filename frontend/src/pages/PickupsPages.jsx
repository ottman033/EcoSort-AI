import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Check, Clock, Truck, Calendar, MapPin,
  ShieldCheck, History, ArrowRight, Image as ImageIcon,
  AlertCircle, Package, User as UserIcon, ChevronRight,
  ClipboardList, X, Filter,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { pickupApi, schemaApi } from "../services/api";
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

const TRACKER_STEPS = [
  { key: "submitted", label: "Submitted", icon: ClipboardList },
  { key: "under_review", label: "Under Review", icon: Clock },
  { key: "scheduled", label: "Scheduled", icon: Calendar },
  { key: "in_progress", label: "In Progress", icon: Truck },
  { key: "completed", label: "Completed", icon: Check },
];

const STATUS_META = {
  submitted: { color: "#3E8E63", bg: "#EFF6F0" },
  under_review: { color: "#8A5A10", bg: "#FEF6E6" },
  scheduled: { color: "#0E4A6A", bg: "#E8F1F5" },
  in_progress: { color: "#143A2B", bg: "#E3F1E6" },
  completed: { color: "#0E2A1F", bg: "#D6F27A" },
  cancelled: { color: "#9B2C2C", bg: "#FCECEC" },
  rejected: { color: "#9B2C2C", bg: "#FCECEC" },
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

/* ─────────────────────────  STATUS TRACKER  ───────────────────────── */

function PickupStatusTracker({ currentStatus }) {
  const activeIdx = TRACKER_STEPS.findIndex((s) => s.key === currentStatus);
  const isTerminalAlt = currentStatus === "cancelled" || currentStatus === "rejected";

  return (
    <div className="relative overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-[#F4F1E8] p-5 sm:p-6">
      <div className="relative">
        <div className="absolute left-5 right-5 top-5 h-1 rounded-full bg-[#1E2A22]/10" />
        <motion.div
          initial={{ width: 0 }}
          animate={{
            width: isTerminalAlt ? "0%" : activeIdx < 0 ? "0%" : `${(activeIdx / (TRACKER_STEPS.length - 1)) * 100}%`,
          }}
          transition={{ duration: 1, ease: EASE, delay: 0.2 }}
          className="absolute left-5 top-5 h-1 rounded-full bg-gradient-to-r from-[#143A2B] to-[#3E8E63]"
        />

        <div className="relative flex items-start justify-between gap-2">
          {TRACKER_STEPS.map((step, idx) => {
            const done = !isTerminalAlt && activeIdx >= idx;
            const isCurrent = step.key === currentStatus;
            const Icon = step.icon;
            return (
              <div key={step.key} className="flex flex-1 flex-col items-center">
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, ease: EASE, delay: 0.1 + idx * 0.08 }}
                  className={`relative flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                    done
                      ? "border-[#143A2B] bg-[#143A2B] text-[#D6F27A] shadow-lg shadow-[#143A2B]/20"
                      : "border-[#1E2A22]/15 bg-white text-[#6B776E]"
                  }`}
                >
                  {done && !isCurrent ? <Check className="h-4 w-4" strokeWidth={3} /> : <Icon className="h-4 w-4" />}
                  {isCurrent && !isTerminalAlt && (
                    <motion.span
                      animate={{ scale: [1, 1.3, 1], opacity: [0.6, 0, 0.6] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute inset-0 rounded-full border-2 border-[#D6F27A]"
                    />
                  )}
                </motion.div>
                <span
                  className={`mt-2 hidden text-center text-[11px] font-semibold transition-colors sm:block ${
                    done ? "text-[#143A2B]" : "text-[#6B776E]"
                  }`}
                >
                  {step.label}
                </span>
                <span
                  className={`mt-1.5 text-center text-[10px] font-semibold transition-colors sm:hidden ${
                    done ? "text-[#143A2B]" : "text-[#6B776E]"
                  }`}
                >
                  {step.label.split(" ")[0]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {isTerminalAlt && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -8 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            Current status: <span className="capitalize">{currentStatus.replaceAll("_", " ")}</span> (workflow closed)
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────────  STATUS FILTER  ───────────────────────── */

function StatusFilter({ value, onChange, pickups }) {
  const counts = pickups.reduce((acc, p) => {
    acc[p.status] = (acc[p.status] || 0) + 1;
    return acc;
  }, {});
  const statuses = [
    { key: "", label: "All", count: pickups.length },
    ...TRACKER_STEPS.map((s) => ({ key: s.key, label: s.label, count: counts[s.key] || 0 })),
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {statuses.map((s) => {
        const active = value === s.key;
        return (
          <motion.button
            key={s.key || "all"}
            whileHover={{ y: -2, scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
            onClick={() => onChange(s.key)}
            className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              active
                ? "bg-[#143A2B] text-white shadow-lg shadow-[#143A2B]/20"
                : "border border-[#1E2A22]/10 bg-white text-[#4E5A51] hover:border-[#3E8E63] hover:text-[#143A2B]"
            }`}
          >
            {active && (
              <motion.span
                layoutId="active-status-pill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-full bg-[#143A2B]"
              />
            )}
            <span className="relative">{s.label}</span>
            <span
              className={`relative rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                active ? "bg-white/20 text-white" : "bg-[#F4F1E8] text-[#6B776E]"
              }`}
            >
              {s.count}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

/* ─────────────────────────  PICKUPS LIST PAGE  ───────────────────────── */

export function PickupsPage() {
  const { isAdmin } = useAuth();
  const [params] = useSearchParams();
  const [pickups, setPickups] = useState([]);
  const [fields, setFields] = useState([]);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [form, setForm] = useState({
    category: params.get("category") || "",
    source_scan: params.get("scan") || "",
    request_type: "recyclable_pickup",
    quantity: "5",
    unit: "kg",
    city: "Casablanca",
  });

  const load = () => {
    Promise.all([pickupApi.list(), schemaApi.get()])
      .then(([p, s]) => {
        setPickups(p.data.results || []);
        setFields(s.data.forms?.pickup || []);
        if (!form.category && s.data.categories?.length) {
          setForm((f) => ({ ...f, category: s.data.categories[0].value }));
        }
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setPhoto(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v !== "" && v != null) fd.append(k, v); });
      if (photo) fd.append("photo", photo);
      await pickupApi.create(fd);
      setPhoto(null);
      setPhotoPreview(null);
      setSuccess("Pickup request submitted and logged in audit history.");
      load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not submit pickup request.");
    }
  };

  if (loading) return <Loading label="Loading pickup requests..." />;

  const visiblePickups = statusFilter
    ? pickups.filter((p) => p.status === statusFilter)
    : pickups;

  return (
    <div className="space-y-8">
      {/* ── HERO ── */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="show"
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <motion.p variants={rise} className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">
            Collection Workflow
          </motion.p>
          <motion.h1
            variants={rise}
            className="mt-2 font-display text-3xl font-bold leading-[1.05] tracking-[-0.02em] text-[#143A2B] sm:text-4xl"
          >
            Waste Pickup <span className="italic font-serif text-[#3E8E63]">Requests</span>
          </motion.h1>
          <motion.p variants={rise} className="mt-2 max-w-2xl text-sm text-[#6B776E]">
            Turn scanned recyclables, e-waste, or bulky items into tracked collection requests managed by authorized administrators.
          </motion.p>
        </div>

        {isAdmin && (
          <motion.div variants={rise}>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6F27A] px-3.5 py-2 text-xs font-bold text-[#143A2B]">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin View
            </span>
          </motion.div>
        )}
      </motion.div>

{/* ── HORIZONTAL FORM — fields laid out side by side ── */}
<Reveal>
  <div className="relative overflow-hidden rounded-[28px] border border-[#1E2A22]/10 bg-white p-6 sm:p-8">
    <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#D6F27A]/25 blur-3xl" />

    <div className="relative">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">New Request</p>
          <h3 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#143A2B]">
            Create Pickup <span className="italic font-serif text-[#3E8E63]">Request</span>
          </h3>
          <p className="mt-1 text-xs text-[#6B776E]">
            Related inputs sit side by side on wider screens
          </p>
        </div>
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
          <Package className="h-5 w-5" />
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

      <form onSubmit={submit} className="space-y-6">
        {/* ── FIELD GRID: 1 col → 2 cols (md) → 3 cols (xl) ── */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {fields.map((field) => {
            const name = field.name || field.key;
            const label = field.label || name;
            const type = field.type || "text";
            const options = field.options || field.choices || [];
            const isFullWidth = field.fullWidth || type === "textarea";

            const value = form[name] ?? "";
            const setValue = (v) => setForm((f) => ({ ...f, [name]: v }));

            return (
              <div
                key={name}
                className={isFullWidth ? "md:col-span-2 xl:col-span-3" : ""}
              >
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                  {label}
                  {field.required && <span className="ml-0.5 text-[#9B2C2C]">*</span>}
                </label>

                {type === "select" ? (
                  <select
                    required={field.required}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] px-3.5 py-2.5 text-sm text-[#143A2B] outline-none transition focus:border-[#3E8E63] focus:ring-4 focus:ring-[#3E8E63]/10"
                  >
                    <option value="">Select…</option>
                    {options.map((opt) => {
                      const optValue = typeof opt === "string" ? opt : opt.value;
                      const optLabel = typeof opt === "string" ? opt : opt.label;
                      return (
                        <option key={optValue} value={optValue}>{optLabel}</option>
                      );
                    })}
                  </select>
                ) : type === "textarea" ? (
                  <textarea
                    required={field.required}
                    rows={3}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder={field.placeholder || ""}
                    className="w-full resize-none rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] px-3.5 py-2.5 text-sm text-[#143A2B] placeholder:text-[#6B776E]/70 outline-none transition focus:border-[#3E8E63] focus:ring-4 focus:ring-[#3E8E63]/10"
                  />
                ) : (
                  <input
                    required={field.required}
                    type={type}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder={field.placeholder || ""}
                    className="w-full rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] px-3.5 py-2.5 text-sm text-[#143A2B] placeholder:text-[#6B776E]/70 outline-none transition focus:border-[#3E8E63] focus:ring-4 focus:ring-[#3E8E63]/10"
                  />
                )}

                {field.help_text && (
                  <p className="mt-1 text-[11px] text-[#6B776E]">{field.help_text}</p>
                )}
              </div>
            );
          })}

          {/* Photo upload — always full width */}
          <div className="md:col-span-2 xl:col-span-3">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
              Optional Supporting Photo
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
                <span className="text-xs font-semibold text-[#143A2B]">Add a photo</span>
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
        </div>

        {/* ── SUBMIT ROW ── */}
        <div className="flex items-center justify-end border-t border-[#1E2A22]/5 pt-5">
          <motion.button
            type="submit"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#143A2B] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F]"
          >
            Submit Pickup Request
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </div>
      </form>
    </div>
  </div>
</Reveal>

      {/* ── HISTORY BELOW, FULL WIDTH ── */}
      <Reveal delay={0.05}>
        <div className="rounded-[28px] border border-[#1E2A22]/10 bg-white p-6 sm:p-8">
          {/* History header */}
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">History</p>
              <h3 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#143A2B]">
                {isAdmin ? "All Pickup" : "Your Pickup"}{" "}
                <span className="italic font-serif text-[#3E8E63]">Requests</span>
              </h3>
              <p className="mt-1 text-xs text-[#6B776E]">
                {isAdmin
                  ? "Administrator queue — click any request to inspect its status pipeline"
                  : "Click any request to inspect its status pipeline and audit history"}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3.5 py-1.5 text-[11px] font-bold text-[#143A2B]">
              {visiblePickups.length} {visiblePickups.length === 1 ? "result" : "results"}
            </span>
          </div>

          {/* Status filter chips */}
          <div className="mb-6">
            <StatusFilter value={statusFilter} onChange={setStatusFilter} pickups={pickups} />
          </div>

          {/* Pickup grid */}
          {visiblePickups.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visiblePickups.map((p, i) => {
                const meta = STATUS_META[p.status] || { color: "#143A2B", bg: "#E3F1E6" };
                return (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.5, ease: EASE, delay: i * 0.04 }}
                    whileHover={{ y: -6 }}
                  >
                    <Link
                      to={`/pickups/${p.id}`}
                      className="group flex h-full flex-col rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-5 transition-colors hover:border-[#3E8E63] hover:bg-white"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110"
                          style={{ backgroundColor: meta.bg, color: meta.color }}
                        >
                          <Truck className="h-5 w-5" />
                        </span>
                        <Badge value={p.status} />
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-bold text-[#143A2B]">
                          #{p.id} {p.category_name}
                        </span>
                        <DemoBadge show={p.is_demo_data} />
                      </div>

                      <p className="mt-1 text-xs text-[#6B776E]">
                        {p.quantity} {p.unit} • {p.request_type.replaceAll("_", " ")}
                      </p>

                      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#6B776E]">
                        <MapPin className="h-3 w-3 text-[#3E8E63]" />
                        {p.city}
                      </p>

                      <div className="mt-4 flex items-center justify-between border-t border-[#1E2A22]/5 pt-3 text-[11px] text-[#6B776E]">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-[#3E8E63]" />
                          {p.preferred_window || "Flexible"}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-[#3E8E63]" />
                          {new Date(p.created_at).toLocaleDateString()}
                        </span>
                        <ChevronRight className="h-4 w-4 text-[#6B776E] transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={statusFilter ? Filter : Truck}
              title={statusFilter ? "No requests with this status" : "No pickup requests yet"}
              description={
                statusFilter
                  ? "Try a different status filter or clear it to see all."
                  : "Use the form above to submit your first waste collection request."
              }
            />
          )}
        </div>
      </Reveal>
    </div>
  );
}

/* ─────────────────────────  DETAIL PAGE  ───────────────────────── */

export function PickupDetailPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const [pickup, setPickup] = useState(null);
  const [statuses, setStatuses] = useState([]);
  const [statusVal, setStatusVal] = useState("under_review");
  const [note, setNote] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = () => {
    pickupApi.get(id).then(({ data }) => setPickup(data));
    schemaApi.get().then(({ data }) => setStatuses(data.choices?.pickup_statuses || []));
  };
  useEffect(load, [id]);

  const updateStatus = async () => {
    setError("");
    setUpdating(true);
    try {
      const payload = { status: statusVal, note };
      if (scheduledFor) payload.scheduled_for = new Date(scheduledFor).toISOString();
      await pickupApi.updateStatus(id, payload);
      setNote("");
      load();
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid transition.");
    } finally {
      setUpdating(false);
    }
  };

  const cancel = async () => {
    setError("");
    setCancelling(true);
    try {
      await pickupApi.cancel(id, "Cancelled by user.");
      load();
    } catch (e) {
      setError(e.response?.data?.detail || "Cannot cancel.");
    } finally {
      setCancelling(false);
    }
  };

  if (!pickup) return <Loading label="Loading pickup request..." />;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        <Link
          to="/pickups"
          className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#3E8E63] transition hover:text-[#143A2B]"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          Back to Pickup Requests
        </Link>
      </motion.div>

      {/* HERO */}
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

        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D6F27A]">
              Pickup Request
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold leading-[1.05] tracking-[-0.02em] sm:text-4xl">
              #{pickup.id} — <span className="italic font-serif text-[#D6F27A]">{pickup.category_name}</span>
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[#C5D4CA]">
              <Package className="h-4 w-4 text-[#D6F27A]" />
              {pickup.quantity} {pickup.unit}
              <span className="text-white/20">•</span>
              <MapPin className="h-4 w-4 text-[#D6F27A]" />
              {pickup.city}
              {pickup.is_demo_data && (
                <>
                  <span className="text-white/20">•</span>
                  <DemoBadge show={pickup.is_demo_data} />
                </>
              )}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge value={pickup.status} />
            <span className="text-[11px] font-medium text-[#C5D4CA]/70">
              Created {new Date(pickup.created_at).toLocaleDateString()}
            </span>
          </div>
        </div>
      </motion.div>

      {/* SPLIT LAYOUT */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Reveal>
            <div className="rounded-[28px] border border-[#1E2A22]/10 bg-white p-6">
              <div className="mb-4">
                <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">Status Pipeline</h3>
                <p className="mt-0.5 text-xs text-[#6B776E]">Live progress through the collection workflow</p>
              </div>
              <PickupStatusTracker currentStatus={pickup.status} />
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            <div className="rounded-[28px] border border-[#1E2A22]/10 bg-white p-6">
              <div className="mb-4">
                <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">Request Details</h3>
                <p className="mt-0.5 text-xs text-[#6B776E]">Collection information</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { icon: ClipboardList, label: "Request Type", value: pickup.request_type.replaceAll("_", " ") },
                  { icon: MapPin, label: "Address", value: `${pickup.pickup_address}, ${pickup.city}` },
                  { icon: Clock, label: "Preferred Window", value: pickup.preferred_window || "Flexible" },
                  ...(pickup.scheduled_for
                    ? [{ icon: Calendar, label: "Scheduled For", value: new Date(pickup.scheduled_for).toLocaleString() }]
                    : []),
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">{label}</p>
                      <p className="mt-0.5 break-words text-sm font-medium capitalize text-[#143A2B]">{value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          {pickup.photo && (
            <Reveal delay={0.1}>
              <div className="overflow-hidden rounded-[28px] border border-[#1E2A22]/10 bg-white p-6">
                <h3 className="mb-4 font-display text-lg font-bold tracking-tight text-[#143A2B]">Supporting Photo</h3>
                <div className="overflow-hidden rounded-2xl border border-[#1E2A22]/10">
                  <img src={pickup.photo} alt="Pickup item" className="max-h-96 w-full object-cover" />
                </div>
              </div>
            </Reveal>
          )}

          <Reveal delay={0.15}>
            <div className="rounded-[28px] border border-[#1E2A22]/10 bg-white p-6">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h3 className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-[#143A2B]">
                    <History className="h-5 w-5 text-[#3E8E63]" /> Audit Timeline
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B776E]">Immutable record of every status change</p>
                </div>
                <span className="rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-1 text-[11px] font-semibold text-[#143A2B]">
                  {(pickup.status_history || []).length} entries
                </span>
              </div>

              {(pickup.status_history || []).length ? (
                <div className="relative">
                  <div className="absolute left-[19px] top-2 bottom-2 w-px bg-gradient-to-b from-[#D6F27A] via-[#3E8E63] to-transparent" />
                  <div className="space-y-3">
                    {(pickup.status_history || []).map((h, i) => (
                      <motion.div
                        key={h.id}
                        initial={{ opacity: 0, x: -16, filter: "blur(6px)" }}
                        whileInView={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                        viewport={{ once: true, margin: "-40px" }}
                        transition={{ duration: 0.5, ease: EASE, delay: i * 0.06 }}
                        className="relative flex items-start gap-4"
                      >
                        <span className="relative z-10 mt-3 flex h-3 w-3 shrink-0 items-center justify-center rounded-full border-2 border-[#143A2B] bg-[#D6F27A]" />
                        <div className="flex-1 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#143A2B] px-2 py-0.5 text-[11px] font-semibold text-white">
                                {h.from_status || "new"}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5 text-[#3E8E63]" />
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#D6F27A] px-2 py-0.5 text-[11px] font-bold text-[#143A2B]">
                                {h.to_status}
                              </span>
                            </div>
                            <span className="flex items-center gap-1.5 text-[11px] text-[#6B776E]">
                              <Clock className="h-3 w-3" />
                              {new Date(h.created_at).toLocaleString()}
                            </span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 text-[#6B776E]">
                              <UserIcon className="h-3 w-3" />
                              <span className="font-semibold text-[#143A2B]">{h.changed_by_username}</span>
                            </span>
                            {h.note && (
                              <>
                                <span className="text-[#1E2A22]/20">•</span>
                                <span className="text-[#4E5A51]">{h.note}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] p-8 text-center">
                  <History className="mx-auto h-8 w-8 text-[#6B776E]/50" />
                  <p className="mt-2 text-sm font-semibold text-[#143A2B]">No audit entries yet</p>
                  <p className="mt-1 text-xs text-[#6B776E]">Status changes will appear here.</p>
                </div>
              )}
            </div>
          </Reveal>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <Reveal delay={0.05}>
            <div className="rounded-[24px] border border-[#1E2A22]/10 bg-[#F4F1E8] p-5">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#3E8E63]" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#143A2B]">Service Disclaimer</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4E5A51]">{pickup.service_disclaimer}</p>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="rounded-[24px] border border-[#1E2A22]/10 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#6B776E]">Manage Request</p>
              <p className="mt-1.5 text-xs text-[#4E5A51]">
                Cancelling will close the workflow and notify administrators.
              </p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={cancel}
                disabled={cancelling}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
              >
                {cancelling ? (
                  <>
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="inline-block h-4 w-4 rounded-full border-2 border-red-300 border-t-red-700"
                    />
                    Cancelling...
                  </>
                ) : (
                  <>
                    <X className="h-4 w-4" /> Cancel Request
                  </>
                )}
              </motion.button>
            </div>
          </Reveal>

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
          </AnimatePresence>

          <AnimatePresence>
            {isAdmin && (
              <motion.div
                initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
                className="relative overflow-hidden rounded-[24px] border-2 border-[#143A2B] bg-white p-5 shadow-xl shadow-[#143A2B]/10"
              >
                <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#D6F27A]/30 blur-3xl" />
                <div className="relative">
                  <div className="mb-4">
                    <h3 className="inline-flex items-center gap-2 font-display text-base font-bold tracking-tight text-[#143A2B]">
                      <ShieldCheck className="h-4 w-4 text-[#3E8E63]" /> Admin Transition
                    </h3>
                    <p className="mt-1 text-[11px] text-[#6B776E]">Writes an audit entry and notifies the citizen</p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">New Status</label>
                      <select
                        value={statusVal}
                        onChange={(e) => setStatusVal(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-2 text-sm text-[#143A2B] outline-none transition focus:border-[#3E8E63] focus:ring-4 focus:ring-[#3E8E63]/10"
                      >
                        {statuses.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">Scheduled For (optional)</label>
                      <input
                        type="datetime-local"
                        value={scheduledFor}
                        onChange={(e) => setScheduledFor(e.target.value)}
                        className="w-full rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-2 text-sm text-[#143A2B] outline-none transition focus:border-[#3E8E63] focus:ring-4 focus:ring-[#3E8E63]/10"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">Audit Note</label>
                      <input
                        placeholder="Audit note / outcome"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="w-full rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-2 text-sm text-[#143A2B] placeholder:text-[#6B776E]/70 outline-none transition focus:border-[#3E8E63] focus:ring-4 focus:ring-[#3E8E63]/10"
                      />
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={updateStatus}
                      disabled={updating}
                      className="group mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#143A2B] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] disabled:opacity-50"
                    >
                      {updating ? (
                        <>
                          <motion.span
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="inline-block h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
                          />
                          Applying...
                        </>
                      ) : (
                        <>
                          Apply Transition
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </>
                      )}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </aside>
      </div>
    </div>
  );
}