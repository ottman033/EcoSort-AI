import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen, Clock, MapPin, Phone, Search, Filter, CheckCircle2,
  AlertTriangle, Navigation, Layers, Info, ChevronRight,
} from "lucide-react";
import { recyclingApi } from "../services/api";
import { Badge, DemoBadge, EmptyState, Loading } from "../components/common/UI";

/* ─────────────────────────  TOKENS  ───────────────────────── */

const EASE = [0.22, 1, 0.36, 1];

const rise = {
  hidden: { opacity: 0, y: 24, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const INPUT =
  "w-full rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] text-sm text-[#143A2B] placeholder:text-[#6B776E]/70 outline-none transition focus:border-[#3E8E63] focus:ring-4 focus:ring-[#3E8E63]/10";

function Reveal({ children, delay = 0, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function PageHero({ eyebrow, title, accent, subtitle, right }) {
  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="show"
      className="flex flex-wrap items-end justify-between gap-4"
    >
      <div>
        <motion.p variants={rise} className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">
          {eyebrow}
        </motion.p>
        <motion.h1
          variants={rise}
          className="mt-2 font-display text-3xl font-bold leading-[1.05] tracking-[-0.02em] text-[#143A2B] sm:text-4xl"
        >
          {title} {accent && <span className="italic font-serif text-[#3E8E63]">{accent}</span>}
        </motion.h1>
        {subtitle && (
          <motion.p variants={rise} className="mt-2 max-w-2xl text-sm text-[#6B776E]">
            {subtitle}
          </motion.p>
        )}
      </div>
      {right && <motion.div variants={rise}>{right}</motion.div>}
    </motion.div>
  );
}

/* Scrollable panel — header fixed, body scrolls */
function ScrollPanel({ title, subtitle, action, children, className = "", delay = 0, maxHeight = "max-h-[560px]" }) {
  return (
    <Reveal delay={delay} className={className}>
      <div className="flex h-full flex-col rounded-[24px] border border-[#1E2A22]/10 bg-white">
        {(title || action) && (
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#1E2A22]/5 px-6 py-5">
            <div>
              {title && (
                <h3 className="font-display text-lg font-bold tracking-tight text-[#143A2B]">
                  {title}
                </h3>
              )}
              {subtitle && <p className="mt-0.5 text-xs text-[#6B776E]">{subtitle}</p>}
            </div>
            {action}
          </div>
        )}

        {/* Scrollable body */}
        <div className={`scroll-slim flex-1 overflow-y-auto px-6 py-5 ${maxHeight}`}>
          {children}
        </div>
      </div>
    </Reveal>
  );
}

/* ─────────────────────────  GUIDE PAGE  ───────────────────────── */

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
    <div className="space-y-8">
      <PageHero
        eyebrow="Structured Knowledge Base"
        title="Smart Recycling"
        accent="Guide"
        subtitle="Official local regulations are strictly separated from general guidance and demonstration entries."
        right={
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1E2A22]/10 bg-white px-4 py-2 text-xs font-semibold text-[#143A2B]">
            <BookOpen className="h-3.5 w-3.5 text-[#3E8E63]" />
            {categories.length} categories
          </div>
        }
      />

      {/* Filter chips */}
      <motion.div variants={stagger} initial="hidden" animate="show" className="flex flex-wrap gap-2">
        {[{ slug: "", name: "All Categories" }, ...categories].map((c) => {
          const active = selected === c.slug;
          return (
            <motion.button
              key={c.slug || "all"}
              variants={rise}
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              onClick={() => { setSelected(c.slug); loadRules(c.slug, city); }}
              className={`relative rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#143A2B] text-white shadow-lg shadow-[#143A2B]/20"
                  : "border border-[#1E2A22]/10 bg-white text-[#4E5A51] hover:border-[#3E8E63] hover:text-[#143A2B]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="active-category-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[#143A2B]"
                />
              )}
              <span className="relative">{c.name}</span>
            </motion.button>
          );
        })}
      </motion.div>

      {/* Two-column scrollable panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Materials */}
        <ScrollPanel
          title="Materials & Preparation"
          subtitle={`${materials.length} entries in current filter`}
          delay={0.05}
          maxHeight="max-h-[560px]"
        >
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {materials.map((m, i) => (
                <motion.div
                  key={m.id}
                  layout
                  initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.5, ease: EASE, delay: i * 0.04 }}
                  whileHover={{ y: -3 }}
                  className="group rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4 transition-shadow hover:shadow-lg hover:shadow-[#143A2B]/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-display text-sm font-bold text-[#143A2B]">{m.name}</span>
                    <Badge
                      value={m.recyclable ? "high" : "low"}
                      label={m.recyclable ? "Recyclable" : "Special / Residual"}
                    />
                  </div>

                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#143A2B] text-[#D6F27A]">
                        <CheckCircle2 className="h-3 w-3" />
                      </span>
                      <div>
                        <p className="font-semibold text-[#143A2B]">Preparation</p>
                        <p className="mt-0.5 leading-relaxed text-[#4E5A51]">{m.preparation_instructions}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FEF6E6] text-[#8A5A10]">
                        <AlertTriangle className="h-3 w-3" />
                      </span>
                      <div>
                        <p className="font-semibold text-[#143A2B]">Common mistake</p>
                        <p className="mt-0.5 leading-relaxed text-[#4E5A51]">{m.common_mistakes}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {!materials.length && <EmptyState icon={BookOpen} title="No materials in filter" />}
          </div>
        </ScrollPanel>

        {/* Rules */}
        <ScrollPanel
          title="Sorting Rules & Provenance"
          subtitle="Official local vs. general guidance — clearly labeled"
          delay={0.1}
          maxHeight="max-h-[560px]"
          action={
            <div className="flex items-center gap-1.5">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B776E]" />
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City..."
                  className="w-24 rounded-xl border border-[#1E2A22]/10 bg-[#F4F1E8] py-1.5 pl-8 pr-2 text-xs text-[#143A2B] placeholder:text-[#6B776E]/70 outline-none transition focus:border-[#3E8E63] sm:w-28"
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => loadRules(selected, city)}
                className="rounded-xl bg-[#143A2B] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0E2A1F]"
              >
                Filter
              </motion.button>
            </div>
          }
        >
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {rules.map((r, i) => {
                const isOfficial = r.rule_source_type === "official_local";
                return (
                  <motion.div
                    key={r.id}
                    layout
                    initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.5, ease: EASE, delay: i * 0.04 }}
                    whileHover={{ y: -3 }}
                    className={`group relative overflow-hidden rounded-2xl border p-4 transition-shadow hover:shadow-lg hover:shadow-[#143A2B]/5 ${
                      isOfficial
                        ? "border-[#3E8E63]/25 bg-[#EFF6F0]"
                        : "border-[#1E2A22]/10 bg-[#F4F1E8]"
                    }`}
                  >
                    {isOfficial && (
                      <div className="pointer-events-none absolute -right-8 -top-8 h-20 w-20 rounded-full bg-[#D6F27A]/30 blur-2xl" />
                    )}
                    <div className="relative">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#143A2B]">{r.title}</span>
                        <Badge value={isOfficial ? "verified" : "medium"} label={r.rule_source_type} />
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#4E5A51]">{r.instructions}</p>
                      <div className="mt-3 flex items-center gap-2 border-t border-[#1E2A22]/5 pt-2.5 text-[11px] text-[#6B776E]">
                        <Info className="h-3 w-3" />
                        <span>
                          Source: {r.source_attribution || "Unspecified"}
                          {r.city ? ` • ${r.city}` : ""}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {!rules.length && (
              <EmptyState
                icon={Filter}
                title="No rules in filter"
                description="Try a different category or clear the city filter."
              />
            )}
          </div>
        </ScrollPanel>
      </div>
    </div>
  );
}

/* ─────────────────────────  MAP  ───────────────────────── */

function InteractiveCenterMap({ centers, selectedId, onSelect }) {
  const geo = centers.filter((c) => c.latitude != null && c.longitude != null);
  const lats = geo.map((c) => c.latitude);
  const lngs = geo.map((c) => c.longitude);
  const minLat = lats.length ? Math.min(...lats) - 0.6 : 30;
  const maxLat = lats.length ? Math.max(...lats) + 0.6 : 36;
  const minLng = lngs.length ? Math.min(...lngs) - 0.6 : -9;
  const maxLng = lngs.length ? Math.max(...lngs) + 0.6 : -5;

  return (
    <div className="relative h-96 overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-gradient-to-br from-[#EFF6F0] to-[#F4F1E8]">
      <svg viewBox="0 0 640 340" className="h-full w-full">
        <defs>
          <pattern id="center-grid" width="36" height="36" patternUnits="userSpaceOnUse">
            <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#C5D4CA" strokeWidth="1" />
          </pattern>
          <radialGradient id="map-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#D6F27A" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#D6F27A" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="640" height="340" fill="url(#center-grid)" />
        <rect width="640" height="340" fill="url(#map-glow)" />

        {geo.map((c) => {
          const x = ((c.longitude - minLng) / Math.max(0.1, maxLng - minLng)) * 520 + 60;
          const y = 280 - ((c.latitude - minLat) / Math.max(0.1, maxLat - minLat)) * 240;
          const active = c.id === selectedId;
          const isVerified = c.verification_status === "verified";
          const fill = isVerified ? "#143A2B" : "#8A5A10";

          return (
            <g key={c.id} onClick={() => onSelect(c)} className="cursor-pointer">
              {active && (
                <>
                  <motion.circle
                    cx={x}
                    cy={y}
                    r="18"
                    fill="#D6F27A"
                    opacity="0.5"
                    animate={{ r: [18, 26, 18], opacity: [0.5, 0.2, 0.5] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                  />
                  <circle cx={x} cy={y} r="14" fill="#D6F27A" opacity="0.6" />
                </>
              )}
              <circle cx={x} cy={y} r={active ? 10 : 8} fill={fill} stroke="#FFFFFF" strokeWidth="2.5" />
              <text
                x={x + 14}
                y={y + 4}
                fontSize="11"
                fontWeight="700"
                fill="#143A2B"
                style={{ pointerEvents: "none" }}
              >
                {c.city}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="absolute bottom-3 left-3 flex gap-3 rounded-full border border-[#1E2A22]/10 bg-white/95 px-3 py-1.5 text-[11px] font-medium backdrop-blur">
        <span className="flex items-center gap-1.5 text-[#143A2B]">
          <span className="h-2.5 w-2.5 rounded-full bg-[#143A2B]" /> Verified
        </span>
        <span className="flex items-center gap-1.5 text-[#8A5A10]">
          <span className="h-2.5 w-2.5 rounded-full bg-[#8A5A10]" /> Demonstration Data
        </span>
      </div>

      <div className="absolute right-3 top-3 rounded-full border border-[#1E2A22]/10 bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#143A2B] backdrop-blur">
        {geo.length} {geo.length === 1 ? "center" : "centers"} mapped
      </div>
    </div>
  );
}

/* ─────────────────────────  CENTERS PAGE  ───────────────────────── */

function CenterListItem({ c, selected, onClick, index }) {
  const isVerified = c.verification_status === "verified";
  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.5, ease: EASE, delay: index * 0.05 }}
      whileHover={{ x: 4 }}
      onClick={onClick}
      className={`group relative w-full overflow-hidden rounded-2xl border p-4 text-left transition-all ${
        selected
          ? "border-[#143A2B] bg-white shadow-xl shadow-[#143A2B]/10"
          : "border-[#1E2A22]/10 bg-white/80 hover:border-[#3E8E63] hover:bg-white"
      }`}
    >
      {selected && (
        <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#D6F27A]/30 blur-2xl" />
      )}
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${
                isVerified ? "bg-[#143A2B] text-[#D6F27A]" : "bg-[#FEF6E6] text-[#8A5A10]"
              }`}
            >
              <MapPin className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[#143A2B]">{c.name}</p>
              <p className="truncate text-[11px] text-[#6B776E]">{c.address}</p>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <DemoBadge
            show={c.is_demo_data}
            text={c.verification_status === "demo" ? "Demo" : c.verification_status}
          />
          <ChevronRight
            className={`h-4 w-4 transition-transform ${
              selected ? "translate-x-0.5 text-[#143A2B]" : "text-[#6B776E] group-hover:translate-x-0.5"
            }`}
          />
        </div>
      </div>
    </motion.button>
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
    <div className="space-y-8">
      <PageHero
        eyebrow="Drop-Off Discovery"
        title="Recycling Center"
        accent="Locator"
        subtitle="Search recycling points by city or accepted material. Verified locations are clearly separated from demonstration entries."
        right={
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1E2A22]/10 bg-white px-4 py-2 text-xs font-semibold text-[#143A2B]">
            <Navigation className="h-3.5 w-3.5 text-[#3E8E63]" />
            {centers.length} {centers.length === 1 ? "result" : "results"}
          </div>
        }
      />

      {/* Search bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
        className="rounded-[24px] border border-[#1E2A22]/10 bg-white p-4 shadow-lg shadow-[#143A2B]/5"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Search by city or area (e.g., Casablanca, Rabat)"
              className={`${INPUT} py-2.5 pl-10 pr-3`}
            />
          </div>
          <div className="relative min-w-[180px]">
            <Layers className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
            <input
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              placeholder="Material (e.g., batteries)"
              className={`${INPUT} py-2.5 pl-10 pr-3`}
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            onClick={search}
            className="group inline-flex items-center gap-2 rounded-xl bg-[#143A2B] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] hover:shadow-xl"
          >
            <Search className="h-4 w-4 transition-transform group-hover:scale-110" />
            Search Map
          </motion.button>
        </div>
      </motion.div>

      {loading ? (
        <Loading label="Locating recycling centers..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Map + Details */}
          <div className="space-y-5 lg:col-span-7">
            <Reveal>
              <InteractiveCenterMap
                centers={centers}
                selectedId={selected?.id}
                onSelect={setSelected}
              />
            </Reveal>

            {/* Detail card */}
            <AnimatePresence mode="wait">
              {selected && (
                <motion.div
                  key={selected.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="relative overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white p-6"
                >
                  <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#D6F27A]/25 blur-3xl" />
                  <div className="relative">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-xl font-bold tracking-tight text-[#143A2B]">
                          {selected.name}
                        </h3>
                        <p className="mt-1 text-xs text-[#6B776E]">
                          {selected.city}
                          {selected.neighborhood ? `, ${selected.neighborhood}` : ""}
                        </p>
                      </div>
                      <DemoBadge
                        show={selected.is_demo_data}
                        text={selected.verification_status === "demo" ? "Demonstration Data" : selected.verification_status}
                      />
                    </div>

                    <div className="mt-5 grid gap-3 text-xs sm:grid-cols-2">
                      {[
                        { icon: MapPin, label: "Address", value: selected.address },
                        { icon: Clock, label: "Hours", value: selected.opening_hours },
                        { icon: Phone, label: "Contact", value: selected.contact_phone },
                      ].map(({ icon: Icon, label, value }) => (
                        <div key={label} className="flex items-start gap-2.5 rounded-xl bg-[#F4F1E8] p-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#143A2B] text-[#D6F27A]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                              {label}
                            </p>
                            <p className="mt-0.5 break-words font-medium text-[#143A2B]">{value || "—"}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {(selected.accepted_categories || []).length > 0 && (
                      <div className="mt-5">
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                          Accepted Materials
                        </p>
                        <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto scroll-slim">
                          {(selected.accepted_categories || []).map((cat, i) => (
                            <motion.span
                              key={cat.slug}
                              initial={{ opacity: 0, scale: 0.85 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: i * 0.04, duration: 0.35, ease: EASE }}
                              className="rounded-lg border border-[#3E8E63]/20 bg-[#EFF6F0] px-2.5 py-1 text-[11px] font-semibold text-[#143A2B]"
                            >
                              {cat.name}
                            </motion.span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: scrollable list */}
          <div className="lg:col-span-5">
            <div className="flex h-full flex-col rounded-[24px] border border-[#1E2A22]/10 bg-white">
              <div className="flex shrink-0 items-center justify-between border-b border-[#1E2A22]/5 px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6B776E]">
                  Nearby centers
                </p>
                <span className="text-xs font-bold text-[#143A2B]">{centers.length}</span>
              </div>

              {/* Scrollable list */}
              <div className="scroll-slim max-h-[680px] flex-1 space-y-3 overflow-y-auto p-5">
                <AnimatePresence mode="popLayout">
                  {centers.map((c, i) => (
                    <CenterListItem
                      key={c.id}
                      c={c}
                      index={i}
                      selected={selected?.id === c.id}
                      onClick={() => setSelected(c)}
                    />
                  ))}
                </AnimatePresence>

                {!centers.length && (
                  <EmptyState
                    icon={MapPin}
                    title="No matching centers"
                    description="Try another city or material keyword."
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}