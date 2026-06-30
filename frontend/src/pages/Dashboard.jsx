import React, { useRef, useState } from "react";
import { UploadCloud, Sparkles, Coins, X, Loader2, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import OptionChips from "@/components/OptionChips";
import CategoryPicker from "@/components/CategoryPicker";
import FilterPicker from "@/components/FilterPicker";
import BuyCreditsDialog from "@/components/BuyCreditsDialog";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const GENDERS = ["Men", "Women", "Kids"];
const STYLES = ["Western", "Traditional", "Indo-Western"];
const SLEEVES = ["Sleeveless", "Half", "3/4", "Full"];
const NECKS = ["Round", "V-neck", "Boat", "Collar", "Halter", "Square"];

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });

export default function Dashboard() {
  const { user, refresh } = useAuth();
  const fileRef = useRef(null);
  const [fabricUrl, setFabricUrl] = useState(null);
  const [fabricB64, setFabricB64] = useState(null);
  const [dragging, setDragging] = useState(false);

  const [gender, setGender] = useState(null);
  const [style, setStyle] = useState(null);
  const [sleeves, setSleeves] = useState(null);
  const [neck, setNeck] = useState(null);
  const [categories, setCategories] = useState([]); // multi-select
  const [filters, setFilters] = useState({}); // {Fit:..., Occasion:..., etc}
  const [notes, setNotes] = useState("");

  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState(null);
  const [showBuy, setShowBuy] = useState(false);

  const handleFile = async (f) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      toast.error("Image too large (max 8MB)");
      return;
    }
    const dataUrl = await fileToDataUrl(f);
    setFabricUrl(dataUrl);
    setFabricB64(dataUrl);
    setResults(null);
  };

  const onPick = (e) => handleFile(e.target.files?.[0]);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer?.files?.[0];
    handleFile(f);
  };

  const clearFabric = () => {
    setFabricUrl(null);
    setFabricB64(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  // when gender changes, drop categories that no longer belong (keep simple: clear)
  const onGenderChange = (g) => {
    setGender(g);
    setCategories([]);
  };

  const generate = async (surprise = false) => {
    if (!fabricB64) {
      toast.error("Upload a fabric image first");
      return;
    }
    if ((user?.credits ?? 0) < 2) {
      setShowBuy(true);
      toast.error("Not enough credits");
      return;
    }
    setBusy(true);
    setResults(null);
    try {
      const { data } = await api.post("/generate", {
        fabric_image_b64: fabricB64,
        gender,
        style,
        sleeves,
        neck,
        categories,
        filters,
        extra_notes: notes || null,
        surprise,
      });
      setResults(data.images);
      await refresh();
      toast.success(`Generated ${data.images.length} looks`);
    } catch (e) {
      const detail = e?.response?.data?.detail;
      if (e?.response?.status === 402) setShowBuy(true);
      toast.error(detail || "Generation failed. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const download = (b64, idx) => {
    const a = document.createElement("a");
    a.href = `data:image/png;base64,${b64}`;
    a.download = `stylecraft-${Date.now()}-${idx + 1}.png`;
    a.click();
  };

  return (
    <div className="min-h-screen pb-32 md:pb-12 grain">
      <Header onBuyCredits={() => setShowBuy(true)} />

      <main className="max-w-6xl mx-auto px-5 md:px-12 pt-8 md:pt-12 grid md:grid-cols-12 gap-8">
        {/* LEFT: controls */}
        <section className="md:col-span-5 space-y-8" data-testid="controls-panel">
          <div>
            <div className="text-xs tracking-[0.2em] uppercase text-neutral-500 mb-1">Step 01</div>
            <h2 className="font-heading text-3xl mb-4">Upload your fabric</h2>

            <button
              type="button"
              data-testid="upload-fabric-zone"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`w-full aspect-[4/3] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center bg-white relative overflow-hidden group transition
                ${dragging ? "border-ink bg-neutral-50 scale-[1.01]" : "border-neutral-300 hover:border-ink"}`}
            >
              {fabricUrl ? (
                <>
                  <img src={fabricUrl} alt="fabric" className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/60 to-transparent text-white text-xs flex justify-between">
                    <span>Replace fabric</span>
                    <span
                      role="button"
                      data-testid="clear-fabric-btn"
                      onClick={(e) => { e.stopPropagation(); clearFabric(); }}
                      className="hover:text-gold flex items-center gap-1"
                    >
                      <X className="h-3.5 w-3.5" /> remove
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <UploadCloud className={`h-9 w-9 transition ${dragging ? "text-ink" : "text-neutral-400 group-hover:text-ink"}`} />
                  <div className="mt-3 font-medium">
                    {dragging ? "Drop it here" : "Drop a fabric photo"}
                  </div>
                  <div className="text-xs text-neutral-500 mt-1">Click or drag · PNG, JPG · up to 8MB</div>
                </>
              )}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPick} data-testid="fabric-file-input" />
          </div>

          <div className="space-y-6">
            <div className="text-xs tracking-[0.2em] uppercase text-neutral-500">Step 02 · Tailor it</div>
            <OptionChips label="Wearer" options={GENDERS} value={gender} onChange={onGenderChange} testIdPrefix="gender" />
            <OptionChips label="Style" options={STYLES} value={style} onChange={setStyle} testIdPrefix="style" />

            <div>
              <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-2 flex items-center justify-between">
                <span>Categories <span className="ml-2 normal-case tracking-normal text-neutral-400">(multi-select)</span></span>
                {categories.length > 0 && (
                  <button
                    data-testid="clear-categories-btn"
                    onClick={() => setCategories([])}
                    className="text-[10px] tracking-normal normal-case underline text-neutral-500 hover:text-ink"
                  >
                    clear ({categories.length})
                  </button>
                )}
              </div>
              <CategoryPicker gender={gender} selected={categories} onChange={setCategories} />
            </div>

            <OptionChips label="Sleeves" options={SLEEVES} value={sleeves} onChange={setSleeves} testIdPrefix="sleeves" />
            <OptionChips label="Neckline" options={NECKS} value={neck} onChange={setNeck} testIdPrefix="neck" />

            <div>
              <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-3">
                Filters
              </div>
              <FilterPicker filters={filters} onChange={setFilters} />
            </div>

            <div>
              <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-2">
                Notes (optional)
              </div>
              <textarea
                data-testid="notes-input"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. floor length, asymmetric hem, embroidered border…"
                className="w-full rounded-xl border border-neutral-300 focus:border-ink focus:ring-0 px-4 py-3 text-sm bg-white outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            data-testid="surprise-me-btn"
            disabled={busy}
            onClick={() => generate(true)}
            className="w-full py-3.5 rounded-xl border border-gold bg-[#FDFBF7] text-gold-text font-heading italic text-lg flex items-center justify-center gap-2 hover:bg-gold hover:text-white transition shadow-sm disabled:opacity-50"
          >
            <Sparkles className="h-5 w-5" /> Surprise me
          </button>
        </section>

        {/* RIGHT: results */}
        <section className="md:col-span-7" data-testid="results-panel">
          <div className="text-xs tracking-[0.2em] uppercase text-neutral-500 mb-1">Atelier</div>
          <h2 className="font-heading text-3xl mb-6">Your looks</h2>

          {busy ? (
            <div className="grid grid-cols-2 gap-3" data-testid="loading-grid">
              {[0,1,2,3,4].map((i) => (
                <div
                  key={i}
                  className={`shimmer-bg animate-shimmer rounded-2xl ${i === 0 ? "col-span-2 aspect-[16/10]" : "aspect-[3/4]"}`}
                />
              ))}
              <div className="col-span-2 text-center mt-4 text-sm tracking-[0.2em] uppercase text-neutral-500 animate-pulse">
                Tailoring your vision…
              </div>
            </div>
          ) : results ? (
            <div className="grid grid-cols-2 gap-3" data-testid="results-grid">
              {results.map((b64, i) => (
                <div
                  key={i}
                  className={`relative group rounded-2xl overflow-hidden border border-neutral-200 ${i === 0 ? "col-span-2 aspect-[16/10]" : "aspect-[3/4]"}`}
                  data-testid={`result-image-${i}`}
                >
                  <img
                    alt={`look ${i + 1}`}
                    src={`data:image/png;base64,${b64}`}
                    className="w-full h-full object-cover transition-transform group-hover:scale-[1.03]"
                  />
                  <button
                    onClick={() => download(b64, i)}
                    data-testid={`download-${i}`}
                    className="absolute top-2 right-2 h-9 w-9 rounded-full bg-white/85 backdrop-blur flex items-center justify-center hover:bg-white shadow"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white/60 p-10 text-center text-neutral-500">
              <Sparkles className="h-7 w-7 text-gold mx-auto mb-3" />
              <p className="font-medium text-ink">Five editorial looks will appear here.</p>
              <p className="text-sm mt-1">Upload a fabric, set your preferences, then hit Generate.</p>
            </div>
          )}
        </section>
      </main>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-pearl/85 backdrop-blur-xl border-t border-neutral-200 md:static md:bg-transparent md:border-0">
        <div className="max-w-6xl mx-auto px-5 md:px-12 py-3 md:py-8 flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-sm text-neutral-600 shrink-0">
            <Coins className="h-4 w-4 text-gold" />
            <span data-testid="credits-display">{user?.credits ?? 0} credits</span>
          </div>
          <Button
            data-testid="generate-btn"
            disabled={busy || !fabricB64}
            onClick={() => generate(false)}
            className="flex-1 rounded-full bg-ink hover:bg-neutral-800 text-white text-base py-6 active:scale-[0.98] transition shadow-xl disabled:opacity-50"
          >
            {busy ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generating…</>
            ) : (
              <>Generate · 2 Credits</>
            )}
          </Button>
        </div>
      </div>

      <BuyCreditsDialog open={showBuy} onOpenChange={setShowBuy} />
    </div>
  );
}
