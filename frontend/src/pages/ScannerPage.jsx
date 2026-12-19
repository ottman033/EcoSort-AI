import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle, Camera, CheckCircle2, Info, Recycle, ShieldAlert,
  Sparkles, Truck, Upload,
} from "lucide-react";
import { recyclingApi, scanApi } from "../services/api";
import { PageShell } from "../components/common/Motion";
import { Badge, ErrorAlert, PageHeader, SuccessAlert, Surface } from "../components/common/UI";

export default function ScannerPage() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [city, setCity] = useState("Casablanca");
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [scan, setScan] = useState(null);
  const [categories, setCategories] = useState([]);
  const [manualCategory, setManualCategory] = useState("");

  useEffect(() => {
    recyclingApi.categories().then(({ data }) => setCategories(data)).catch(() => {});
  }, []);

  const onFileSelect = (selected) => {
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setScan(null);
    setError("");
    setSuccess("");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) onFileSelect(e.dataTransfer.files[0]);
  };

  const analyze = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    setSuccess("");
    const fd = new FormData();
    fd.append("image", file);
    fd.append("city", city);
    try {
      const { data } = await scanApi.upload(fd);
      setScan(data);
      setManualCategory(data.result?.effective_category_slug || "");
    } catch (err) {
      setError(err.response?.data?.detail || "Classification failed.");
    } finally {
      setLoading(false);
    }
  };

  const correctCategory = async () => {
    if (!scan || !manualCategory) return;
    try {
      const { data } = await scanApi.correct(scan.id, manualCategory);
      setScan(data);
      setSuccess("Category updated and recycling guidance refreshed.");
    } catch {
      setError("Failed to update category.");
    }
  };

  const submitFeedback = async () => {
    if (!scan) return;
    await scanApi.feedback(scan.id, {
      feedback_type: "classification_review",
      comment: "Flagged from AI Scanner UI for admin review.",
      suggested_correction: manualCategory,
    });
    setSuccess("Feedback submitted for administrator review.");
  };

  const res = scan?.result;
  const confPercent = res ? Math.round(res.confidence_score * 100) : 0;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Computer Vision Triage"
        title="AI Waste Scanner"
        description="Upload or capture an item photo. OpenCV verifies visual quality while PyTorch CLIP identifies the material and disposal path."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Surface title="1. Capture or Upload Item" className="lg:col-span-5">
          <div className="space-y-4">
            <label
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-7 text-center transition ${
                dragActive
                  ? "border-[#174D38] bg-[#E7F3E9]"
                  : "border-[#CBD4C4] bg-[#FAFBF7] hover:border-[#174D38] hover:bg-[#F1F5EC]"
              }`}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E7F3E9] text-[#174D38]">
                <Upload className="h-5 w-5" />
              </span>
              <span className="mt-3 text-sm font-semibold text-[#202923]">Drop waste photo here, or browse</span>
              <span className="mt-1 text-xs text-[#78857C]">JPG, PNG, WEBP up to 10 MB</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onFileSelect(e.target.files?.[0])} />
            </label>

            <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D7DDD1] bg-white py-2.5 text-sm font-semibold text-[#202923] transition hover:border-[#174D38]">
              <Camera className="h-4 w-4 text-[#174D38]" /> Capture with Camera
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFileSelect(e.target.files?.[0])} />
            </label>

            {preview && (
              <div className="relative overflow-hidden rounded-2xl border border-[#E2E6DC] bg-[#F7F8F3]">
                <img src={preview} alt="Waste preview" className="max-h-64 w-full object-contain" />
                {loading && (
                  <div className="pointer-events-none absolute inset-0 bg-[#174D38]/15">
                    <div className="animate-scanline h-1 w-full bg-[#C7E88B]" />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4E5A51]">City (for local rule lookup)</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Casablanca, Rabat"
                className="w-full rounded-xl border border-[#D7DDD1] bg-white px-3.5 py-2.5 text-sm focus:border-[#174D38] focus:outline-none"
              />
            </div>

            <button
              onClick={analyze}
              disabled={!file || loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#174D38] py-3 text-sm font-semibold text-white transition hover:bg-[#103828] disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4 text-[#C7E88B]" />
              {loading ? "Analyzing with PyTorch CLIP..." : "Analyze Waste Item"}
            </button>

            <ErrorAlert message={error} onClose={() => setError("")} />
            <SuccessAlert message={success} onClose={() => setSuccess("")} />
          </div>
        </Surface>

        <Surface title="2. Identification & Sorting Report" className="lg:col-span-7">
          {loading && (
            <div className="space-y-4 py-8">
              <div className="flex items-center gap-3 text-sm font-semibold text-[#174D38]">
                <span className="h-3 w-3 animate-ping rounded-full bg-[#174D38]" />
                Running OpenCV diagnostics & CLIP material classification...
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-[#E7ECE2]">
                <motion.div
                  initial={{ x: "-100%" }}
                  animate={{ x: "100%" }}
                  transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
                  className="h-full w-1/2 rounded-full bg-[#174D38]"
                />
              </div>
            </div>
          )}

          {!loading && !res && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D7DDD1] bg-[#FAFBF7] px-6 py-16 text-center">
              <Recycle className="h-10 w-10 text-[#A8C5A0]" />
              <p className="mt-3 font-display text-base font-semibold text-[#202923]">Ready for classification</p>
              <p className="mt-1 max-w-sm text-xs text-[#78857C]">
                Upload a waste photo on the left to view the detected object, material, confidence score, contamination risks, and preparation instructions.
              </p>
            </div>
          )}

          {res && !loading && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF1EA] pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#78857C]">
                    Identified Object
                  </span>
                  <h3 className="mt-0.5 font-display text-2xl font-bold text-[#202923]">{res.detected_object}</h3>
                  <p className="mt-1 text-sm text-[#4E5A51]">
                    Material: <strong className="text-[#202923]">{res.main_material}</strong> • Category:{" "}
                    <span className="font-semibold text-[#174D38]">{res.effective_category_name}</span>
                  </p>
                </div>
                <Badge value={res.confidence_tier} label={`${res.confidence_tier} confidence`} />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#4E5A51]">Model Confidence Score</span>
                  <span className="font-bold text-[#174D38]">{confPercent}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EAEFE5]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, Math.max(8, confPercent))}%` }}
                    transition={{ duration: 0.5 }}
                    className="h-full rounded-full bg-[#174D38]"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#E2E6DC] bg-[#FAFBF7] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#78857C]">Recyclability Status</p>
                  <p className="mt-1 font-display text-sm font-bold capitalize text-[#174D38]">
                    {res.recyclability_status.replaceAll("_", " ")}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E6DC] bg-[#FAFBF7] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#78857C]">Contamination Check</p>
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-[#4E5A51]">
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8A5A10]" />
                    <span>{res.possible_contamination || "None noted."}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-[#E2E6DC] bg-white p-4 text-sm">
                <div>
                  <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#174D38]">Sorting Instructions</h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#4E5A51]">{res.sorting_instructions}</p>
                </div>
                <div className="border-t border-[#EEF1EA] pt-3">
                  <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#174D38]">Preparation & Disposal</h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#4E5A51]">{res.disposal_recommendations}</p>
                </div>
              </div>

              <div className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${
                res.confidence_tier === "high"
                  ? "border-[#BBD7C2] bg-[#E7F3E9] text-[#174D38]"
                  : "border-[#E5D4A1] bg-[#FDF8E8] text-[#7B5D12]"
              }`}>
                {res.confidence_tier === "high" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                <span>{res.uncertainty_message}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-[#EEF1EA] pt-4">
                <Link
                  to={`/pickups?category=${res.effective_category}&scan=${scan.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#174D38] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#103828]"
                >
                  <Truck className="h-4 w-4 text-[#C7E88B]" /> Request Pickup for This Material
                </Link>
                <Link
                  to={`/scans/${scan.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7DDD1] px-3.5 py-2.5 text-xs font-semibold text-[#202923] hover:border-[#174D38]"
                >
                  <Info className="h-3.5 w-3.5" /> Full Report
                </Link>
                <button
                  onClick={submitFeedback}
                  className="rounded-xl border border-[#D7DDD1] px-3.5 py-2.5 text-xs font-medium text-[#78857C] hover:text-[#202923]"
                >
                  Report Misclassification
                </button>
              </div>

              <div className="rounded-2xl bg-[#F7F8F3] p-3.5">
                <label className="mb-1.5 block text-xs font-semibold text-[#4E5A51]">Manual Category Override</label>
                <div className="flex gap-2">
                  <select
                    value={manualCategory}
                    onChange={(e) => setManualCategory(e.target.value)}
                    className="flex-1 rounded-xl border border-[#D7DDD1] bg-white px-3 py-2 text-xs"
                  >
                    {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                  <button
                    onClick={correctCategory}
                    className="rounded-xl border border-[#174D38] bg-white px-3.5 py-2 text-xs font-semibold text-[#174D38] hover:bg-[#E7F3E9]"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </Surface>
      </div>
    </PageShell>
  );
}
