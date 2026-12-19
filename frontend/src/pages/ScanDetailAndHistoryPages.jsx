import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Camera, Trash2, Truck } from "lucide-react";
import { scanApi } from "../services/api";
import { PageShell } from "../components/common/Motion";
import { Badge, EmptyState, Loading, PageHeader, Surface } from "../components/common/UI";

export function ScanHistoryPage() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    scanApi.list().then(({ data }) => setScans(data.results || [])).finally(() => setLoading(false));
  }, []);

  const remove = async (id) => {
    await scanApi.remove(id);
    setScans((prev) => prev.filter((s) => s.id !== id));
  };

  if (loading) return <Loading label="Loading scan history..." />;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Personal Records"
        title="Scan History"
        description="Inspect or permanently delete your uploaded waste scan records and stored images."
        actions={<Link to="/scanner" className="rounded-xl bg-[#174D38] px-4 py-2 text-xs font-semibold text-white">New Scan</Link>}
      />

      {scans.length ? (
        <Surface>
          <div className="divide-y divide-[#EEF1EA]">
            {scans.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                <div className="flex items-center gap-3.5">
                  {s.image && <img src={s.image} alt="" className="h-14 w-14 rounded-xl border border-[#E2E6DC] object-cover bg-[#F7F8F3]" />}
                  <div>
                    <Link to={`/scans/${s.id}`} className="font-display text-sm font-bold text-[#202923] hover:text-[#174D38]">
                      {s.result?.detected_object || `Scan #${s.id}`}
                    </Link>
                    <p className="mt-0.5 text-xs text-[#78857C]">
                      {s.result?.effective_category_name || "Unclassified"} • {new Date(s.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Badge value={s.result?.confidence_tier || s.status} />
                  <button
                    onClick={() => remove(s.id)}
                    title="Delete scan"
                    className="rounded-xl border border-[#F2C6C6] p-2 text-[#9B2C2C] transition hover:bg-[#FCECEC]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Surface>
      ) : (
        <EmptyState
          icon={Camera}
          title="No scans in your history"
          description="Uploaded scans appear here and can be deleted at any time."
          action={<Link to="/scanner" className="rounded-xl bg-[#174D38] px-4 py-2 text-xs font-semibold text-white">Open AI Scanner</Link>}
        />
      )}
    </PageShell>
  );
}

export function ScanDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [scan, setScan] = useState(null);

  useEffect(() => {
    scanApi.get(id).then(({ data }) => setScan(data));
  }, [id]);

  if (!scan) return <Loading label="Loading scan details..." />;
  const r = scan.result;

  return (
    <PageShell className="space-y-5">
      <div className="flex items-center justify-between">
        <Link to="/history" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#174D38] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to History
        </Link>
        <button
          onClick={async () => { await scanApi.remove(scan.id); navigate("/history"); }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#F2C6C6] bg-white px-3.5 py-2 text-xs font-semibold text-[#9B2C2C] hover:bg-[#FCECEC]"
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete Scan
        </button>
      </div>

      <Surface title={r?.detected_object || `Scan #${scan.id}`} subtitle={`Model: ${r?.model_name || "N/A"}`} action={r && <Badge value={r.confidence_tier} />}>
        <div className="grid gap-6 md:grid-cols-2">
          {scan.image && <img src={scan.image} alt="Waste scan" className="max-h-80 w-full rounded-2xl border border-[#E2E6DC] bg-[#F7F8F3] object-contain" />}
          {r && (
            <div className="space-y-3 text-sm text-[#4E5A51]">
              <div><strong className="text-[#202923]">Material:</strong> {r.main_material}</div>
              <div><strong className="text-[#202923]">Category:</strong> {r.effective_category_name}</div>
              <div><strong className="text-[#202923]">Confidence:</strong> {Math.round(r.confidence_score * 100)}% ({r.confidence_tier})</div>
              <div><strong className="text-[#202923]">Sorting:</strong> {r.sorting_instructions}</div>
              <div><strong className="text-[#202923]">Disposal:</strong> {r.disposal_recommendations}</div>
              <div><strong className="text-[#202923]">Environmental Info:</strong> {r.environmental_information}</div>
              <p className="rounded-xl border border-[#E5D4A1] bg-[#FDF8E8] p-3 text-xs text-[#7B5D12]">{r.uncertainty_message}</p>
              <Link
                to={`/pickups?category=${r.effective_category}&scan=${scan.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#174D38] px-4 py-2.5 text-xs font-semibold text-white"
              >
                <Truck className="h-4 w-4 text-[#C7E88B]" /> Request Pickup
              </Link>
            </div>
          )}
        </div>
      </Surface>
    </PageShell>
  );
}
