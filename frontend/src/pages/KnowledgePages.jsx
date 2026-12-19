import { useEffect, useState } from "react";
import { BookOpen, Clock, MapPin, Phone, Search } from "lucide-react";
import { recyclingApi } from "../services/api";
import { PageShell } from "../components/common/Motion";
import { Badge, DemoBadge, EmptyState, Loading, PageHeader, Surface } from "../components/common/UI";

export function RecyclingGuidePage() {
  const [categories, setCategories] = useState([]);
  const [selected, setSelected] = useState("");
  const [materials, setMaterials] = useState([]);
  const [rules, setRules] = useState([]);
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(true);

  const loadRules = (cat = selected, cityVal = city) => {
    Promise.all([
      recyclingApi.materials({ category: cat }),
      recyclingApi.rules({ category: cat, city: cityVal }),
    ]).then(([m, r]) => {
      setMaterials(m.data.results || []);
      setRules(r.data.results || []);
    });
  };

  useEffect(() => {
    recyclingApi.categories().then(({ data }) => setCategories(data)).finally(() => setLoading(false));
    loadRules("", "");
  }, []);

  if (loading) return <Loading label="Loading recycling guide..." />;

  return (
    <PageShell className="space-y-6">
      <PageHeader
        eyebrow="Structured Knowledge Base"
        title="Smart Recycling Guide"
        description="Official local regulations are strictly separated from general guidance and demonstration entries."
      />

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => { setSelected(""); loadRules("", city); }}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${!selected ? "bg-[#174D38] text-white" : "border border-[#D7DDD1] bg-white text-[#4E5A51] hover:border-[#174D38]"}`}
        >
          All Categories
        </button>
        {categories.map((c) => (
          <button
            key={c.slug}
            onClick={() => { setSelected(c.slug); loadRules(c.slug, city); }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${selected === c.slug ? "bg-[#174D38] text-white" : "border border-[#D7DDD1] bg-white text-[#4E5A51] hover:border-[#174D38]"}`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Surface title="Materials & Preparation">
          <div className="space-y-3">
            {materials.map((m) => (
              <div key={m.id} className="rounded-2xl border border-[#E2E6DC] bg-[#FAFBF7] p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-[#202923]">{m.name}</span>
                  <Badge value={m.recyclable ? "high" : "low"} label={m.recyclable ? "Recyclable" : "Special / Residual"} />
                </div>
                <p className="mt-1.5 text-xs text-[#4E5A51]"><strong>Preparation:</strong> {m.preparation_instructions}</p>
                <p className="mt-1 text-xs text-[#78857C]"><strong>Common mistake:</strong> {m.common_mistakes}</p>
              </div>
            ))}
            {!materials.length && <EmptyState icon={BookOpen} title="No materials in filter" />}
          </div>
        </Surface>

        <Surface
          title="Sorting Rules & Provenance"
          action={
            <div className="flex gap-1.5">
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City..." className="w-32 rounded-xl border border-[#D7DDD1] px-2.5 py-1 text-xs" />
              <button onClick={() => loadRules(selected, city)} className="rounded-xl bg-[#202923] px-3 py-1 text-xs font-semibold text-white">Filter</button>
            </div>
          }
        >
          <div className="space-y-3">
            {rules.map((r) => (
              <div key={r.id} className="rounded-2xl border border-[#E2E6DC] bg-[#FAFBF7] p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display font-bold text-[#202923]">{r.title}</span>
                  <Badge value={r.rule_source_type === "official_local" ? "verified" : "medium"} label={r.rule_source_type} />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4E5A51]">{r.instructions}</p>
                <p className="mt-2 text-[11px] text-[#78857C]">Source: {r.source_attribution || "Unspecified"}{r.city ? ` • ${r.city}` : ""}</p>
              </div>
            ))}
          </div>
        </Surface>
      </div>
    </PageShell>
  );
}

function InteractiveCenterMap({ centers, selectedId, onSelect }) {
  const geo = centers.filter((c) => c.latitude != null && c.longitude != null);
  const lats = geo.map((c) => c.latitude);
  const lngs = geo.map((c) => c.longitude);
  const minLat = lats.length ? Math.min(...lats) - 0.6 : 30;
  const maxLat = lats.length ? Math.max(...lats) + 0.6 : 36;
  const minLng = lngs.length ? Math.min(...lngs) - 0.6 : -9;
  const maxLng = lngs.length ? Math.max(...lngs) + 0.6 : -5;

  return (
    <div className="relative h-80 overflow-hidden rounded-2xl border border-[#D8E0D2] bg-[#EFF3EA]">
      <svg viewBox="0 0 640 320" className="h-full w-full">
        <defs>
          <pattern id="center-grid" width="36" height="36" patternUnits="userSpaceOnUse">
            <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#DCE3D6" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="640" height="320" fill="url(#center-grid)" />
        {geo.map((c) => {
          const x = ((c.longitude - minLng) / Math.max(0.1, maxLng - minLng)) * 520 + 60;
          const y = 270 - ((c.latitude - minLat) / Math.max(0.1, maxLat - minLat)) * 220;
          const active = c.id === selectedId;
          const fill = c.verification_status === "verified" ? "#174D38" : "#8A5A10";
          return (
            <g key={c.id} onClick={() => onSelect(c)} className="cursor-pointer">
              {active && <circle cx={x} cy={y} r="18" fill="#C7E88B" opacity="0.65" />}
              <circle cx={x} cy={y} r={active ? 10 : 8} fill={fill} stroke="#FFFFFF" strokeWidth="2" />
              <text x={x + 13} y={y + 4} fontSize="11" fontWeight="700" fill="#202923">
                {c.city}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="absolute bottom-3 left-3 flex gap-3 rounded-xl border border-[#D8E0D2] bg-white/95 px-3 py-1.5 text-[11px] font-medium">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#174D38]" /> Verified</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#8A5A10]" /> Demonstration Data</span>
      </div>
    </div>
  );
}

export function CentersLocatorPage() {
  const [centers, setCenters] = useState([]);
  const [selected, setSelected] = useState(null);
  const [city, setCity] = useState("");
  const [material, setMaterial] = useState("");
  const [loading, setLoading] = useState(true);

  const search = () => {
    setLoading(true);
    recyclingApi.centers({ city, material }).then(({ data }) => {
      const list = data.results || [];
      setCenters(list);
      setSelected(list[0] || null);
    }).finally(() => setLoading(false));
  };
  useEffect(search, []);

  return (
    <PageShell className="space-y-6">
      <PageHeader
        eyebrow="Drop-Off Discovery"
        title="Recycling Center Locator"
        description="Search recycling points by city or accepted material. Verified locations are clearly separated from demonstration entries."
      />

      <div className="flex flex-wrap gap-2.5 rounded-2xl border border-[#E2E6DC] bg-white p-3.5">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#78857C]" />
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Search by city or area (e.g., Casablanca, Rabat)" className="w-full rounded-xl border border-[#D7DDD1] bg-[#FAFBF7] py-2 pl-9 pr-3 text-sm" />
        </div>
        <input value={material} onChange={(e) => setMaterial(e.target.value)} placeholder="Material (e.g., batteries, plastic)" className="w-60 rounded-xl border border-[#D7DDD1] bg-[#FAFBF7] px-3.5 py-2 text-sm" />
        <button onClick={search} className="rounded-xl bg-[#174D38] px-5 py-2 text-xs font-semibold text-white hover:bg-[#103828]">Search Map</button>
      </div>

      {loading ? <Loading label="Locating recycling centers..." /> : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <InteractiveCenterMap centers={centers} selectedId={selected?.id} onSelect={setSelected} />
            {selected && (
              <Surface title={selected.name} subtitle={`${selected.city}${selected.neighborhood ? `, ${selected.neighborhood}` : ""}`} action={<DemoBadge show={selected.is_demo_data} text={selected.verification_status === "demo" ? "Demonstration Data" : selected.verification_status} />}>
                <div className="grid gap-2 text-xs text-[#4E5A51] sm:grid-cols-2">
                  <p className="flex items-start gap-1.5"><MapPin className="mt-0.5 h-3.5 w-3.5 text-[#174D38]" /> {selected.address}</p>
                  <p className="flex items-start gap-1.5"><Clock className="mt-0.5 h-3.5 w-3.5 text-[#174D38]" /> {selected.opening_hours}</p>
                  <p className="flex items-start gap-1.5"><Phone className="mt-0.5 h-3.5 w-3.5 text-[#174D38]" /> {selected.contact_phone}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(selected.accepted_categories || []).map((cat) => (
                    <span key={cat.slug} className="rounded-lg bg-[#E7F3E9] px-2.5 py-1 text-[11px] font-semibold text-[#174D38]">{cat.name}</span>
                  ))}
                </div>
              </Surface>
            )}
          </div>

          <div className="space-y-3 lg:col-span-5">
            {centers.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelected(c)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  selected?.id === c.id ? "border-[#174D38] bg-white shadow-xs" : "border-[#E2E6DC] bg-white/80 hover:border-[#A8C5A0]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#202923]">{c.name}</span>
                  <DemoBadge show={c.is_demo_data} text={c.verification_status === "demo" ? "Demo" : c.verification_status} />
                </div>
                <p className="mt-1 text-xs text-[#78857C]">{c.address}</p>
              </button>
            ))}
            {!centers.length && <EmptyState icon={MapPin} title="No matching centers" description="Try another city or material keyword." />}
          </div>
        </div>
      )}
    </PageShell>
  );
}
