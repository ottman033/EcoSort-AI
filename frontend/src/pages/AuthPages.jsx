import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, CheckCircle2, Leaf, Eye, EyeOff, Lock, User,
  Mail, MapPin, ShieldCheck, Sparkles, AlertTriangle, ArrowRight,
  Fingerprint, Database, Trash2, Cpu,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiBaseUrl } from "../services/api";
import { DemoBadge, ErrorAlert } from "../components/common/UI";

/* ─────────────────────────  MOTION  ───────────────────────── */

const EASE = [0.22, 1, 0.36, 1];

const rise = {
  hidden: { opacity: 0, y: 24, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.08 } },
};

/* ─────────────────────────  INPUT PRIMITIVE  ───────────────────────── */

function Field({ icon: Icon, label, error, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      {label && (
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
          {label}
        </label>
      )}
      <motion.div
        animate={{
          boxShadow: focused
            ? "0 0 0 4px rgba(62,142,99,0.12)"
            : "0 0 0 0px rgba(62,142,99,0)",
        }}
        transition={{ duration: 0.25, ease: EASE }}
        className={`relative flex items-center rounded-xl border bg-white transition-colors ${
          error ? "border-red-300" : focused ? "border-[#3E8E63]" : "border-[#1E2A22]/10"
        }`}
      >
        {Icon && (
          <Icon
            className={`pointer-events-none absolute left-3.5 h-4 w-4 transition-colors ${
              focused ? "text-[#3E8E63]" : "text-[#6B776E]"
            }`}
          />
        )}
        <input
          {...props}
          onFocus={(e) => { setFocused(true); props.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); props.onBlur?.(e); }}
          className={`w-full rounded-xl bg-transparent py-3 text-sm text-[#143A2B] placeholder:text-[#6B776E]/60 outline-none ${
            Icon ? "pl-10" : "pl-3.5"
          } pr-10`}
        />
      </motion.div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

function PasswordField({ value, onChange, placeholder, show, setShow }) {
  return (
    <div className="relative">
      <Field
        icon={Lock}
        type={show ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B776E] transition hover:text-[#143A2B]"
        tabIndex={-1}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

/* ─────────────────────────  AUTH SHELL  ───────────────────────── */

function AuthShell({ title, subtitle, children, mode = "login" }) {
  return (
    <div className="grid min-h-screen bg-[#F4F1E8] lg:grid-cols-12">
      {/* LEFT — dark forest panel */}
      <motion.aside
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: EASE }}
        className="relative hidden overflow-hidden bg-[#143A2B] p-12 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between"
      >
        {/* Ambient background */}
        <motion.div
          animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#D6F27A]/15 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -24, 0], y: [0, 20, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-[#3E8E63]/40 blur-3xl"
        />

        {/* Rotating dashed ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
          className="pointer-events-none absolute right-12 top-1/2 hidden h-40 w-40 -translate-y-1/2 rounded-full border-2 border-dashed border-[#D6F27A]/20 xl:block"
        />

        {/* Logo */}
        <motion.div variants={stagger} initial="hidden" animate="show" className="relative">
          <motion.div variants={rise}>
            <Link to="/" className="group inline-flex items-center gap-2.5 font-display text-lg font-bold text-white">
              <motion.span
                whileHover={{ rotate: -12, scale: 1.08 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D6F27A] text-[#143A2B]"
              >
                <Leaf className="h-5 w-5" />
              </motion.span>
              EcoSort AI
            </Link>
          </motion.div>
        </motion.div>

        {/* Hero copy */}
        <motion.div variants={stagger} initial="hidden" animate="show" className="relative">
          <motion.p variants={rise} className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D6F27A]">
            GenHacks 2026
          </motion.p>
          <motion.h2
            variants={rise}
            className="mt-3 font-display text-3xl font-bold leading-[1.1] tracking-[-0.02em] xl:text-4xl"
          >
            A smarter way to care for{" "}
            <span className="italic font-serif text-[#D6F27A]">what we leave behind.</span>
          </motion.h2>

          <motion.ul variants={stagger} className="mt-8 space-y-3 text-sm text-[#C5D4CA]">
            {[
              "PyTorch CLIP vision across 12 waste categories",
              "Auditable pickup requests & hotspot reports",
              "Autonomous LangGraph Python environmental agent",
            ].map((line) => (
              <motion.li key={line} variants={rise} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D6F27A]/20">
                  <CheckCircle2 className="h-3 w-3 text-[#D6F27A]" />
                </span>
                {line}
              </motion.li>
            ))}
          </motion.ul>
        </motion.div>

        {/* Footer line */}
        <motion.p
          variants={rise}
          initial="hidden"
          animate="show"
          className="relative text-xs text-[#8FA397]"
        >
          Real database records • Privacy-first coordinate obfuscation
        </motion.p>
      </motion.aside>

      {/* RIGHT — form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
          className="w-full max-w-md space-y-6"
        >
          {/* Mobile logo */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold text-[#143A2B] lg:hidden"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A]">
              <Leaf className="h-5 w-5" />
            </span>
            EcoSort AI
          </Link>

          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#3E8E63] transition hover:text-[#143A2B]"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
            Back to EcoSort AI
          </Link>

          {/* Form card */}
          <div className="relative overflow-hidden rounded-[28px] border border-[#1E2A22]/10 bg-white p-7 shadow-xl shadow-[#143A2B]/5 sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#D6F27A]/20 blur-3xl" />

            <div className="relative">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">
                {mode === "login" ? "Welcome back" : "Get started"}
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold leading-[1.1] tracking-[-0.02em] text-[#143A2B] sm:text-3xl">
                {title}
              </h1>
              <p className="mt-2 text-sm text-[#6B776E]">{subtitle}</p>

              <div className="mt-7">{children}</div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

/* ─────────────────────────  SUBMIT BUTTON  ───────────────────────── */

function SubmitButton({ busy, label, busyLabel, icon: Icon = ArrowRight }) {
  return (
    <motion.button
      type="submit"
      disabled={busy}
      whileHover={{ scale: busy ? 1 : 1.015 }}
      whileTap={{ scale: busy ? 1 : 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      className="group relative w-full overflow-hidden rounded-xl bg-[#143A2B] py-3 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] hover:shadow-xl hover:shadow-[#143A2B]/30 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span className="relative flex items-center justify-center gap-2">
        <AnimatePresence mode="wait" initial={false}>
          {busy ? (
            <motion.span
              key="busy"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="inline-flex items-center gap-2"
            >
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="inline-block h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
              />
              {busyLabel}
            </motion.span>
          ) : (
            <motion.span
              key="idle"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="inline-flex items-center gap-2"
            >
              {label}
              <Icon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </motion.button>
  );
}

/* ─────────────────────────  LOGIN PAGE  ───────────────────────── */

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(form);
      navigate("/dashboard");
    } catch (err) {
      const data = err.response?.data;
      const apiMsg =
        data?.non_field_errors?.[0] ||
        data?.detail ||
        (typeof data === "string" && data.includes("<html")
          ? `API misconfigured (${apiBaseUrl} returned HTML instead of JSON).`
          : null);
      setError(
        apiMsg ||
          (!err.response
            ? `Cannot reach API server (${apiBaseUrl}). Check backend status or CORS settings.`
            : err.message || "Invalid username or password.")
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      mode="login"
      title="Sign in to EcoSort AI"
      subtitle="Access your environmental activity hub, AI scanner, and civic tools."
    >
      <form onSubmit={submit} className="space-y-4">
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -8 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -8 }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              <ErrorAlert message={error} />
            </motion.div>
          )}
        </AnimatePresence>

        <Field
          icon={User}
          label="Username"
          required
          placeholder="your_username"
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
        />

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
            Password
          </label>
          <PasswordField
            placeholder="••••••••"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            show={showPw}
            setShow={setShowPw}
          />
        </div>

        <SubmitButton busy={busy} label="Sign in" busyLabel="Signing in..." />
      </form>

      {/* Demo accounts block */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE, delay: 0.3 }}
        className="relative mt-6 overflow-hidden rounded-2xl border border-[#E5D4A1] bg-gradient-to-br from-[#FDF8E8] to-[#F8F1DC] p-4"
      >
        <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#F5C97A]/20 blur-2xl" />
        <div className="relative">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7B5D12]">
              <Sparkles className="h-3.5 w-3.5" /> Demo Accounts
            </span>
            <DemoBadge text="Demo Only" />
          </div>
          <p className="mb-3 text-[11px] leading-relaxed text-[#7B5D12]/80">
            For hackathon testing. Click to autofill — no real credentials.
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              onClick={() => setForm({ username: "citizen_demo", password: "EcoDemo2026!" })}
              className="group flex items-center justify-between gap-2 rounded-xl border border-[#E5D4A1] bg-white px-3 py-2 text-left text-xs font-semibold text-[#202923] transition hover:border-[#D4B972] hover:bg-[#FAF6E8]"
            >
              <span>
                <span className="block text-[10px] font-medium uppercase tracking-wide text-[#7B5D12]/70">Citizen</span>
                citizen_demo
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#7B5D12] transition-transform group-hover:translate-x-0.5" />
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              onClick={() => setForm({ username: "env_admin_demo", password: "EcoAdmin2026!" })}
              className="group flex items-center justify-between gap-2 rounded-xl border border-[#E5D4A1] bg-white px-3 py-2 text-left text-xs font-semibold text-[#202923] transition hover:border-[#D4B972] hover:bg-[#FAF6E8]"
            >
              <span>
                <span className="block text-[10px] font-medium uppercase tracking-wide text-[#7B5D12]/70">Env Admin</span>
                env_admin_demo
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#7B5D12] transition-transform group-hover:translate-x-0.5" />
            </motion.button>
          </div>
        </div>
      </motion.div>

      <p className="mt-6 text-center text-xs text-[#6B776E]">
        New to EcoSort AI?{" "}
        <Link to="/register" className="font-semibold text-[#143A2B] hover:text-[#3E8E63] hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

/* ─────────────────────────  REGISTER PAGE  ───────────────────────── */

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "", email: "", password: "", city: "Casablanca", neighborhood: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      const data = err.response?.data;
      const firstErr =
        data && typeof data === "object"
          ? Object.values(data).flat()[0]
          : typeof data === "string" && data.includes("<html")
          ? `API misconfigured (${apiBaseUrl} returned HTML instead of JSON).`
          : !err.response
          ? `Cannot reach API server (${apiBaseUrl}). Check backend status or CORS settings.`
          : err.message || "Registration failed.";
      setError(String(firstErr));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      mode="register"
      title="Create Citizen Account"
      subtitle="Start identifying waste and tracking your environmental actions."
    >
      <form onSubmit={submit} className="space-y-4">
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -8 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -8 }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              <ErrorAlert message={error} />
            </motion.div>
          )}
        </AnimatePresence>

        <Field
          icon={User}
          label="Username"
          required
          placeholder="your_username"
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
        />

        <Field
          icon={Mail}
          label="Email address"
          type="email"
          required
          placeholder="you@example.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
            Password
          </label>
          <PasswordField
            placeholder="At least 8 characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            show={showPw}
            setShow={setShowPw}
          />
          <p className="mt-1.5 text-[11px] text-[#6B776E]">Minimum 8 characters.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field
            icon={MapPin}
            label="City"
            placeholder="City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
          <Field
            label="Neighborhood"
            placeholder="Neighborhood"
            value={form.neighborhood}
            onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
          />
        </div>

        <SubmitButton busy={busy} label="Create Account" busyLabel="Creating account..." />
      </form>

      <div className="mt-6 rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#3E8E63]" />
          <p className="text-xs leading-relaxed text-[#4E5A51]">
            Your data stays yours. Images are processed locally; coordinates are obfuscated before being shared.{" "}
            <Link to="/privacy" className="font-semibold text-[#143A2B] hover:underline">
              Read the privacy policy
            </Link>
          </p>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-[#6B776E]">
        Already registered?{" "}
        <Link to="/login" className="font-semibold text-[#143A2B] hover:text-[#3E8E63] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

/* ─────────────────────────  PRIVACY POLICY PAGE  ───────────────────────── */

const PRIVACY_SECTIONS = [
  {
    icon: Database,
    title: "Uploaded Waste Images",
    body: "Uploaded photos are validated for size, extension, MIME type, and Pillow binary integrity before being classified locally by PyTorch CLIP and linked only to your account.",
  },
  {
    icon: MapPin,
    title: "Location Privacy",
    body: "Problem report GPS coordinates are captured only with explicit user consent. Public map markers automatically obfuscate coordinates to ~1.1 km precision to protect residential addresses.",
  },
  {
    icon: Trash2,
    title: "Personal Deletion Controls",
    body: "You can permanently delete any personal scan record and its stored media file directly from Scan History or Scan Details.",
  },
  {
    icon: Cpu,
    title: "AI Feedback Governance",
    body: "Classification corrections are stored for administrator moderation and are never automatically used to alter production model weights.",
  },
];

export function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F4F1E8] px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-3xl space-y-8">
        {/* Back link */}
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#3E8E63] transition hover:text-[#143A2B]"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            Back to EcoSort AI
          </Link>
        </motion.div>

        {/* Header */}
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
          className="relative overflow-hidden rounded-[28px] border border-[#1E2A22]/10 bg-white p-8 shadow-xl shadow-[#143A2B]/5 sm:p-10"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#D6F27A]/25 blur-3xl" />
          <div className="relative">
            <motion.div
              variants={rise}
              className="inline-flex items-center gap-2 rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3.5 py-1.5 text-xs font-semibold text-[#143A2B]"
            >
              <Fingerprint className="h-3.5 w-3.5 text-[#3E8E63]" />
              Privacy & Data Processing Policy
            </motion.div>
            <motion.h1
              variants={rise}
              className="mt-4 font-display text-3xl font-bold leading-[1.05] tracking-[-0.02em] text-[#143A2B] sm:text-4xl"
            >
              How we handle your <span className="italic font-serif text-[#3E8E63]">images, location, and feedback</span>
            </motion.h1>
            <motion.p variants={rise} className="mt-3 max-w-xl text-sm leading-relaxed text-[#6B776E]">
              Transparent, auditable, and privacy-first. Every claim below is enforced by code, not just policy.
            </motion.p>
          </div>
        </motion.div>

        {/* Sections */}
        <div className="space-y-4">
          {PRIVACY_SECTIONS.map(({ icon: Icon, title, body }, idx) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
              whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6, ease: EASE, delay: idx * 0.08 }}
              whileHover={{ y: -4 }}
              className="group relative overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white p-6 transition-shadow hover:shadow-2xl hover:shadow-[#143A2B]/10 sm:p-8"
            >
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xs font-bold text-[#3E8E63]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">
                      {title}
                    </h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#4E5A51]">{body}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Footer card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: EASE }}
          className="relative overflow-hidden rounded-[24px] bg-[#143A2B] p-6 text-white sm:p-8"
        >
          <motion.div
            animate={{ x: [0, 24, 0], y: [0, -16, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#D6F27A]/20 blur-3xl"
          />
          <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-lg font-bold tracking-tight">
                Questions about your data?
              </h3>
              <p className="mt-1 max-w-lg text-sm text-[#C5D4CA]">
                Every scan can be permanently deleted from your account. We never sell, share, or train public models on your data.
              </p>
            </div>
            <Link
              to="/register"
              className="group inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#D6F27A] px-5 py-2.5 text-sm font-bold text-[#143A2B] transition hover:bg-[#E4FA92] hover:shadow-lg hover:shadow-[#D6F27A]/30"
            >
              Create account <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}