import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { Skeleton } from "./Motion";

export function Surface({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-[#E2E6DC] bg-white p-6 ${className}`}>
      {(title || action) && (
        <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-display text-base font-semibold text-[#202923]">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-[#78857C]">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export const Card = Surface;

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6DC] pb-5">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#174D38]">{eyebrow}</p>
        )}
        <h1 className="mt-1 font-display text-2xl font-bold text-[#202923] sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-[#78857C]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = false }) {
  return (
    <div className={`rounded-2xl border p-5 transition-colors ${accent ? "border-[#174D38] bg-[#174D38] text-white" : "border-[#E2E6DC] bg-white text-[#202923]"}`}>
      <div className={`flex items-center justify-between text-xs font-medium ${accent ? "text-[#C7E88B]" : "text-[#78857C]"}`}>
        <span>{label}</span>
        {Icon && <Icon className="h-4 w-4" />}
      </div>
      <div className="mt-3 font-display text-3xl font-bold tracking-tight">{value}</div>
      {hint && <p className={`mt-1 text-xs ${accent ? "text-[#A8C5A0]" : "text-[#78857C]"}`}>{hint}</p>}
    </div>
  );
}

const STATUS_MAP = {
  completed: "bg-[#E7F3E9] text-[#174D38] border-[#BBD7C2]",
  resolved: "bg-[#E7F3E9] text-[#174D38] border-[#BBD7C2]",
  available: "bg-[#E7F3E9] text-[#174D38] border-[#BBD7C2]",
  verified: "bg-[#E7F3E9] text-[#174D38] border-[#BBD7C2]",
  high: "bg-[#E7F3E9] text-[#174D38] border-[#BBD7C2]",
  validated: "bg-[#E7F3E9] text-[#174D38] border-[#BBD7C2]",
  scheduled: "bg-[#EDF2F7] text-[#2B4C65] border-[#CBD8E4]",
  assigned: "bg-[#EDF2F7] text-[#2B4C65] border-[#CBD8E4]",
  in_progress: "bg-[#FEF6E6] text-[#8A5A10] border-[#F0D9A8]",
  under_review: "bg-[#FEF6E6] text-[#8A5A10] border-[#F0D9A8]",
  under_discussion: "bg-[#FEF6E6] text-[#8A5A10] border-[#F0D9A8]",
  medium: "bg-[#FEF6E6] text-[#8A5A10] border-[#F0D9A8]",
  submitted: "bg-[#F1F3EE] text-[#4E5A51] border-[#DCE1D6]",
  draft: "bg-[#F1F3EE] text-[#4E5A51] border-[#DCE1D6]",
  pending: "bg-[#F1F3EE] text-[#4E5A51] border-[#DCE1D6]",
  rejected: "bg-[#FCECEC] text-[#9B2C2C] border-[#F2C6C6]",
  rejected_duplicate: "bg-[#FCECEC] text-[#9B2C2C] border-[#F2C6C6]",
  low: "bg-[#FCECEC] text-[#9B2C2C] border-[#F2C6C6]",
  cancelled: "bg-[#EFEFEF] text-[#666E68] border-[#DCDCDC]",
  withdrawn: "bg-[#EFEFEF] text-[#666E68] border-[#DCDCDC]",
};

export function Badge({ value, label }) {
  const cls = STATUS_MAP[value] || "bg-[#F1F3EE] text-[#4E5A51] border-[#DCE1D6]";
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${cls}`}>
      {(label || String(value || "")).replaceAll("_", " ")}
    </span>
  );
}

export function DemoBadge({ show = true, text = "Demo Data" }) {
  if (!show) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#E5D4A1] bg-[#FDF8E8] px-2.5 py-0.5 text-[11px] font-medium text-[#7B5D12]">
      <Info className="h-3 w-3" /> {text}
    </span>
  );
}

export function ErrorAlert({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="flex items-start justify-between gap-2 rounded-xl border border-[#F2C6C6] bg-[#FCECEC] px-3.5 py-2.5 text-sm text-[#9B2C2C]">
      <div className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onClose && <button type="button" onClick={onClose}><X className="h-4 w-4" /></button>}
    </div>
  );
}

export function SuccessAlert({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="flex items-start justify-between gap-2 rounded-xl border border-[#BBD7C2] bg-[#E7F3E9] px-3.5 py-2.5 text-sm text-[#174D38]">
      <div className="flex items-start gap-2">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onClose && <button type="button" onClick={onClose}><X className="h-4 w-4" /></button>}
    </div>
  );
}

export function Loading({ label = "Loading..." }) {
  return (
    <div className="space-y-4 py-4" aria-label={label}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D3DACD] bg-[#FAFBF7] px-6 py-12 text-center">
      {Icon && <Icon className="h-8 w-8 text-[#78857C]" />}
      <h3 className="mt-3 font-display text-sm font-semibold text-[#202923]">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-xs text-[#78857C]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SchemaForm({ fields = [], values, onChange, onSubmit, submitLabel = "Submit", busy = false, children }) {
  const cls =
    "w-full rounded-xl border border-[#D7DDD1] bg-white px-3.5 py-2.5 text-sm text-[#202923] placeholder:text-[#9AA59D] transition focus:border-[#174D38] focus:outline-none focus:ring-2 focus:ring-[#174D38]/15";
  return (
    <form onSubmit={onSubmit} className="space-y-3.5 text-sm">
      {fields.map((f) => {
        const val = values[f.name] ?? "";
        const set = (v) => onChange({ ...values, [f.name]: v });
        return (
          <div key={f.name}>
            <label className="mb-1 block text-xs font-semibold text-[#4E5A51]">
              {f.label}{f.required ? " *" : ""}
            </label>
            {f.type === "select" ? (
              <select required={f.required} value={val} onChange={(e) => set(e.target.value)} className={cls}>
                {(f.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : f.type === "textarea" ? (
              <textarea required={f.required} placeholder={f.label} value={val} onChange={(e) => set(e.target.value)} className={cls} rows={3} />
            ) : (
              <input type={f.type || "text"} step={f.step} min={f.min} required={f.required} placeholder={f.label} value={val} onChange={(e) => set(e.target.value)} className={cls} />
            )}
          </div>
        );
      })}
      {children}
      <button
        disabled={busy}
        className="w-full rounded-xl bg-[#174D38] py-2.5 text-sm font-semibold text-white transition hover:bg-[#103828] active:scale-[0.99] disabled:opacity-50"
      >
        {busy ? "Processing..." : submitLabel}
      </button>
    </form>
  );
}
