import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Compass, MapPin, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { reportApi, schemaApi } from "../services/api";
import { PageShell } from "../components/common/Motion";
import {
  Badge, DemoBadge, EmptyState, ErrorAlert, Loading, PageHeader, SchemaForm, SuccessAlert, Surface,
} from "../components/common/UI";

function HotspotCoordinatePlot({ markers = [] }) {
  const pts = markers.filter((m) => m.latitude != null && m.longitude != null);
  if (!pts.length) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-[#D7DDD1] bg-[#FAFBF7] text-xs text-[#78857C]">
        No geolocated markers match the current filters.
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
    <div className="relative h-64 overflow-hidden rounded-2xl border border-[#D8E0D2] bg-[#EFF3EA]">
      <svg viewBox="0 0 600 260" className="h-full w-full">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#DCE3D6" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="600" height="260" fill="url(#grid)" />
        {pts.map((p) => {
          const x = ((p.longitude - minLng) / Math.max(0.01, maxLng - minLng)) * 520 + 40;
          const y = 220 - ((p.latitude - minLat) / Math.max(0.01, maxLat - minLat)) * 180;
          const isHigh = p.priority_score >= 45;
          return (
            <g key={p.id}>
              <circle cx={x} cy={y} r={isHigh ? 10 : 7} fill={isHigh ? "#9B2C2C" : "#174D38"} opacity="0.88" />
              <text x={x + 12} y={y + 4} fontSize="10" fill="#202923" fontWeight="600">
                #{p.id} {p.area_name || p.city}
              </text>
            </g>
          );
        })}
      </svg>
      <span className="absolute bottom-2.5 right-3 rounded-lg bg-white/90 px-2.5 py-1 text-[10px] font-medium text-[#5D6A61]">
        Privacy-obfuscated public grid (~1.1 km)
      </span>
    </div>
  );
}

export function ReportsMapPage() {
  const { isAdmin } = useAuth();
  const [reports, setReports] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [markers, setMarkers] = useState([]);
  const [city, setCity] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [viewMode, setViewMode] = useState("split");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([reportApi.list({ city, status: statusFilter }), reportApi.map({ city, status: statusFilter })])
      .then(([r, m]) => {
        setReports(r.data.results || []);
        setHotspots(m.data.hotspots || []);
        setMarkers(m.data.markers || []);
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  if (loading) return <Loading label="Loading environmental problem reports..." />;

  return (
    <PageShell className="space-y-6">
      <PageHeader
        eyebrow="Civic Reporting"
        title="Environmental Problem Reports"
        description="Track illegal dumping, overflowing public bins, and neighborhood hotspots with explainable priority scores."
        actions={
          <Link to="/reports/new" className="inline-flex items-center gap-1.5 rounded-xl bg-[#174D38] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#103828]">
            <Plus className="h-4 w-4 text-[#C7E88B]" /> Submit Report
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Filter by city..." className="rounded-xl border border-[#D7DDD1] bg-white px-3.5 py-2 text-sm" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-[#D7DDD1] bg-white px-3 py-2 text-sm">
            <option value="">All statuses</option>
            <option value="submitted">Submitted</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
          <button onClick={load} className="rounded-xl bg-[#202923] px-4 py-2 text-xs font-semibold text-white">Apply Filters</button>
        </div>
        <div className="inline-flex rounded-xl border border-[#D7DDD1] bg-white p-1 text-xs">
          {["split", "map", "list"].map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`rounded-lg px-3 py-1 font-semibold capitalize ${viewMode === mode ? "bg-[#174D38] text-white" : "text-[#78857C]"}`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {viewMode !== "list" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Surface title="Privacy-Aware Map" subtitle="Public coordinates automatically rounded to protect residential privacy" className="lg:col-span-7">
            <HotspotCoordinatePlot markers={markers} />
          </Surface>
          <Surface title="Aggregated Area Hotspots" subtitle="Calculated from non-duplicate reports" className="lg:col-span-5">
            {hotspots.length ? (
              <div className="space-y-2.5">
                {hotspots.map((h) => (
                  <div key={`${h.city}-${h.area_name}`} className="flex items-center justify-between rounded-xl border border-[#E2E6DC] bg-[#FAFBF7] p-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#202923]"><MapPin className="inline h-3.5 w-3.5 text-[#174D38]" /> {h.area_name}, {h.city}</p>
                      <p className="mt-0.5 text-[#78857C]">Total: {h.report_count} • Avg priority: {h.avg_priority}</p>
                    </div>
                    <span className="rounded-full bg-[#FCECEC] px-2.5 py-0.5 font-bold text-[#9B2C2C]">{h.open_count} open</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#78857C]">No hotspots found for this filter.</p>
            )}
          </Surface>
        </div>
      )}

      {viewMode !== "map" && (
        <Surface title={`Reported Issues (${reports.length})`}>
          {reports.length ? (
            <div className="space-y-3">
              {reports.map((r) => (
                <div key={r.id} className="rounded-2xl border border-[#E2E6DC] bg-[#FAFBF7] p-4 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-bold text-[#202923]">#{r.id} {r.title}</span>
                      <DemoBadge show={r.is_demo_data} />
                      {r.suspected_duplicate_of && <Badge value="rejected_duplicate" label={`Suspected dup of #${r.suspected_duplicate_of}`} />}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-white px-2.5 py-0.5 text-xs font-semibold text-[#174D38] border border-[#D4DFCD]">
                        Priority {r.priority_score}
                      </span>
                      <Badge value={r.status} />
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4E5A51]">{r.description}</p>
                  <p className="mt-2 text-[11px] text-[#78857C]">
                    {r.report_type.replaceAll("_", " ")} • {r.area_name || r.city}, {r.city} • Urgency: {r.urgency}
                  </p>
                  {isAdmin && r.status !== "resolved" && r.status !== "rejected_duplicate" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {r.status === "submitted" && (
                        <button onClick={() => reportApi.assign(r.id).then(load)} className="rounded-lg bg-[#2B4C65] px-3 py-1.5 text-xs font-semibold text-white">
                          Assign to Me
                        </button>
                      )}
                      <button onClick={() => reportApi.updateStatus(r.id, { status: "in_progress" }).then(load)} className="rounded-lg bg-[#8A5A10] px-3 py-1.5 text-xs font-semibold text-white">
                        In Progress
                      </button>
                      <button onClick={() => reportApi.updateStatus(r.id, { status: "resolved", resolution_notes: "Resolved via admin console" }).then(load)} className="rounded-lg bg-[#174D38] px-3 py-1.5 text-xs font-semibold text-white">
                        Mark Resolved
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={AlertTriangle} title="No reports match your filters" description="Submit a report to notify environmental administrators of local waste issues." />
          )}
        </Surface>
      )}
    </PageShell>
  );
}

export function NewReportPage() {
  const [fields, setFields] = useState([]);
  const [form, setForm] = useState({ report_type: "illegal_dumping", city: "Casablanca", urgency: "medium", location_consent: false, latitude: "", longitude: "" });
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    schemaApi.get().then(({ data }) => setFields(data.forms?.report || []));
  }, []);

  const captureGps = () => navigator.geolocation?.getCurrentPosition((pos) =>
    setForm((f) => ({ ...f, location_consent: true, latitude: pos.coords.latitude.toFixed(5), longitude: pos.coords.longitude.toFixed(5) }))
  );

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
    } catch (err) {
      setError(err.response?.data?.detail || "Submission failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageShell className="mx-auto max-w-2xl space-y-5">
      <Link to="/reports" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#174D38] hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Reports
      </Link>
      <Surface title="Report Local Waste Problem" subtitle="Upload evidence, set urgency, and optionally share GPS coordinates with consent">
        <div className="space-y-3">
          <ErrorAlert message={error} onClose={() => setError("")} />
          <SuccessAlert message={success} onClose={() => setSuccess("")} />
          <SchemaForm fields={fields} values={form} onChange={setForm} onSubmit={submit} submitLabel="Submit Environmental Report" busy={busy}>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6DC] bg-[#F7F8F3] p-3">
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] || null)} className="text-xs text-[#4E5A51]" />
              <button type="button" onClick={captureGps} className="inline-flex items-center gap-1.5 rounded-xl border border-[#174D38] bg-white px-3 py-1.5 text-xs font-semibold text-[#174D38]">
                <Compass className="h-3.5 w-3.5" /> {form.location_consent ? `GPS Set (${form.latitude}, ${form.longitude})` : "Use GPS (With Consent)"}
              </button>
            </div>
          </SchemaForm>
        </div>
      </Surface>
    </PageShell>
  );
}
