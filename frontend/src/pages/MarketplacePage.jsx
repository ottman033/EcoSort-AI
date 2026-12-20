import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin, Package, Plus, Search, ShoppingBag, X, Filter,
  SlidersHorizontal, Clock, Send, Trash2, Eye, Tag,
  ArrowRight, Sparkles, Layers, Image as ImageIcon, User as UserIcon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { marketApi, schemaApi } from "../services/api";
import { ModalPresence } from "../components/common/Motion";
import {
  Badge, DemoBadge, EmptyState, ErrorAlert, Loading, SchemaForm, SuccessAlert,
} from "../components/common/UI";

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

/* ─────────────────────────  OFFER CARD  ───────────────────────── */

function OfferCard({ offer: o, index, onView, onInterest }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease: EASE, delay: index * 0.05 }}
      whileHover={{ y: -6 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white transition-shadow hover:shadow-2xl hover:shadow-[#143A2B]/10"
    >
      {/* Image */}
      <div className="relative h-44 overflow-hidden bg-[#F4F1E8]">
        {o.photo ? (
          <motion.img
            src={o.photo}
            alt={o.title}
            loading="lazy"
            className="h-full w-full object-cover"
            whileHover={{ scale: 1.08 }}
            transition={{ duration: 0.7, ease: EASE }}
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
              <Package className="h-7 w-7" />
            </span>
          </div>
        )}

        {/* Gradient overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#143A2B]/40 via-transparent to-transparent" />

        {/* Top badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge value={o.status} />
          <DemoBadge show={o.is_demo_data} />
        </div>

        {/* Quantity pill */}
        <div className="absolute right-3 top-3 rounded-full bg-[#143A2B]/90 px-2.5 py-1 text-[11px] font-bold text-[#D6F27A] backdrop-blur">
          {o.quantity} {o.unit}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#3E8E63]">
          {o.category_name}
        </span>
        <h3 className="mt-1.5 font-display text-base font-bold leading-snug tracking-tight text-[#143A2B]">
          {o.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#4E5A51]">
          {o.condition_notes || "Clean sorted material ready for transfer."}
        </p>

        <div className="mt-4 flex items-center gap-2 text-[11px] text-[#6B776E]">
          <MapPin className="h-3.5 w-3.5 text-[#3E8E63]" />
          <span className="truncate">
            {o.city}{o.area_name ? `, ${o.area_name}` : ""}
          </span>
          <span className="text-[#1E2A22]/20">•</span>
          <span className="capitalize">{o.transfer_mode.replace("_", "-")}</span>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-[#1E2A22]/5 bg-[#F4F1E8]/50 px-5 py-3.5">
        <span className="font-display text-sm font-bold text-[#143A2B]">
          {o.price_note || "Free for collection"}
        </span>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: "spring", stiffness: 400, damping: 18 }}
          onClick={() => onView(o)}
          className="group/btn inline-flex items-center gap-1.5 rounded-xl bg-[#143A2B] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0E2A1F]"
        >
          View <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5" />
        </motion.button>
      </div>
    </motion.article>
  );
}

/* ─────────────────────────  PAGE  ───────────────────────── */

export default function MarketplacePage() {
  const { user } = useAuth();
  const [offers, setOffers] = useState([]);
  const [fields, setFields] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterCity, setFilterCity] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  const [publishOpen, setPublishOpen] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [interestMessage, setInterestMessage] = useState("Interested in collecting this material.");
  const [contactPref, setContactPref] = useState("In-app / Email");
  const [offerPhoto, setOfferPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    category: "", quantity: "5", unit: "kg", city: "Casablanca", transfer_mode: "either",
  });

  const load = () => {
    setLoading(true);
    Promise.all([
      marketApi.list({ city: filterCity, category: filterCategory }),
      schemaApi.get(),
    ])
      .then(([m, s]) => {
        setOffers(m.data.results || []);
        setFields(s.data.forms?.offer || []);
        setCategories(s.data.categories || []);
        if (!form.category && s.data.categories?.length) {
          setForm((f) => ({ ...f, category: s.data.categories[0].value }));
        }
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setOfferPhoto(file);
    if (file) {
      const url = URL.createObjectURL(file);
      setPhotoPreview(url);
    } else {
      setPhotoPreview(null);
    }
  };

  const createOffer = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v !== "" && v != null) fd.append(k, v); });
      if (offerPhoto) fd.append("photo", offerPhoto);
      await marketApi.create(fd);
      setPublishOpen(false);
      setOfferPhoto(null);
      setPhotoPreview(null);
      setSuccess("Material offer published to the marketplace.");
      load();
    } catch {
      setError("Failed to create listing.");
    }
  };

  const expressInterest = async (e) => {
    e.preventDefault();
    if (!selectedOffer) return;
    setError("");
    try {
      await marketApi.expressInterest(selectedOffer.id, {
        message: interestMessage,
        contact_preference: contactPref,
      });
      setSelectedOffer(null);
      setSuccess(`Expression of interest sent for "${selectedOffer.title}".`);
      load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not submit expression of interest.");
    }
  };

  const withdrawOffer = async (offerId) => {
    await marketApi.update(offerId, { status: "withdrawn" });
    setSelectedOffer(null);
    setSuccess("Listing withdrawn.");
    load();
  };

  const visibleOffers = offers.filter((o) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      o.title.toLowerCase().includes(q) ||
      (o.condition_notes || "").toLowerCase().includes(q) ||
      o.category_name.toLowerCase().includes(q)
    );
  });

  if (loading) return <Loading label="Loading recyclable material marketplace..." />;

  return (
    <div className="space-y-8">
      {/* ── HERO ── */}
      <PageHero
        eyebrow="Circular Economy"
        title="Recyclable Material"
        accent="Marketplace"
        subtitle="Browse and offer sorted recyclable materials locally. All listings are manual—no automated matching or fabricated price estimates."
        right={
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            onClick={() => setPublishOpen(true)}
            className="group inline-flex items-center gap-1.5 rounded-xl bg-[#143A2B] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F] hover:shadow-xl"
          >
            <Plus className="h-4 w-4 text-[#D6F27A] transition-transform group-hover:rotate-90" />
            Publish Material Offer
          </motion.button>
        }
      />

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -8 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <ErrorAlert message={error} onClose={() => setError("")} />
          </motion.div>
        )}
        {success && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -8 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <SuccessAlert message={success} onClose={() => setSuccess("")} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Filter bar ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
        className="rounded-[24px] border border-[#1E2A22]/10 bg-white p-4 shadow-lg shadow-[#143A2B]/5"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search listings by material or title..."
              className={`${INPUT} py-2.5 pl-10 pr-3`}
            />
          </div>

          <div className="relative">
            <Layers className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className={`${INPUT} appearance-none py-2.5 pl-10 pr-8`}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="relative min-w-[130px]">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B776E]" />
            <input
              value={filterCity}
              onChange={(e) => setFilterCity(e.target.value)}
              placeholder="City..."
              className={`${INPUT} py-2.5 pl-10 pr-3`}
            />
          </div>

          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#143A2B] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F]"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filter
          </motion.button>
        </div>
      </motion.div>

      {/* ── Results count ── */}
      {!loading && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="flex items-center justify-between"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B776E]">
            {visibleOffers.length} {visibleOffers.length === 1 ? "listing" : "listings"} available
          </p>
        </motion.div>
      )}

      {/* ── Offer grid ── */}
      {visibleOffers.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleOffers.map((o, i) => (
            <OfferCard
              key={o.id}
              offer={o}
              index={i}
              onView={setSelectedOffer}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ShoppingBag}
          title="No material listings found"
          description="Publish sorted recyclables or clear your city/category filters."
        />
      )}

      {/* ── Publish modal ── */}
      <ModalPresence open={publishOpen} onClose={() => setPublishOpen(false)}>
        <div className="relative overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#D6F27A]/25 blur-3xl" />

          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3E8E63]">
                  Publish
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#143A2B]">
                  Publish Material <span className="italic font-serif text-[#3E8E63]">Offer</span>
                </h2>
                <p className="mt-1 text-sm text-[#6B776E]">
                  Share sorted recyclables with your local community.
                </p>
              </div>
              <button
                onClick={() => setPublishOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#6B776E] transition hover:bg-[#F4F1E8] hover:text-[#143A2B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6">
              <SchemaForm
                fields={fields}
                values={form}
                onChange={setForm}
                onSubmit={createOffer}
                submitLabel="Publish Listing"
              >
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-[#6B776E]">
                    Optional Photo
                  </label>

                  <div className="relative">
                    {photoPreview ? (
                      <div className="relative overflow-hidden rounded-2xl border border-[#1E2A22]/10">
                        <img
                          src={photoPreview}
                          alt="Offer preview"
                          className="h-40 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => { setPhotoPreview(null); setOfferPhoto(null); }}
                          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-xl bg-white/95 text-[#143A2B] shadow-lg backdrop-blur transition hover:bg-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#1E2A22]/15 bg-[#F4F1E8] text-center transition hover:border-[#3E8E63] hover:bg-white">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#143A2B] text-[#D6F27A]">
                          <ImageIcon className="h-5 w-5" />
                        </span>
                        <span className="text-xs font-semibold text-[#143A2B]">
                          Click to upload a photo
                        </span>
                        <span className="text-[11px] text-[#6B776E]">
                          JPEG, PNG or WebP
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoChange}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>
              </SchemaForm>
            </div>
          </div>
        </div>
      </ModalPresence>

      {/* ── Offer detail modal ── */}
      <ModalPresence open={Boolean(selectedOffer)} onClose={() => setSelectedOffer(null)}>
        {selectedOffer && (
          <div className="relative overflow-hidden rounded-[24px] border border-[#1E2A22]/10 bg-white">
            {/* Photo header */}
            <div className="relative h-56 bg-[#F4F1E8]">
              {selectedOffer.photo ? (
                <img
                  src={selectedOffer.photo}
                  alt={selectedOffer.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#143A2B] text-[#D6F27A]">
                    <Package className="h-8 w-8" />
                  </span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#143A2B]/80 via-[#143A2B]/20 to-transparent" />

              <button
                onClick={() => setSelectedOffer(null)}
                className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-[#143A2B] shadow-lg backdrop-blur transition hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Title overlay */}
              <div className="absolute inset-x-0 bottom-0 p-6">
                <div className="flex flex-wrap gap-1.5">
                  <Badge value={selectedOffer.status} />
                  <DemoBadge show={selectedOffer.is_demo_data} />
                </div>
                <h2 className="mt-2 font-display text-2xl font-bold leading-tight tracking-tight text-white">
                  {selectedOffer.title}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-white/80">
                  <UserIcon className="h-3.5 w-3.5" />
                  Listed by <span className="font-semibold text-[#D6F27A]">{selectedOffer.owner_username}</span>
                  <span className="text-white/40">•</span>
                  <MapPin className="h-3 w-3" /> {selectedOffer.city}
                </p>
              </div>
            </div>

            {/* Body */}
            <div className="space-y-5 p-6 sm:p-8">
              {/* Meta chips */}
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6F27A] px-3 py-1 text-[11px] font-bold text-[#143A2B]">
                  <Package className="h-3 w-3" />
                  {selectedOffer.quantity} {selectedOffer.unit}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-1 text-[11px] font-semibold text-[#143A2B]">
                  <Tag className="h-3 w-3 text-[#3E8E63]" />
                  {selectedOffer.category_name}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-1 text-[11px] font-semibold text-[#143A2B]">
                  <Clock className="h-3 w-3 text-[#3E8E63]" />
                  {selectedOffer.availability_window || "Flexible"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E2A22]/10 bg-[#F4F1E8] px-3 py-1 text-[11px] font-semibold text-[#143A2B]">
                  <Eye className="h-3 w-3 text-[#3E8E63]" />
                  {selectedOffer.interest_count} {selectedOffer.interest_count === 1 ? "inquiry" : "inquiries"}
                </span>
              </div>

              {/* Condition notes */}
              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B776E]">
                  Condition & Notes
                </p>
                <p className="rounded-2xl border border-[#1E2A22]/10 bg-[#F4F1E8] p-4 text-sm leading-relaxed text-[#4E5A51]">
                  {selectedOffer.condition_notes || "No contamination notes provided."}
                </p>
              </div>

              <p className="text-xs text-[#6B776E]">
                Transfer: <span className="font-semibold text-[#143A2B] capitalize">{selectedOffer.transfer_mode.replace("_", " ")}</span>
              </p>

              {/* Owner action — withdraw */}
              {selectedOffer.owner_username === user?.username && selectedOffer.status === "available" ? (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => withdrawOffer(selectedOffer.id)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                >
                  <Trash2 className="h-4 w-4" /> Withdraw Listing
                </motion.button>
              ) : selectedOffer.status === "available" ? (
                <motion.form
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: EASE, delay: 0.1 }}
                  onSubmit={expressInterest}
                  className="space-y-3 border-t border-[#1E2A22]/10 pt-5"
                >
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#3E8E63]">
                    <Sparkles className="h-3.5 w-3.5" /> Express Interest
                  </p>

                  <textarea
                    required
                    value={interestMessage}
                    onChange={(e) => setInterestMessage(e.target.value)}
                    rows={3}
                    className={`${INPUT} p-3.5`}
                    placeholder="Your message..."
                  />

                  <input
                    value={contactPref}
                    onChange={(e) => setContactPref(e.target.value)}
                    placeholder="Contact preference (In-app / Email / Phone)"
                    className={`${INPUT} px-3.5 py-2.5`}
                  />

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#143A2B] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#143A2B]/20 transition hover:bg-[#0E2A1F]"
                  >
                    <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    Send Inquiry
                  </motion.button>
                </motion.form>
              ) : null}
            </div>
          </div>
        )}
      </ModalPresence>
    </div>
  );
}