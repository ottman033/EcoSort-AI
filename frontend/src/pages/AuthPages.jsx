import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Leaf } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { PageShell } from "../components/common/Motion";
import { DemoBadge, ErrorAlert, Surface } from "../components/common/UI";

const INPUT_CLS =
  "w-full rounded-xl border border-[#D7DDD1] bg-white px-3.5 py-2.5 text-sm text-[#202923] placeholder:text-[#9AA59D] focus:border-[#174D38] focus:outline-none focus:ring-2 focus:ring-[#174D38]/15";

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen bg-[#F7F8F3] lg:grid-cols-12">
      <div className="hidden flex-col justify-between bg-[#174D38] p-12 text-white lg:col-span-5 lg:flex">
        <Link to="/" className="flex items-center gap-2.5 font-display text-lg font-bold text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C7E88B] text-[#174D38]">
            <Leaf className="h-5 w-5" />
          </span>
          EcoSort AI
        </Link>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C7E88B]">GenHacks 2026</p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight">
            A smarter way to care for what we leave behind.
          </h2>
          <ul className="mt-6 space-y-3 text-sm text-[#D6E6DC]">
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#C7E88B]" /> PyTorch CLIP vision across 12 waste categories</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#C7E88B]" /> Auditable pickup requests & hotspot reports</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#C7E88B]" /> Autonomous LangGraph Python environmental agent</li>
          </ul>
        </div>
        <p className="text-xs text-[#A8C5A0]">Real database records • Privacy-first coordinate obfuscation</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <PageShell className="w-full max-w-md space-y-5">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174D38] hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to EcoSort AI
          </Link>
          <Surface title={title} subtitle={subtitle}>
            {children}
          </Surface>
        </PageShell>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(form);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.non_field_errors?.[0] || "Invalid username or password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Sign in to EcoSort AI" subtitle="Access your environmental activity hub, AI scanner, and civic tools.">
      <form onSubmit={submit} className="space-y-3.5">
        <ErrorAlert message={error} />
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#4E5A51]">Username</label>
          <input required placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={INPUT_CLS} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#4E5A51]">Password</label>
          <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={INPUT_CLS} />
        </div>
        <button disabled={busy} className="w-full rounded-xl bg-[#174D38] py-2.5 text-sm font-semibold text-white transition hover:bg-[#103828] disabled:opacity-50">
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="mt-5 rounded-xl border border-[#E5D4A1] bg-[#FDF8E8] p-3.5 text-xs text-[#7B5D12]">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-semibold">Demo Accounts (Hackathon Testing)</span>
          <DemoBadge text="Demo Only" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setForm({ username: "citizen_demo", password: "EcoDemo2026!" })} className="rounded-lg border border-[#E5D4A1] bg-white px-3 py-1.5 font-semibold text-[#202923] hover:bg-[#FAF6E8]">
            Fill Citizen Demo
          </button>
          <button type="button" onClick={() => setForm({ username: "env_admin_demo", password: "EcoAdmin2026!" })} className="rounded-lg border border-[#E5D4A1] bg-white px-3 py-1.5 font-semibold text-[#202923] hover:bg-[#FAF6E8]">
            Fill Env Admin Demo
          </button>
        </div>
      </div>

      <p className="mt-5 text-center text-xs text-[#78857C]">
        New to EcoSort AI? <Link to="/register" className="font-semibold text-[#174D38] hover:underline">Create an account</Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "", city: "Casablanca", neighborhood: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      const data = err.response?.data;
      const firstErr = data && typeof data === "object" ? Object.values(data).flat()[0] : "Registration failed.";
      setError(String(firstErr));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create Citizen Account" subtitle="Start identifying waste and tracking your environmental actions.">
      <form onSubmit={submit} className="space-y-3.5">
        <ErrorAlert message={error} />
        <input required placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={INPUT_CLS} />
        <input required type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={INPUT_CLS} />
        <input required type="password" minLength={8} placeholder="Password (min 8 characters)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={INPUT_CLS} />
        <div className="grid grid-cols-2 gap-2.5">
          <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={INPUT_CLS} />
          <input placeholder="Neighborhood" value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} className={INPUT_CLS} />
        </div>
        <button disabled={busy} className="w-full rounded-xl bg-[#174D38] py-2.5 text-sm font-semibold text-white transition hover:bg-[#103828] disabled:opacity-50">
          {busy ? "Creating account..." : "Create Account"}
        </button>
      </form>
      <p className="mt-5 text-center text-xs text-[#78857C]">
        Already registered? <Link to="/login" className="font-semibold text-[#174D38] hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}

export function PrivacyPolicyPage() {
  return (
    <PageShell className="mx-auto max-w-3xl px-4 py-10 space-y-5">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#174D38] hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to EcoSort AI
      </Link>
      <Surface title="Privacy & Data Processing Policy" subtitle="Transparent handling of images, location coordinates, and AI feedback">
        <div className="space-y-4 text-sm leading-relaxed text-[#4E5A51]">
          <div>
            <h3 className="font-semibold text-[#202923]">1. Uploaded Waste Images</h3>
            <p className="mt-1">Uploaded photos are validated for size, extension, MIME type, and Pillow binary integrity before being classified locally by PyTorch CLIP and linked only to your account.</p>
          </div>
          <div>
            <h3 className="font-semibold text-[#202923]">2. Location Privacy</h3>
            <p className="mt-1">Problem report GPS coordinates are captured only with explicit user consent. Public map markers automatically obfuscate coordinates to ~1.1 km precision to protect residential addresses.</p>
          </div>
          <div>
            <h3 className="font-semibold text-[#202923]">3. Personal Deletion Controls</h3>
            <p className="mt-1">You can permanently delete any personal scan record and its stored media file directly from Scan History or Scan Details.</p>
          </div>
          <div>
            <h3 className="font-semibold text-[#202923]">4. AI Feedback Governance</h3>
            <p className="mt-1">Classification corrections are stored for administrator moderation and are never automatically used to alter production model weights.</p>
          </div>
        </div>
      </Surface>
    </PageShell>
  );
}
