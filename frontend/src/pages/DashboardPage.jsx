import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle, ArrowRight, Award, Bot, Camera, CheckCircle,
  Recycle, ShoppingBag, Truck,
} from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { useAuth } from "../context/AuthContext";
import { analyticsApi, authApi, challengeApi } from "../services/api";
import { PageShell, StaggerGrid, StaggerItem } from "../components/common/Motion";
import { Badge, EmptyState, Loading, StatCard, Surface } from "../components/common/UI";

const CHART_COLORS = ["#174D38", "#5E8B6F", "#A8C5A0", "#C7E88B", "#8D9B8F", "#2E6F52"];

export default function DashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [activity, setActivity] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.overview(),
      analyticsApi.categories(),
      authApi.activity(),
      challengeApi.list(),
    ])
      .then(([ov, cat, act, ch]) => {
        setOverview(ov.data);
        setCategories(cat.data.by_category || []);
        setActivity(act.data);
        setChallenges((ch.data.challenges || []).slice(0, 3));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading label="Loading your environmental hub..." />;

  const scans = activity?.recent?.scans || [];
  const pickups = activity?.recent?.pickups || [];
  const reports = activity?.recent?.reports || [];

  return (
    <PageShell className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl bg-[#174D38] p-7 text-white lg:col-span-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C7E88B]">
              Personal Environmental Hub
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
              Welcome back, {user?.username}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#D1E3D7]">
              Scan everyday items, follow sorting guidance, track your pickup requests, and keep your neighborhood clean.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link to="/scanner" className="inline-flex items-center gap-2 rounded-xl bg-[#C7E88B] px-4 py-2.5 text-sm font-bold text-[#174D38] transition hover:bg-[#d5f0a3]">
              <Camera className="h-4 w-4" /> Launch AI Scanner
            </Link>
            <Link to="/assistant" className="inline-flex items-center gap-2 rounded-xl border border-[#457963] bg-[#1D5A42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#23674C]">
              <Bot className="h-4 w-4" /> Ask AI Agent
            </Link>
          </div>
        </div>

        <Surface title="Quick Actions" subtitle="Jump straight into civic workflows" className="lg:col-span-4">
          <div className="space-y-2">
            {[
              { to: "/pickups", icon: Truck, label: "Request Waste Pickup", sub: "Schedule recyclable or e-waste collection" },
              { to: "/reports/new", icon: AlertTriangle, label: "Report Dumping / Overflow", sub: "Submit location & photo evidence" },
              { to: "/marketplace", icon: ShoppingBag, label: "Publish Material Offer", sub: "Share sorted recyclables locally" },
            ].map(({ to, icon: Icon, label, sub }) => (
              <Link key={to} to={to} className="flex items-center justify-between rounded-xl border border-[#E2E6DC] bg-[#FAFBF7] p-3 transition hover:border-[#174D38] hover:bg-white">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E7F3E9] text-[#174D38]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[#202923]">{label}</p>
                    <p className="text-[11px] text-[#78857C]">{sub}</p>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#78857C]" />
              </Link>
            ))}
          </div>
        </Surface>
      </div>

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem><StatCard label="Total Scanned Objects" value={overview?.total_scans ?? 0} icon={Recycle} /></StaggerItem>
        <StaggerItem><StatCard label="Recyclable Objects" value={overview?.recyclable_objects ?? 0} hint={`${overview?.recyclable_rate_percent ?? 0}% recoverable`} icon={CheckCircle} /></StaggerItem>
        <StaggerItem><StatCard label="Active Pickups" value={overview?.pickup_requests?.open ?? 0} hint={`${overview?.pickup_requests?.total ?? 0} total submitted`} icon={Truck} /></StaggerItem>
        <StaggerItem><StatCard label="Waste Reports" value={overview?.waste_reports?.total ?? 0} hint={`${overview?.waste_reports?.resolved ?? 0} resolved`} icon={AlertTriangle} /></StaggerItem>
      </StaggerGrid>

      <div className="grid gap-6 lg:grid-cols-12">
        <Surface title="Recycling Activity Overview" subtitle="Computed from your classified scans" className="lg:col-span-5">
          {categories.length ? (
            <div className="space-y-4">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categories} dataKey="count" nameKey="category" innerRadius={48} outerRadius={82} paddingAngle={2}>
                      {categories.map((entry, idx) => (
                        <Cell key={entry.category_slug} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5">
                {categories.slice(0, 4).map((c, idx) => (
                  <div key={c.category_slug} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#4E5A51]">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                      {c.category}
                    </span>
                    <span className="font-semibold text-[#202923]">{c.count} ({c.percentage}%)</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={Camera}
              title="No scans recorded yet"
              description="Scan your first waste item to build a live breakdown of your recycling habits."
              action={<Link to="/scanner" className="rounded-xl bg-[#174D38] px-4 py-2 text-xs font-semibold text-white">Open AI Scanner</Link>}
            />
          )}
        </Surface>

        <div className="space-y-6 lg:col-span-7">
          <Surface title="Recent Waste Scans" action={<Link to="/history" className="text-xs font-semibold text-[#174D38] hover:underline">View all</Link>}>
            {scans.length ? (
              <div className="divide-y divide-[#EEF1EA]">
                {scans.slice(0, 4).map((s) => (
                  <Link key={s.id} to={`/scans/${s.id}`} className="flex items-center justify-between py-2.5 transition hover:bg-[#FAFBF7] px-2 rounded-lg">
                    <div>
                      <p className="text-sm font-semibold text-[#202923]">{s.result__detected_object || "Pending scan"}</p>
                      <p className="text-xs text-[#78857C]">{s.result__category__name || "Unclassified"}</p>
                    </div>
                    <Badge value={s.result__confidence_tier || "submitted"} />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="py-4 text-xs text-[#78857C]">No scans yet.</p>
            )}
          </Surface>

          <div className="grid gap-5 sm:grid-cols-2">
            <Surface title="Active Pickup Requests" action={<Link to="/pickups" className="text-xs font-semibold text-[#174D38] hover:underline">Manage</Link>}>
              <div className="space-y-2.5">
                {pickups.slice(0, 3).map((p) => (
                  <Link key={p.id} to={`/pickups/${p.id}`} className="flex items-center justify-between rounded-xl border border-[#EEF1EA] p-2.5 hover:border-[#174D38]">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#202923]">#{p.id} {p.category__name}</p>
                      <p className="text-[11px] text-[#78857C]">{p.city}</p>
                    </div>
                    <Badge value={p.status} />
                  </Link>
                ))}
                {!pickups.length && <p className="text-xs text-[#78857C]">No pickup requests yet.</p>}
              </div>
            </Surface>

            <Surface title="Recent Reports" action={<Link to="/reports" className="text-xs font-semibold text-[#174D38] hover:underline">View map</Link>}>
              <div className="space-y-2.5">
                {reports.slice(0, 3).map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl border border-[#EEF1EA] p-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#202923]">#{r.id} {r.report_type.replaceAll("_", " ")}</p>
                      <p className="text-[11px] text-[#78857C]">{r.city} • Priority {r.priority_score}</p>
                    </div>
                    <Badge value={r.status} />
                  </div>
                ))}
                {!reports.length && <p className="text-xs text-[#78857C]">No problem reports yet.</p>}
              </div>
            </Surface>
          </div>
        </div>
      </div>

      <Surface title="Suggested Eco Challenges" action={<Link to="/challenges" className="text-xs font-semibold text-[#174D38] hover:underline">Explore all</Link>}>
        <div className="grid gap-4 md:grid-cols-3">
          {challenges.map((c) => (
            <div key={c.id} className="rounded-2xl border border-[#E2E6DC] bg-[#FAFBF7] p-4">
              <div className="flex items-center justify-between">
                <Award className="h-4 w-4 text-[#174D38]" />
                <span className="rounded-full bg-[#C7E88B] px-2.5 py-0.5 text-[11px] font-bold text-[#174D38]">{c.points} pts</span>
              </div>
              <h3 className="mt-2.5 font-display text-sm font-bold text-[#202923]">{c.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#78857C]">{c.description}</p>
            </div>
          ))}
        </div>
      </Surface>
    </PageShell>
  );
}
