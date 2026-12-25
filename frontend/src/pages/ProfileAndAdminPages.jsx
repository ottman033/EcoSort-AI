import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle, Bell, Check, CheckCircle2, Download, MapPin, MessageSquare,
  Plus, ShieldCheck, Trash2, Truck, User, UserCheck, UserX,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useAuth } from "../context/AuthContext";
import {
  analyticsApi, authApi, feedbackApi, pickupApi, recyclingApi, reportApi,
} from "../services/api";
import { PageShell } from "../components/common/Motion";
import {
  Badge, DemoBadge, EmptyState, ErrorAlert, Loading, PageHeader, StatCard, SuccessAlert, Surface,
} from "../components/common/UI";

const INPUT_CLS =
  "w-full rounded-xl border border-[#D7DDD1] bg-white px-3.5 py-2 text-sm text-[#202923] focus:border-[#174D38] focus:outline-none";

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    city: user?.city || "",
    neighborhood: user?.neighborhood || "",
    bio: user?.bio || "",
  });
  const [notifs, setNotifs] = useState([]);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    feedbackApi.notifications().then(({ data }) => setNotifs(data.results || [])).catch(() => {});
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.updateProfile(form);
      await refreshProfile();
      setMsg("Profile preferences saved.");
    } finally {
      setSaving(false);
    }
  };

  const markAllRead = async () => {
    await feedbackApi.readAll();
    setNotifs((n) => n.map((x) => ({ ...x, is_read: true })));
  };

  return (
    <PageShell className="space-y-6">
      <PageHeader
        eyebrow="Account Settings"
        title="Profile & Privacy"
        description="Manage your location preferences, notifications, and personal data controls."
        actions={<Link to="/privacy" className="rounded-xl border border-[#D7DDD1] bg-white px-4 py-2 text-xs font-semibold text-[#174D38] hover:border-[#174D38]">Privacy Policy</Link>}
      />

      <div className="rounded-3xl bg-[#174D38] p-6 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C7E88B] text-[#174D38]">
            <User className="h-6 w-6" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C7E88B]">{user?.role?.replace("_", " ")}</p>
            <h2 className="font-display text-xl font-bold">{user?.username}</h2>
            <p className="text-xs text-[#D1E3D7]">{user?.email} • {user?.city || "City not set"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-[#1D5A42] px-3.5 py-2 text-xs font-semibold text-[#C7E88B]">{user?.points ?? 0} Eco Points</span>
          <DemoBadge show={user?.is_demo_data} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Surface title="Account Preferences" className="lg:col-span-6">
          <form onSubmit={save} className="space-y-3.5">
            <SuccessAlert message={msg} onClose={() => setMsg("")} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4E5A51]">City</label>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={INPUT_CLS} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4E5A51]">Neighborhood</label>
                <input value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} className={INPUT_CLS} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4E5A51]">Bio</label>
              <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={3} className={INPUT_CLS} />
            </div>
            <button disabled={saving} className="rounded-xl bg-[#174D38] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#103828] disabled:opacity-50">
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </Surface>

        <Surface
          title="Notifications"
          action={<button onClick={markAllRead} className="text-xs font-semibold text-[#174D38] hover:underline">Mark all read</button>}
          className="lg:col-span-6"
        >
          {notifs.length ? (
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {notifs.map((n) => (
                <div key={n.id} className={`rounded-xl border p-3 text-xs ${n.is_read ? "border-[#EEF1EA] bg-[#FAFBF7]" : "border-[#BBD7C2] bg-[#E7F3E9]/60"}`}>
                  <p className="font-semibold text-[#202923]">{n.title}</p>
                  <p className="mt-0.5 text-[#5D6A61]">{n.message}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={Bell} title="No notifications" description="Updates on your pickup requests and waste reports appear here." />
          )}
        </Surface>
      </div>
    </PageShell>
  );
}

export function MunicipalOpsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    analyticsApi.municipalOverview()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.detail || "Administrator access required."))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const downloadCsv = async (dataset) => {
    const res = await analyticsApi.exportCsv(dataset);
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecosort_${dataset}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <Loading label="Loading municipal operations..." />;
  if (error) return <ErrorAlert message={error} />;

  return (
    <PageShell className="space-y-6">
      <PageHeader
        eyebrow="Municipal Operations"
        title="Operations Overview"
        description="Real-record metrics from stored citizen reports and pickup requests. No fabricated estimates."
        actions={
          <div className="flex gap-2">
            <button onClick={() => downloadCsv("reports")} className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7DDD1] bg-white px-3.5 py-2 text-xs font-semibold text-[#202923] hover:border-[#174D38]">
              <Download className="h-3.5 w-3.5 text-[#174D38]" /> Export Reports CSV
            </button>
            <button onClick={() => downloadCsv("pickups")} className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7DDD1] bg-white px-3.5 py-2 text-xs font-semibold text-[#202923] hover:border-[#174D38]">
              <Download className="h-3.5 w-3.5 text-[#174D38]" /> Export Pickups CSV
            </button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Reports" value={data.reports.total} hint={`${data.reports.open} open • ${data.reports.overdue_7d} overdue (>7d)`} icon={AlertTriangle} />
        <StatCard label="Resolved Reports" value={data.reports.resolved} hint={data.reports.avg_resolution_hours ? `Avg ${data.reports.avg_resolution_hours}h` : "No resolved timestamps yet"} icon={CheckCircle2} />
        <StatCard label="Pickup Requests" value={data.pickups.total} hint={`${data.pickups.completion_rate_percent}% completion rate`} icon={Truck} accent />
        <StatCard label="Active Hotspots" value={data.hotspots.length} icon={MapPin} />
      </div>

      {!!data.insights?.length && (
        <Surface title="Data-Derived Operational Insights" subtitle="Calculated from stored comparison windows; dismissible by administrators">
          <div className="space-y-2.5">
            {data.insights.map((ins) => (
              <div key={ins.key} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D4A1] bg-[#FDF8E8] p-4 text-xs">
                <div>
                  <p className="font-bold text-[#7B5D12]">{ins.title}</p>
                  <p className="mt-0.5 text-[#7B5D12]/80">{ins.detail} ({ins.comparison_period})</p>
                </div>
                <button
                  onClick={() => analyticsApi.dismissInsight(ins.key, "Reviewed by admin").then(load)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E5D4A1] bg-white px-3 py-1.5 font-semibold text-[#7B5D12]"
                >
                  <Check className="h-3 w-3" /> Dismiss
                </button>
              </div>
            ))}
          </div>
        </Surface>
      )}
    </PageShell>
  );
}

const ADMIN_TABS = [
  { id: "overview", label: "Overview & Analytics" },
  { id: "pickups", label: "Pickup Requests" },
  { id: "reports", label: "Problem Reports" },
  { id: "users", label: "Users & Moderation" },
  { id: "knowledge", label: "Categories, Rules & Centers" },
];

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [activity, setActivity] = useState([]);
  const [pickups, setPickups] = useState([]);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [categories, setCategories] = useState([]);
  const [rules, setRules] = useState([]);
  const [centers, setCenters] = useState([]);

  const [catForm, setCatForm] = useState({ name: "", slug: "", sorting_bin_color: "", recyclable_default: true });
  const [ruleForm, setRuleForm] = useState({ category: "", title: "", city: "", rule_source_type: "official_local", instructions: "" });
  const [centerForm, setCenterForm] = useState({ name: "", city: "", neighborhood: "", address: "", verification_status: "verified" });

  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    Promise.all([
      analyticsApi.overview({ scope: "platform" }),
      analyticsApi.activity({ scope: "platform" }),
      pickupApi.list(),
      reportApi.list(),
      authApi.adminUsers(),
      feedbackApi.list(),
      recyclingApi.categories(),
      recyclingApi.rules(),
      recyclingApi.listCenters(),
    ])
      .then(([ov, act, p, r, u, f, c, ru, ce]) => {
        setOverview(ov.data);
        setActivity(act.data.daily || []);
        setPickups(p.data.results || []);
        setReports(r.data.results || []);
        setUsers(u.data.results || []);
        setFeedback(f.data.results || []);
        setCategories(c.data || []);
        setRules(ru.data.results || []);
        setCenters(ce.data.results || []);
        if (!ruleForm.category && c.data?.length) setRuleForm((rf) => ({ ...rf, category: String(c.data[0].id) }));
      })
      .catch((err) => setError(err.response?.data?.detail || "Administrator privileges required."))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  if (loading) return <Loading label="Loading platform administration..." />;
  if (error) return <ErrorAlert message={error} />;

  return (
    <PageShell className="space-y-6">
      <PageHeader
        eyebrow="Administration Console"
        title="Platform Administration"
        description="Manage citizen pickup requests, problem reports, user restrictions, categories, recycling rules, and centers."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#174D38] px-3.5 py-1.5 text-xs font-semibold text-[#C7E88B]">
            <ShieldCheck className="h-3.5 w-3.5" /> {user?.role === "admin" ? "Platform Admin" : "Environmental Admin"}
          </span>
        }
      />

      <SuccessAlert message={msg} onClose={() => setMsg("")} />

      <div className="flex flex-wrap gap-2 border-b border-[#E2E6DC] pb-3">
        {ADMIN_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === t.id ? "bg-[#174D38] text-white" : "border border-[#E2E6DC] bg-white text-[#4E5A51] hover:border-[#174D38]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Platform Scans" value={overview?.total_scans ?? 0} hint={`${overview?.recyclable_rate_percent ?? 0}% recyclable`} />
            <StatCard label="Pickup Requests" value={overview?.pickup_requests?.total ?? 0} hint={`${overview?.pickup_requests?.open ?? 0} open`} />
            <StatCard label="Waste Reports" value={overview?.waste_reports?.total ?? 0} hint={`${overview?.waste_reports?.open ?? 0} open`} />
            <StatCard label="Registered Users" value={users.length} hint={`${feedback.filter((f) => f.moderation_status === "pending").length} pending feedback`} />
          </div>
          <Surface title="Platform Daily Activity (30 Days)" subtitle="Actual scans, pickups, and reports">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E6DC" vertical={false} />
                  <XAxis dataKey="date" hide />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="scans" fill="#174D38" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pickups" fill="#A8C5A0" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="reports" fill="#8A5A10" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Surface>
        </div>
      )}

      {tab === "pickups" && (
        <Surface title={`Pickup Requests (${pickups.length})`} subtitle="Review, schedule, complete, or reject citizen requests">
          <div className="space-y-3">
            {pickups.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E6DC] bg-[#FAFBF7] p-4 text-xs">
                <div>
                  <p className="font-display text-sm font-bold text-[#202923]">#{p.id} {p.category_name} ({p.quantity} {p.unit})</p>
                  <p className="text-[#78857C]">Citizen: {p.username} • {p.pickup_address}, {p.city}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge value={p.status} />
                  {p.status === "submitted" && (
                    <button onClick={() => pickupApi.updateStatus(p.id, { status: "under_review", note: "Started review" }).then(load)} className="rounded-lg bg-[#2B4C65] px-2.5 py-1.5 font-semibold text-white">Review</button>
                  )}
                  {(p.status === "submitted" || p.status === "under_review") && (
                    <button onClick={() => pickupApi.updateStatus(p.id, { status: "scheduled", scheduled_for: new Date(Date.now() + 86400000).toISOString(), note: "Scheduled" }).then(load)} className="rounded-lg bg-[#174D38] px-2.5 py-1.5 font-semibold text-white">Schedule +24h</button>
                  )}
                  {(p.status === "scheduled" || p.status === "in_progress") && (
                    <button onClick={() => pickupApi.updateStatus(p.id, { status: "completed", outcome_note: "Collected" }).then(load)} className="rounded-lg bg-[#174D38] px-2.5 py-1.5 font-semibold text-[#C7E88B]">Complete</button>
                  )}
                  <Link to={`/pickups/${p.id}`} className="rounded-lg border border-[#D7DDD1] bg-white px-2.5 py-1.5 font-semibold text-[#202923]">Details</Link>
                </div>
              </div>
            ))}
          </div>
        </Surface>
      )}

      {tab === "reports" && (
        <Surface title={`Environmental Problem Reports (${reports.length})`}>
          <div className="space-y-3">
            {reports.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E6DC] bg-[#FAFBF7] p-4 text-xs">
                <div>
                  <p className="font-display text-sm font-bold text-[#202923]">#{r.id} {r.title} <span className="text-[#78857C]">({r.city})</span></p>
                  <p className="text-[#5D6A61]">Priority {r.priority_score} • Reporter: {r.reporter_username}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge value={r.status} />
                  {r.status === "submitted" && <button onClick={() => reportApi.assign(r.id).then(load)} className="rounded-lg bg-[#2B4C65] px-2.5 py-1.5 font-semibold text-white">Assign</button>}
                  {r.status !== "resolved" && r.status !== "rejected_duplicate" && (
                    <button onClick={() => reportApi.updateStatus(r.id, { status: "resolved", resolution_notes: "Resolved by admin" }).then(load)} className="rounded-lg bg-[#174D38] px-2.5 py-1.5 font-semibold text-white">Resolve</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Surface>
      )}

      {tab === "users" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Surface title={`User Accounts (${users.length})`}>
            <div className="space-y-2.5 text-xs">
              {users.map((u) => (
                <div key={u.id} className="flex items-center justify-between rounded-xl border border-[#E2E6DC] bg-[#FAFBF7] p-3">
                  <div>
                    <p className="font-semibold text-[#202923]">{u.username} <span className="text-[#78857C]">({u.role})</span></p>
                    <p className="text-[#78857C]">{u.email}</p>
                  </div>
                  <button
                    onClick={() => authApi.adminUpdateUser(u.id, { is_restricted: !u.is_restricted, restriction_reason: "Moderated by admin" }).then(load)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ${u.is_restricted ? "bg-[#E7F3E9] text-[#174D38]" : "bg-[#FCECEC] text-[#9B2C2C]"}`}
                  >
                    {u.is_restricted ? <><UserCheck className="h-3 w-3" /> Unrestrict</> : <><UserX className="h-3 w-3" /> Restrict</>}
                  </button>
                </div>
              ))}
            </div>
          </Surface>

          <Surface title="Feedback Moderation Queue">
            <div className="space-y-2.5 text-xs">
              {feedback.map((f) => (
                <div key={f.id} className="rounded-xl border border-[#E2E6DC] bg-[#FAFBF7] p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#202923]">[{f.target_type}] {f.feedback_type} by {f.username}</span>
                    <Badge value={f.moderation_status} />
                  </div>
                  <p className="mt-1 text-[#5D6A61]">{f.comment}</p>
                  {f.moderation_status === "pending" && (
                    <div className="mt-2 flex gap-2">
                      <button onClick={() => feedbackApi.moderate(f.id, { moderation_status: "validated" }).then(load)} className="rounded-lg bg-[#174D38] px-2.5 py-1 font-semibold text-white">Validate</button>
                      <button onClick={() => feedbackApi.moderate(f.id, { moderation_status: "rejected" }).then(load)} className="rounded-lg bg-[#9B2C2C] px-2.5 py-1 font-semibold text-white">Reject</button>
                    </div>
                  )}
                </div>
              ))}
              {!feedback.length && <EmptyState icon={MessageSquare} title="No feedback entries" />}
            </div>
          </Surface>
        </div>
      )}

      {tab === "knowledge" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Surface title={`Waste Categories (${categories.length})`}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                recyclingApi.createCategory(catForm).then(() => { setMsg("Category created."); setCatForm({ name: "", slug: "", sorting_bin_color: "", recyclable_default: true }); load(); });
              }}
              className="mb-4 space-y-2"
            >
              <input required placeholder="Category Name" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className={INPUT_CLS} />
              <input required placeholder="Slug (e.g., wood)" value={catForm.slug} onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })} className={INPUT_CLS} />
              <button className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#174D38] py-2 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Add Category</button>
            </form>
            <div className="max-h-56 space-y-1.5 overflow-y-auto text-xs">
              {categories.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg bg-[#FAFBF7] px-2.5 py-2">
                  <span className="font-semibold text-[#202923]">{c.name}</span>
                  <span className="text-[#78857C]">{c.slug}</span>
                </div>
              ))}
            </div>
          </Surface>

          <Surface title={`Recycling Rules (${rules.length})`}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                recyclingApi.createRule({ ...ruleForm, category: Number(ruleForm.category), source_attribution: "Admin Console" }).then(() => { setMsg("Rule added."); setRuleForm({ ...ruleForm, title: "", instructions: "" }); load(); });
              }}
              className="mb-4 space-y-2"
            >
              <select value={ruleForm.category} onChange={(e) => setRuleForm({ ...ruleForm, category: e.target.value })} className={INPUT_CLS}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input required placeholder="Rule Title" value={ruleForm.title} onChange={(e) => setRuleForm({ ...ruleForm, title: e.target.value })} className={INPUT_CLS} />
              <input placeholder="City (optional)" value={ruleForm.city} onChange={(e) => setRuleForm({ ...ruleForm, city: e.target.value })} className={INPUT_CLS} />
              <textarea required placeholder="Instructions" value={ruleForm.instructions} onChange={(e) => setRuleForm({ ...ruleForm, instructions: e.target.value })} rows={2} className={INPUT_CLS} />
              <button className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#174D38] py-2 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Add Rule</button>
            </form>
            <div className="max-h-44 space-y-1.5 overflow-y-auto text-xs">
              {rules.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-lg bg-[#FAFBF7] px-2.5 py-2">
                  <span className="truncate font-medium text-[#202923]">{r.title}</span>
                  <button onClick={() => recyclingApi.deleteRule(r.id).then(load)} className="text-[#9B2C2C]"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          </Surface>

          <Surface title={`Recycling Centers (${centers.length})`}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                recyclingApi.createCenter({ ...centerForm, is_demo_data: centerForm.verification_status === "demo" }).then(() => { setMsg("Recycling center added."); setCenterForm({ name: "", city: "", neighborhood: "", address: "", verification_status: "verified" }); load(); });
              }}
              className="mb-4 space-y-2"
            >
              <input required placeholder="Center Name" value={centerForm.name} onChange={(e) => setCenterForm({ ...centerForm, name: e.target.value })} className={INPUT_CLS} />
              <input required placeholder="City" value={centerForm.city} onChange={(e) => setCenterForm({ ...centerForm, city: e.target.value })} className={INPUT_CLS} />
              <input required placeholder="Address" value={centerForm.address} onChange={(e) => setCenterForm({ ...centerForm, address: e.target.value })} className={INPUT_CLS} />
              <select value={centerForm.verification_status} onChange={(e) => setCenterForm({ ...centerForm, verification_status: e.target.value })} className={INPUT_CLS}>
                <option value="verified">Verified</option>
                <option value="demo">Demo Data</option>
              </select>
              <button className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#174D38] py-2 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Add Center</button>
            </form>
            <div className="max-h-44 space-y-1.5 overflow-y-auto text-xs">
              {centers.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg bg-[#FAFBF7] px-2.5 py-2">
                  <span className="truncate font-medium text-[#202923]">{c.name}</span>
                  <button onClick={() => recyclingApi.deleteCenter(c.id).then(load)} className="text-[#9B2C2C]"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          </Surface>
        </div>
      )}
    </PageShell>
  );
}
