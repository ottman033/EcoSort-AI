import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { analyticsApi, authApi, feedbackApi, recyclingApi } from "../services/api";
import { Badge, Card, ErrorAlert, Loading, StatCard, SuccessAlert } from "../components/common/UI";

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [form, setForm] = useState({ city: user?.city || "", neighborhood: user?.neighborhood || "", bio: user?.bio || "" });
  const [notifs, setNotifs] = useState([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    feedbackApi.notifications().then(({ data }) => setNotifs(data.results || [])).catch(() => {});
  }, []);

  const save = async (e) => {
    e.preventDefault();
    await authApi.updateProfile(form);
    await refreshProfile();
    setMsg("Profile saved.");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Profile & Privacy Settings</h1>
        <Link to="/privacy" className="text-sm font-semibold text-emerald-700">View Privacy Policy</Link>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Account Preferences">
          <form onSubmit={save} className="space-y-3 text-sm">
            <SuccessAlert message={msg} />
            <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            <input placeholder="Neighborhood" value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            <textarea placeholder="Bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" rows={3} />
            <button className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white">Save Profile</button>
          </form>
        </Card>
        <Card title="Notifications" action={<button onClick={() => feedbackApi.readAll().then(() => setNotifs((n) => n.map((x) => ({ ...x, is_read: true }))))} className="text-xs font-semibold text-emerald-700">Mark all read</button>}>
          <div className="space-y-2 text-xs">
            {notifs.map((n) => (
              <div key={n.id} className={`rounded-xl border p-3 ${n.is_read ? "border-slate-100 bg-slate-50" : "border-emerald-200 bg-emerald-50"}`}>
                <p className="font-semibold text-slate-900">{n.title}</p>
                <p className="text-slate-600">{n.message}</p>
              </div>
            ))}
            {!notifs.length && <p className="text-slate-500">No notifications yet.</p>}
          </div>
        </Card>
      </div>
    </div>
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

  const dismiss = async (key) => {
    await analyticsApi.dismissInsight(key, "Reviewed by admin");
    load();
  };

  if (loading) return <Loading label="Loading municipal operations..." />;
  if (error) return <ErrorAlert message={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Municipal Operations Dashboard</h1>
        <p className="text-sm text-slate-500">Operational metrics calculated strictly from actual stored reports and pickup requests.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Reports" value={data.reports.total} hint={`${data.reports.open} open • ${data.reports.overdue_7d} overdue (>7d)`} />
        <StatCard label="Resolved Reports" value={data.reports.resolved} hint={data.reports.avg_resolution_hours ? `Avg ${data.reports.avg_resolution_hours}h` : "No resolved timestamps yet"} />
        <StatCard label="Pickup Requests" value={data.pickups.total} hint={`${data.pickups.completion_rate_percent}% completion rate`} />
        <StatCard label="Active Hotspots" value={data.hotspots.length} />
      </div>

      {!!data.insights?.length && (
        <Card title="Data-Derived Operational Insights">
          <div className="space-y-2">
            {data.insights.map((ins) => (
              <div key={ins.key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">
                <div>
                  <p className="font-semibold text-amber-950">{ins.title}</p>
                  <p className="text-xs text-amber-900">{ins.detail} ({ins.comparison_period})</p>
                </div>
                <button onClick={() => dismiss(ins.key)} className="rounded-lg bg-white px-3 py-1 text-xs font-medium text-amber-900">Dismiss</button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export function AdminDashboardPage() {
  const [users, setUsers] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [categories, setCategories] = useState([]);
  const [ruleForm, setRuleForm] = useState({ category: "", title: "", city: "", rule_source_type: "official_local", instructions: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    Promise.all([authApi.adminUsers(), feedbackApi.list(), recyclingApi.categories()])
      .then(([u, f, c]) => {
        setUsers(u.data.results || []);
        setFeedback(f.data.results || []);
        setCategories(c.data || []);
        if (!ruleForm.category && c.data?.length) setRuleForm((r) => ({ ...r, category: String(c.data[0].id) }));
      })
      .catch((err) => setError(err.response?.data?.detail || "Administrator privileges required."));
  };
  useEffect(load, []);

  const toggleRestrict = async (u) => {
    await authApi.adminUpdateUser(u.id, { is_restricted: !u.is_restricted, restriction_reason: "Moderated by admin" });
    load();
  };

  const moderate = async (id, moderation_status) => {
    await feedbackApi.moderate(id, { moderation_status, moderation_note: `Marked ${moderation_status}` });
    load();
  };

  const addRule = async (e) => {
    e.preventDefault();
    await recyclingApi.createRule({ ...ruleForm, category: Number(ruleForm.category), source_attribution: "Administrator Console" });
    setMsg("Recycling rule added.");
    setRuleForm({ ...ruleForm, title: "", instructions: "" });
  };

  if (error) return <ErrorAlert message={error} />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Platform Administration</h1>
      <SuccessAlert message={msg} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Add Recycling Rule">
          <form onSubmit={addRule} className="space-y-3 text-sm">
            <select value={ruleForm.category} onChange={(e) => setRuleForm({ ...ruleForm, category: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input required placeholder="Rule title" value={ruleForm.title} onChange={(e) => setRuleForm({ ...ruleForm, title: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="City (optional)" value={ruleForm.city} onChange={(e) => setRuleForm({ ...ruleForm, city: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2" />
              <select value={ruleForm.rule_source_type} onChange={(e) => setRuleForm({ ...ruleForm, rule_source_type: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2">
                <option value="official_local">Official Local</option>
                <option value="general_guidance">General Guidance</option>
                <option value="demo">Demo</option>
              </select>
            </div>
            <textarea required placeholder="Instructions" value={ruleForm.instructions} onChange={(e) => setRuleForm({ ...ruleForm, instructions: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" rows={2} />
            <button className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white">Save Rule</button>
          </form>
        </Card>

        <Card title="User Accounts">
          <div className="space-y-2 text-xs">
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5">
                <div>
                  <span className="font-semibold text-slate-900">{u.username}</span> ({u.role})
                </div>
                <button onClick={() => toggleRestrict(u)} className={`rounded-lg px-2.5 py-1 font-medium ${u.is_restricted ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                  {u.is_restricted ? "Unrestrict" : "Restrict"}
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Feedback Moderation Queue">
        <div className="space-y-2 text-xs">
          {feedback.map((f) => (
            <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
              <div>
                <p className="font-semibold text-slate-900">[{f.target_type}] {f.feedback_type} by {f.username}</p>
                <p className="text-slate-600">{f.comment} {f.suggested_correction && `(Suggested: ${f.suggested_correction})`}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge value={f.moderation_status} />
                {f.moderation_status === "pending" && (
                  <>
                    <button onClick={() => moderate(f.id, "validated")} className="rounded-lg bg-emerald-700 px-2 py-1 text-white">Validate</button>
                    <button onClick={() => moderate(f.id, "rejected")} className="rounded-lg bg-rose-600 px-2 py-1 text-white">Reject</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
