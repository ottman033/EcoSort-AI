import { useEffect, useState } from "react";
import { Award, Trophy } from "lucide-react";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { analyticsApi, challengeApi } from "../services/api";
import { Badge, Card, ErrorAlert, Loading, StatCard, SuccessAlert } from "../components/common/UI";

const COLORS = ["#059669", "#0ea5e9", "#f59e0b", "#6366f1", "#ec4899", "#64748b"];

export function AnalyticsPage() {
  const [overview, setOverview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [activity, setActivity] = useState({ daily: [], monthly: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([analyticsApi.overview(), analyticsApi.categories(), analyticsApi.activity()])
      .then(([ov, cat, act]) => {
        setOverview(ov.data);
        setCategories(cat.data.by_category || []);
        setActivity(act.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading label="Computing Pandas analytics..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Environmental Activity Analytics</h1>
        <p className="text-sm text-slate-500">{overview?.data_note}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Scans" value={overview?.total_scans ?? 0} />
        <StatCard label="Recyclable Rate" value={`${overview?.recyclable_rate_percent ?? 0}%`} />
        <StatCard label="Pickup Requests" value={overview?.pickup_requests?.total ?? 0} />
        <StatCard label="Challenges Completed" value={overview?.eco_challenges?.completed ?? 0} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Category Distribution (Pie)">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categories} dataKey="count" nameKey="category" outerRadius={85} label>
                  {categories.map((e, i) => <Cell key={e.category_slug} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Daily Activity (Bar)">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activity.daily}>
                <XAxis dataKey="date" hide />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="scans" fill="#059669" />
                <Bar dataKey="pickups" fill="#0ea5e9" />
                <Bar dataKey="reports" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card title="Monthly Scan Trend (Line)">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={activity.monthly}>
              <XAxis dataKey="month" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="scans" stroke="#14532d" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

export function ChallengesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = () => {
    challengeApi.list().then((res) => setData(res.data)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const join = async (id) => {
    setError("");
    await challengeApi.join(id);
    setSuccess("Enrolled in challenge.");
    load();
  };

  const progress = async (id) => {
    setError("");
    setSuccess("");
    try {
      const res = await challengeApi.progress(id, 1);
      setSuccess(res.data.newly_completed ? "Challenge completed! Points awarded." : "Progress updated.");
      load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not record progress.");
    }
  };

  if (loading) return <Loading label="Loading eco challenges..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Eco Challenges & Achievements</h1>
          <p className="text-sm text-slate-500">Scan-verified challenges require real AI scans; self-reported habits are clearly labeled.</p>
        </div>
        <div className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white">
          My Points: {data?.my_points ?? 0}
        </div>
      </div>

      <ErrorAlert message={error} />
      <SuccessAlert message={success} />

      <div className="grid gap-4 md:grid-cols-2">
        {(data?.challenges || []).map((c) => {
          const uc = data.my_progress?.[c.id];
          return (
            <Card key={c.id} title={c.title} action={<Badge value={c.verification_mode === "scan_verified" ? "high" : "medium"} label={c.verification_mode} />}>
              <p className="text-sm text-slate-600">{c.description}</p>
              <p className="mt-2 text-xs font-medium text-emerald-800">{c.frequency} • Target: {c.target_count} • {c.points} pts</p>
              <div className="mt-3 flex items-center justify-between">
                {uc ? (
                  <>
                    <span className="text-xs font-semibold text-slate-700">Progress: {uc.progress_count}/{c.target_count} ({uc.status})</span>
                    {uc.status !== "completed" && (
                      <button onClick={() => progress(c.id)} className="rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white">
                        Log Progress
                      </button>
                    )}
                  </>
                ) : (
                  <button onClick={() => join(c.id)} className="rounded-xl border border-emerald-700 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                    Join Challenge
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Earned Badges">
          <div className="space-y-2">
            {(data?.my_achievements || []).map((b) => (
              <div key={b.id} className="flex items-center gap-2 rounded-xl bg-emerald-50 p-2.5 text-xs">
                <Award className="h-4 w-4 text-emerald-700" />
                <div><strong>{b.title}</strong> — {b.description}</div>
              </div>
            ))}
            {!(data?.my_achievements || []).length && <p className="text-sm text-slate-500">Complete scans and challenges to unlock badges.</p>}
          </div>
        </Card>

        <Card title="Community Leaderboard">
          <div className="space-y-2 text-sm">
            {(data?.leaderboard || []).map((u, idx) => (
              <div key={u.user__username} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span><Trophy className="inline h-3.5 w-3.5 text-amber-500 mr-1" /> #{idx + 1} {u.user__username}</span>
                <span className="font-semibold text-emerald-800">{u.points} pts</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
