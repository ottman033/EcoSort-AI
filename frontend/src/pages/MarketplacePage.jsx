import { useEffect, useState } from "react";
import { MapPin, Package, Plus, Search, ShoppingBag, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { marketApi, schemaApi } from "../services/api";
import { ModalPresence, PageShell, StaggerGrid, StaggerItem } from "../components/common/Motion";
import {
  Badge, DemoBadge, EmptyState, ErrorAlert, Loading, PageHeader, SchemaForm, SuccessAlert, Surface,
} from "../components/common/UI";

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

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({ category: "", quantity: "5", unit: "kg", city: "Casablanca", transfer_mode: "either" });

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
    return o.title.toLowerCase().includes(q) || (o.condition_notes || "").toLowerCase().includes(q) || o.category_name.toLowerCase().includes(q);
  });

  if (loading) return <Loading label="Loading recyclable material marketplace..." />;

  return (
    <PageShell className="space-y-6">
      <PageHeader
        eyebrow="Circular Economy"
        title="Recyclable Material Marketplace"
        description="Browse and offer sorted recyclable materials locally. All listings are manual—no automated matching or fabricated price estimates."
        actions={
          <button
            onClick={() => setPublishOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#174D38] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#103828]"
          >
            <Plus className="h-4 w-4 text-[#C7E88B]" /> Publish Material Offer
          </button>
        }
      />

      <ErrorAlert message={error} onClose={() => setError("")} />
      <SuccessAlert message={success} onClose={() => setSuccess("")} />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E2E6DC] bg-white p-3.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#78857C]" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search listings by material or title..."
            className="w-full rounded-xl border border-[#D7DDD1] bg-[#FAFBF7] py-2 pl-9 pr-3 text-sm focus:border-[#174D38] focus:outline-none"
          />
        </div>
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="rounded-xl border border-[#D7DDD1] bg-white px-3 py-2 text-sm">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <input value={filterCity} onChange={(e) => setFilterCity(e.target.value)} placeholder="City..." className="w-36 rounded-xl border border-[#D7DDD1] bg-white px-3 py-2 text-sm" />
        <button onClick={load} className="rounded-xl bg-[#202923] px-4 py-2 text-xs font-semibold text-white">Filter</button>
      </div>

      {visibleOffers.length ? (
        <StaggerGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleOffers.map((o) => (
            <StaggerItem key={o.id}>
              <article className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E6DC] bg-white transition hover:-translate-y-0.5 hover:border-[#174D38]">
                <div>
                  <div className="relative h-36 bg-[#EFF3EA]">
                    {o.photo ? (
                      <img src={o.photo} alt={o.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#78857C]">
                        <Package className="h-9 w-9 text-[#A8C5A0]" />
                      </div>
                    )}
                    <div className="absolute left-3 top-3 flex gap-1.5">
                      <Badge value={o.status} />
                      <DemoBadge show={o.is_demo_data} />
                    </div>
                  </div>
                  <div className="p-5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#174D38]">
                      {o.category_name} • {o.quantity} {o.unit}
                    </span>
                    <h3 className="mt-1 font-display text-base font-bold text-[#202923]">{o.title}</h3>
                    <p className="mt-1.5 line-clamp-2 text-xs text-[#5D6A61]">{o.condition_notes || "Clean sorted material ready for transfer."}</p>
                    <p className="mt-3 flex items-center gap-1 text-xs text-[#78857C]">
                      <MapPin className="h-3.5 w-3.5 text-[#174D38]" /> {o.city}{o.area_name ? `, ${o.area_name}` : ""} • {o.transfer_mode.replace("_", "-")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-[#EEF1EA] px-5 py-3 text-xs">
                  <span className="font-semibold text-[#202923]">{o.price_note || "Free for collection"}</span>
                  <button
                    onClick={() => setSelectedOffer(o)}
                    className="rounded-xl border border-[#174D38] px-3 py-1.5 font-semibold text-[#174D38] transition hover:bg-[#174D38] hover:text-white"
                  >
                    View Details
                  </button>
                </div>
              </article>
            </StaggerItem>
          ))}
        </StaggerGrid>
      ) : (
        <EmptyState icon={ShoppingBag} title="No material listings found" description="Publish sorted recyclables or clear your city/category filters." />
      )}

      <ModalPresence open={publishOpen} onClose={() => setPublishOpen(false)}>
        <Surface
          title="Publish Material Offer"
          action={<button onClick={() => setPublishOpen(false)}><X className="h-4 w-4 text-[#78857C]" /></button>}
        >
          <SchemaForm fields={fields} values={form} onChange={setForm} onSubmit={createOffer} submitLabel="Publish Listing">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4E5A51]">Optional Photo</label>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setOfferPhoto(e.target.files?.[0] || null)} className="text-xs" />
            </div>
          </SchemaForm>
        </Surface>
      </ModalPresence>

      <ModalPresence open={Boolean(selectedOffer)} onClose={() => setSelectedOffer(null)}>
        {selectedOffer && (
          <Surface
            title={selectedOffer.title}
            subtitle={`Listed by ${selectedOffer.owner_username} • ${selectedOffer.city}`}
            action={<button onClick={() => setSelectedOffer(null)}><X className="h-4 w-4 text-[#78857C]" /></button>}
          >
            <div className="space-y-4 text-sm text-[#4E5A51]">
              <div className="flex flex-wrap gap-2">
                <Badge value={selectedOffer.status} />
                <DemoBadge show={selectedOffer.is_demo_data} />
                <span className="rounded-full bg-[#E7F3E9] px-2.5 py-0.5 text-xs font-semibold text-[#174D38]">
                  {selectedOffer.quantity} {selectedOffer.unit} ({selectedOffer.category_name})
                </span>
              </div>
              <p>{selectedOffer.condition_notes || "No contamination notes provided."}</p>
              <p className="text-xs text-[#78857C]">
                Transfer: {selectedOffer.transfer_mode} • Availability: {selectedOffer.availability_window || "Flexible"} • {selectedOffer.interest_count} inquiry(s)
              </p>

              {selectedOffer.owner_username === user?.username && selectedOffer.status === "available" ? (
                <button
                  onClick={() => withdrawOffer(selectedOffer.id)}
                  className="rounded-xl border border-[#F2C6C6] px-4 py-2 text-xs font-semibold text-[#9B2C2C] hover:bg-[#FCECEC]"
                >
                  Withdraw Listing
                </button>
              ) : selectedOffer.status === "available" ? (
                <form onSubmit={expressInterest} className="space-y-2.5 border-t border-[#EEF1EA] pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#174D38]">Express Interest</p>
                  <textarea
                    required
                    value={interestMessage}
                    onChange={(e) => setInterestMessage(e.target.value)}
                    className="w-full rounded-xl border border-[#D7DDD1] p-2.5 text-xs"
                    rows={2}
                  />
                  <input
                    value={contactPref}
                    onChange={(e) => setContactPref(e.target.value)}
                    placeholder="Contact preference"
                    className="w-full rounded-xl border border-[#D7DDD1] px-3 py-2 text-xs"
                  />
                  <button className="w-full rounded-xl bg-[#174D38] py-2.5 text-xs font-semibold text-white hover:bg-[#103828]">
                    Send Inquiry
                  </button>
                </form>
              ) : null}
            </div>
          </Surface>
        )}
      </ModalPresence>
    </PageShell>
  );
}
