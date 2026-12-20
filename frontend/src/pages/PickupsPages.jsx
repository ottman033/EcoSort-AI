import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Check, Clock, Truck, Calendar, MapPin, FileText,
  Send, X, ShieldCheck, History, ArrowRight, Image as ImageIcon,
  AlertCircle, Package, User as UserIcon, ChevronRight, Zap,
  ClipboardList, RotateCcw,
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

const INPUT =
  "w-full rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] text-sm text-[#143A2B] placeholder:text-[#6B776E]/70 outline-none transition focus:border-[#3E8E63] focus:ring-4 focus:ring-[#3E8E63]/10";

const TRACKER_STEPS = [
  { key: "submitted", label: "Submitted", icon: Send },
  { key: "under_review", label: "Under Review", icon: ClipboardList },
  { key: "scheduled", label: "Scheduled", icon: Calendar },
  { key: "in_progress", label: "In Progress", icon: Truck },
  { key: "completed", label: "Completed", icon: Check },
];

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

/* ─────────────────────────  STATUS TRACKER  ───────────────────────── */

function PickupStatusTracker({ currentStatus }) {
  const activeIdx = TRACKER_STEPS.findIndex((s) => s.key === currentStatus);
  const isTerminalAlt = currentStatus === "cancelled" || currentStatus === "rejected";
  const currentStep = TRACKER_STEPS[activeIdx];

  return (
    <div className="relative overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-[#F4F1E8] p-5 sm:p-6">
      {/* Progress line */}
      <div className="relative">
        <div className="absolute left-5 right-5 top-5 h-1 rounded-full bg-[#1E2A22]/10" />
        <motion.div
          initial={{ width: 0 }}
          animate={{
            width: isTerminalAlt
              ? "0%"
              : activeIdx < 0
              ? "0%"
              : `${(activeIdx / (TRACKER_STEPS.length - 1)) * 100}%`,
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
                  {done && !isCurrent ? (
                    <Check className="h-4 w-4" strokeWidth={3} />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}

                  {/* Current step pulse */}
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
      Object.entries(form).forEach(([k, v]) => {
        if (v !== "" && v != null) fd.append(k, v);
      });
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

  return (
    <div className="space-y-8">
      <PageHero
        eyebrow="Collection Workflow"
        title="Waste Pickup"
        accent="Requests"
        subtitle="Turn scanned recyclables, e-waste, or bulky items into tracked collection requests managed by authorized administrators."
        right={
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1E2A22]/10 bg-white px-4 py-2 text-xs font-semibold text-[#143A2B]">
            <Truck className="h-3.5 w-3.5 text-[#3E8E63]" />
            {pickups.length} {pickups.length === 1 ? "request" : "requests"}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* ── Create form ── */}
        <div className="lg:col-span-5">
          <Reveal>
            <div className="relative overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
              <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#D6F27A]/25 blur-3xl" />
              <div className="relative">
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">
                      Create Pickup Request
                    </h3>
                    <p className="mt-0.5 text-xs text-[#6B776E]">
                      Submit a tracked collection request
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
                    <Package className="h-5 w-5" />
                  </span>
                </div>

                <div className="space-y-3">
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

                  <SchemaForm
                    fields={fields}
                    values={form}
                    onChange={setForm}
                    onSubmit={submit}
                    submitLabel="Submit Pickup Request"
                  >
                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                        Optional Supporting Photo
                      </label>
                      {photoPreview ? (
                        <div className="relative overflow-hidden rounded-2xl border border-[#1E2A22]/10">
                          <img src={photoPreview} alt="Preview" className="h-36 w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => { setPhoto(null); setPhotoPreview(null); }}
                            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-xl bg-white/95 text-[#143A2B] shadow-lg backdrop-blur transition hover:bg-white"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] text-center transition hover:border-[#3E8E63] hover:bg-white">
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
                  </SchemaForm>
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        {/* ── Pickup list ── */}
        <div className="lg:col-span-7">
          <Reveal delay={0.05}>
            <div className="rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">
                    {isAdmin ? "All Pickup Requests" : "Your Pickup Requests"}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B776E]">
                    {isAdmin
                      ? "Administrator queue — click any request to inspect"
                      : "Click any request to inspect its status pipeline and audit history"}
                  </p>
                </div>
                {isAdmin && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6F27A] px-3 py-1 text-[11px] font-bold text-[#143A2B]">
                    <ShieldCheck className="h-3 w-3" /> Admin
                  </span>
                )}
              </div>

              {pickups.length ? (
                <div className="space-y-3">
                  {pickups.map((p, i) => (
                    <motion.div
                      key={p.id}
                      initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      viewport={{ once: true, margin: "-40px" }}
                      transition={{ duration: 0.5, ease: EASE, delay: i * 0.04 }}
                      whileHover={{ x: 4 }}
                    >
                      <Link
                        to={`/pickups/${p.id}`}
                        className="group block rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4 transition-colors hover:border-[#3E8E63] hover:bg-white"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
                              <Truck className="h-5 w-5" />
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-display text-sm font-bold text-[#143A2B]">
                                  #{p.id} {p.category_name}
                                </span>
                                <DemoBadge show={p.is_demo_data} />
                              </div>
                              <p className="mt-0.5 text-xs text-[#6B776E]">
                                {p.quantity} {p.unit} • {p.request_type.replaceAll("_", " ")} • {p.city}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge value={p.status} />
                            <ChevronRight className="h-4 w-4 text-[#6B776E] transition-transform group-hover:translate-x-0.5" />
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#1E2A22]/5 pt-2.5 text-[11px] text-[#6B776E]">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-[#3E8E63]" />
                            {p.preferred_window || "Flexible window"}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-[#3E8E63]" />
                            {new Date(p.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Truck}
                  title="No pickup requests yet"
                  description="Use the form on the left to submit your first waste collection request."
                />
              )}
            </div>
          </Reveal>
        </div>
      </div>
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
      {/* ── Back link ── */}
      <motion.div initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        <Link
          to="/pickups"
          className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#3E8E63] transition hover:text-[#143A2B]"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          Back to Pickup Requests
        </Link>
      </motion.div>

      {/* ── Main detail card ── */}
      <motion.div
        initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.7, ease: EASE }}
        className="relative overflow-hidden rounded-[28px] border border-[#1E2A22]/10 bg-white p-6 sm:p-8"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#D6F27A]/20 blur-3xl" />

        <div className="relative">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">
                Pickup Request
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold leading-[1.1] tracking-[-0.02em] text-[#143A2B] sm:text-3xl">
                #{pickup.id} — <span className="italic font-serif text-[#3E8E63]">{pickup.category_name}</span>
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#6B776E]">
                <Package className="h-3.5 w-3.5 text-[#3E8E63]" />
                {pickup.quantity} {pickup.unit}
                <span className="text-[#1E2A22]/20">•</span>
                <MapPin className="h-3.5 w-3.5 text-[#3E8E63]" />
                {pickup.city}
                {pickup.is_demo_data && (
                  <>
                    <span className="text-[#1E2A22]/20">•</span>
                    <DemoBadge show={pickup.is_demo_data} />
                  </>
                )}
              </p>
            </div>
            <Badge value={pickup.status} />
          </div>

          {/* Status tracker */}
          <div className="mt-7">
            <PickupStatusTracker currentStatus={pickup.status} />
          </div>

          {/* Info grid */}
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {[
              { icon: ClipboardList, label: "Request Type", value: pickup.request_type.replaceAll("_", " ") },
              { icon: MapPin, label: "Address", value: `${pickup.pickup_address}, ${pickup.city}` },
              { icon: Clock, label: "Preferred Window", value: pickup.preferred_window || "Flexible" },
              ...(pickup.scheduled_for
                ? [{ icon: Calendar, label: "Scheduled For", value: new Date(pickup.scheduled_for).toLocaleString() }]
                : []),
            ].map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="flex items-start gap-3 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A]">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                    {label}
                  </p>
                  <p className="mt-0.5 break-words text-sm font-medium capitalize text-[#143A2B]">
                    {value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Photo */}
          {pickup.photo && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE, delay: 0.15 }}
              className="mt-5 overflow-hidden rounded-[24px] border border-[#1E2A22]/10"
            >
              <img src={pickup.photo} alt="Pickup item" className="max-h-72 w-full object-cover" />
            </motion.div>
          )}

          {/* Disclaimer */}
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#3E8E63]" />
            <p className="text-xs leading-relaxed text-[#4E5A51]">{pickup.service_disclaimer}</p>
          </div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -8 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="mt-4"
              >
                <ErrorAlert message={error} onClose={() => setError("")} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Cancel button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={cancel}
            disabled={cancelling}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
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
      </motion.div>

      {/* ── Admin status transition ── */}
      <AnimatePresence>
        {isAdmin && (
          <motion.div
            initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
            className="relative overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white p-6"
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#D6F27A]/25 blur-3xl" />

            <div className="relative">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h3 className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-[#143A2B]">
                    <ShieldCheck className="h-5 w-5 text-[#3E8E63]" />
                    Administrator Status Transition
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B776E]">
                    Updates write an immutable audit entry and notify the citizen
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6F27A] px-3 py-1 text-[11px] font-bold text-[#143A2B]">
                  <Zap className="h-3 w-3" /> Admin only
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                    New Status
                  </label>
                  <select
                    value={statusVal}
                    onChange={(e) => setStatusVal(e.target.value)}
                    className={`${INPUT} appearance-none px-3.5 py-2.5`}
                  >
                    {statuses.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                    Scheduled For (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    className={`${INPUT} px-3.5 py-2.5`}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                    Audit Note
                  </label>
                  <input
                    placeholder="Audit note / outcome"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className={`${INPUT} px-3.5 py-2.5`}
                  />
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={updateStatus}
                disabled={updating}
                className="group mt-4 inline-flex items-center gap-2 rounded-xl bg-[#143A2B] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] disabled:opacity-50"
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
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Audit timeline ── */}
      <Reveal delay={0.15}>
        <div className="rounded-[24px] border border-[#1E2A22]/10 bg-white p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h3 className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-[#143A2B]">
                <History className="h-5 w-5 text-[#3E8E63]" />
                Audit Timeline
              </h3>
              <p className="mt-0.5 text-xs text-[#6B776E]">
                Immutable record of every status change
              </p>
            </div>
            <span className="rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-1 text-[11px] font-semibold text-[#143A2B]">
              {(pickup.status_history || []).length} entries
            </span>
          </div>

          {(pickup.status_history || []).length ? (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-[19px] top-2 bottom-2 w-px bg-gradient-to-b from-[#D6F27A] via-[#3E8E63] to-transparent" />

              <div className="space-y-3">
                {(pickup.status_history || []).map((h, i) => (
                  <motion.div
                    key={h.id}
                    initial={{ opacity: 0, x: -16, filter: "blur(6px)" }}
                    whileInView={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.5, ease: EASE, delay: i * 0.06 }}
                    className="relative flex items-start gap-4 pl-0"
                  >
                    {/* Dot */}
                    <span className="relative z-10 mt-3 flex h-3 w-3 shrink-0 items-center justify-center rounded-full border-2 border-[#143A2B] bg-[#D6F27A]" />

                    <div className="flex-1 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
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
  );
}