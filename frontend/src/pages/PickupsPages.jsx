import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, Clock, Truck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { pickupApi, schemaApi } from "../services/api";
import { PageShell } from "../components/common/Motion";
import {
  Badge, DemoBadge, EmptyState, ErrorAlert, Loading, PageHeader, SchemaForm, SuccessAlert, Surface,
} from "../components/common/UI";

const TRACKER_STEPS = [
  { key: "submitted", label: "Submitted" },
  { key: "under_review", label: "Under Review" },
  { key: "scheduled", label: "Scheduled" },
  { key: "in_progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
];

function PickupStatusTracker({ currentStatus }) {
  const activeIdx = TRACKER_STEPS.findIndex((s) => s.key === currentStatus);
  const isTerminalAlt = currentStatus === "cancelled" || currentStatus === "rejected";

  return (
    <div className="rounded-2xl border border-[#E2E6DC] bg-[#FAFBF7] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {TRACKER_STEPS.map((step, idx) => {
          const done = !isTerminalAlt && activeIdx >= idx;
          const isCurrent = step.key === currentStatus;
          return (
            <div key={step.key} className="flex flex-1 items-center gap-2 min-w-[110px]">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                  done
                    ? "bg-[#174D38] text-[#C7E88B]"
                    : "border border-[#CFD7C9] bg-white text-[#78857C]"
                }`}
              >
                {done && !isCurrent ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </span>
              <span className={`text-xs font-semibold ${done ? "text-[#174D38]" : "text-[#78857C]"}`}>
                {step.label}
              </span>
              {idx < TRACKER_STEPS.length - 1 && (
                <div className={`hidden h-0.5 flex-1 sm:block ${activeIdx > idx && !isTerminalAlt ? "bg-[#174D38]" : "bg-[#DCE2D6]"}`} />
              )}
            </div>
          );
        })}
      </div>
      {isTerminalAlt && (
        <p className="mt-3 text-xs font-semibold text-[#9B2C2C]">
          Current status: {currentStatus.replaceAll("_", " ")} (workflow closed).
        </p>
      )}
    </div>
  );
}

export function PickupsPage() {
  const { isAdmin } = useAuth();
  const [params] = useSearchParams();
  const [pickups, setPickups] = useState([]);
  const [fields, setFields] = useState([]);
  const [photo, setPhoto] = useState(null);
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
      setSuccess("Pickup request submitted and logged in audit history.");
      load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not submit pickup request.");
    }
  };

  if (loading) return <Loading label="Loading pickup requests..." />;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Collection Workflow"
        title="Waste Pickup Requests"
        description="Turn scanned recyclables, e-waste, or bulky items into tracked collection requests managed by authorized administrators."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Surface title="Create Pickup Request" className="lg:col-span-5">
          <div className="space-y-3">
            <ErrorAlert message={error} onClose={() => setError("")} />
            <SuccessAlert message={success} onClose={() => setSuccess("")} />
            <SchemaForm fields={fields} values={form} onChange={setForm} onSubmit={submit} submitLabel="Submit Pickup Request">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4E5A51]">Optional Supporting Photo</label>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] || null)} className="text-xs text-[#4E5A51]" />
              </div>
            </SchemaForm>
          </div>
        </Surface>

        <div className="lg:col-span-7">
          <Surface title={isAdmin ? "All Pickup Requests (Admin Queue)" : "Your Pickup Requests"} subtitle="Click any request to inspect its status pipeline and audit history">
            {pickups.length ? (
              <div className="space-y-3">
                {pickups.map((p) => (
                  <Link key={p.id} to={`/pickups/${p.id}`} className="block rounded-2xl border border-[#E2E6DC] bg-[#FAFBF7] p-4 transition hover:border-[#174D38] hover:bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#202923]">#{p.id} {p.category_name}</span>
                        <DemoBadge show={p.is_demo_data} />
                      </div>
                      <Badge value={p.status} />
                    </div>
                    <p className="mt-1.5 text-xs text-[#5D6A61]">
                      {p.quantity} {p.unit} • {p.request_type.replaceAll("_", " ")} • {p.city}
                    </p>
                    <div className="mt-2.5 flex items-center gap-3 text-[11px] text-[#78857C]">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {p.preferred_window || "Flexible window"}</span>
                      <span>• {new Date(p.created_at).toLocaleDateString()}</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState icon={Truck} title="No pickup requests yet" description="Use the form on the left to submit your first waste collection request." />
            )}
          </Surface>
        </div>
      </div>
    </PageShell>
  );
}

export function PickupDetailPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const [pickup, setPickup] = useState(null);
  const [statuses, setStatuses] = useState([]);
  const [statusVal, setStatusVal] = useState("under_review");
  const [note, setNote] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    pickupApi.get(id).then(({ data }) => setPickup(data));
    schemaApi.get().then(({ data }) => setStatuses(data.choices?.pickup_statuses || []));
  };
  useEffect(load, [id]);

  const updateStatus = async () => {
    setError("");
    try {
      const payload = { status: statusVal, note };
      if (scheduledFor) payload.scheduled_for = new Date(scheduledFor).toISOString();
      await pickupApi.updateStatus(id, payload);
      setNote("");
      load();
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid transition.");
    }
  };

  if (!pickup) return <Loading label="Loading pickup request..." />;

  return (
    <PageShell className="space-y-5">
      <Link to="/pickups" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#174D38] hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Pickup Requests
      </Link>

      <Surface title={`Pickup Request #${pickup.id} – ${pickup.category_name}`} subtitle={`${pickup.quantity} ${pickup.unit} • ${pickup.city}`} action={<Badge value={pickup.status} />}>
        <div className="space-y-5">
          <PickupStatusTracker currentStatus={pickup.status} />

          <div className="grid gap-4 text-sm text-[#4E5A51] sm:grid-cols-2">
            <div><strong className="text-[#202923]">Request Type:</strong> {pickup.request_type.replaceAll("_", " ")}</div>
            <div><strong className="text-[#202923]">Address:</strong> {pickup.pickup_address}, {pickup.city}</div>
            <div><strong className="text-[#202923]">Preferred Window:</strong> {pickup.preferred_window || "Flexible"}</div>
            {pickup.scheduled_for && <div><strong className="text-[#202923]">Scheduled For:</strong> {new Date(pickup.scheduled_for).toLocaleString()}</div>}
          </div>

          {pickup.photo && <img src={pickup.photo} alt="Pickup item" className="max-h-56 rounded-2xl border border-[#E2E6DC] object-contain" />}

          <p className="rounded-xl border border-[#E2E6DC] bg-[#F7F8F3] p-3 text-xs text-[#5D6A61]">{pickup.service_disclaimer}</p>
          <ErrorAlert message={error} onClose={() => setError("")} />

          <button
            onClick={() => pickupApi.cancel(id, "Cancelled by user.").then(load).catch((e) => setError(e.response?.data?.detail || "Cannot cancel."))}
            className="rounded-xl border border-[#F2C6C6] px-4 py-2 text-xs font-semibold text-[#9B2C2C] transition hover:bg-[#FCECEC]"
          >
            Cancel Request
          </button>
        </div>
      </Surface>

      {isAdmin && (
        <Surface title="Administrator Status Transition" subtitle="Updates write an immutable audit entry and notify the citizen">
          <div className="grid gap-3 sm:grid-cols-3 text-sm">
            <select value={statusVal} onChange={(e) => setStatusVal(e.target.value)} className="rounded-xl border border-[#D7DDD1] bg-white px-3 py-2">
              {statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <input type="datetime-local" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} className="rounded-xl border border-[#D7DDD1] bg-white px-3 py-2" />
            <input placeholder="Audit note / outcome" value={note} onChange={(e) => setNote(e.target.value)} className="rounded-xl border border-[#D7DDD1] bg-white px-3 py-2" />
          </div>
          <button onClick={updateStatus} className="mt-3 rounded-xl bg-[#174D38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#103828]">
            Apply Transition
          </button>
        </Surface>
      )}

      <Surface title="Audit Timeline">
        <div className="space-y-2.5 text-xs">
          {(pickup.status_history || []).map((h) => (
            <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EEF1EA] bg-[#FAFBF7] p-3">
              <span>
                <strong className="text-[#174D38]">{h.from_status || "new"} → {h.to_status}</strong>{" "}
                <span className="text-[#78857C]">by {h.changed_by_username}</span> — {h.note}
              </span>
              <span className="text-[#78857C]">{new Date(h.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </Surface>
    </PageShell>
  );
}
