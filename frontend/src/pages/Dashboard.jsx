import React, { useEffect, useRef, useState } from "react";
import { Sparkles, Coins, Loader2, Download, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import OptionChips from "@/components/OptionChips";
import CategoryPicker from "@/components/CategoryPicker";
import FilterPicker from "@/components/FilterPicker";
import FabricUploader from "@/components/FabricUploader";
import BuyCreditsDialog from "@/components/BuyCreditsDialog";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const GENDERS = ["Men", "Women", "Kids"];
const STYLES = ["Western", "Traditional", "Indo-Western"];
const SLEEVES = ["Sleeveless", "Half", "3/4", "Full"];
const NECKS = ["Round", "V-neck", "Boat", "Collar", "Halter", "Square"];

export default function Dashboard() {
  const { user, refresh } = useAuth();
  const resultsRef = useRef(null);
  const [fabrics, setFabrics] = useState([]); // array of dataURLs

  const [gender, setGender] = useState(null);
  const [style, setStyle] = useState(null);
  const [sleeves, setSleeves] = useState(null);
  const [neck, setNeck] = useState(null);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({});
  const [notes, setNotes] = useState("");

  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState(null);
  const [showBuy, setShowBuy] = useState(false);
  const [useAvatar, setUseAvatar] = useState(!!user?.prefs?.use_avatar);
  const hasAvatar = !!(user?.avatar?.face_images?.length);

  useEffect(() => {
    setUseAvatar(!!user?.prefs?.use_avatar && hasAvatar);
    if (user?.avatar?.gender && !gender) {
      const g = { Male: "Men", Female: "Women", Child: "Kids" }[user.avatar.gender];
      if (g) setGender(g);
    }
  }, [user?.user_id, user?.prefs?.use_avatar, user?.avatar?.gender, gender, hasAvatar]);

  const toggleAvatar = async (next) => {
    if (next && !hasAvatar) {
      toast.error("Create your avatar first in Profile");
      return;
    }
    setUseAvatar(next);
    try { await api.patch("/prefs", { use_avatar: next }); } catch { /* ignore */ }
  };

  const onGenderChange = (g) => {
    setGender(g);
    setCategories([]);
  };

  const scrollToResults = () => {
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const generate = async (surprise = false) => {
    if (fabrics.length === 0) {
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
    scrollToResults();
    try {
      const { data } = await api.post("/generate", {
        fabric_images: fabrics,
        gender,
        style,
        sleeves,
        neck,
        categories,
        filters,
        extra_notes: notes || null,
        surprise,
        use_avatar: useAvatar,
      });
      setResults(data.images);
      await refresh();
      toast.success(`Generated ${data.images.length} looks`);
      scrollToResults();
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
    <div className="min-h-screen pb-12 grain">
      <Header onBuyCredits={() => setShowBuy(true)} />

      <main className="max-w-6xl mx-auto px-5 md:px-12 pt-8 md:pt-12 grid md:grid-cols-12 gap-8">
        {/* LEFT: controls */}
        <section className="md:col-span-5 space-y-8" data-testid="controls-panel">
          <div>
            <div className="text-xs tracking-[0.2em] uppercase text-neutral-500 mb-1">Step 01</div>
            <h2 className="font-heading text-3xl mb-4">Upload your fabric</h2>

            <button
              type="button"
              data-testid="upload-fabric-zone-wrapper"
              className="block"
            >
              <FabricUploader fabrics={fabrics} setFabrics={setFabrics} />
            </button>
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
            data-testid="use-avatar-toggle"
            onClick={() => toggleAvatar(!useAvatar)}
            className={`w-full p-3 rounded-xl border flex items-center justify-between gap-3 transition
              ${useAvatar ? "bg-ink text-white border-ink" : "bg-white border-neutral-300 hover:border-ink"}`}
          >
            <div className="flex items-center gap-3">
              {useAvatar ? <UserCheck className="h-4 w-4 text-gold" /> : <UserX className="h-4 w-4 text-neutral-500" />}
              <div className="text-left">
                <div className="text-sm font-medium">Use my avatar <span className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full ${useAvatar ? "bg-gold text-ink" : "bg-gold/15 text-gold-text"}`}>+5 credits</span></div>
                <div className={`text-[11px] ${useAvatar ? "text-neutral-300" : "text-neutral-500"}`}>
                  {hasAvatar ? "Render outfits on you · total 8 credits" : "Add face photos in Profile first"}
                </div>
              </div>
            </div>
            <div className={`relative h-5 w-9 rounded-full transition ${useAvatar ? "bg-gold" : "bg-neutral-300"}`}>
              <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${useAvatar ? "left-[18px]" : "left-0.5"}`} />
            </div>
          </button>

          <button
            type="button"
            data-testid="surprise-me-btn"
            disabled={busy || fabrics.length === 0}
            onClick={() => generate(categories.length === 0 && !style && !sleeves && !neck && !Object.keys(filters).length)}
            className="w-full py-4 rounded-xl bg-ink text-white font-heading italic text-xl flex items-center justify-center gap-2 hover:bg-neutral-800 active:scale-[0.98] transition shadow-xl disabled:opacity-50 relative overflow-hidden"
          >
            {busy ? (
              <span className="flex items-center gap-3">
                <span className="relative h-5 w-5">
                  <span className="absolute inset-0 rounded-full border-2 border-gold/30 border-t-gold animate-spin" />
                </span>
                <span className="text-base normal-case not-italic tracking-[0.15em] uppercase text-gold">
                  Tailoring…
                </span>
              </span>
            ) : (
              <>
                <Sparkles className="h-5 w-5 text-gold" /> Surprise me
                <span className="text-xs not-italic font-body opacity-70 ml-2">· {useAvatar ? 8 : 3} credits</span>
              </>
            )}
            {busy && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-transparent via-gold to-transparent animate-shimmer" style={{ backgroundSize: "200% 100%" }} />
            )}
          </button>
        </section>

        {/* RIGHT: results */}
        <section className="md:col-span-7" data-testid="results-panel" ref={resultsRef}>
          <div className="text-xs tracking-[0.2em] uppercase text-neutral-500 mb-1">Atelier</div>
          <h2 className="font-heading text-3xl mb-6">Your looks</h2>

          {busy ? (
            <div className="grid grid-cols-2 gap-3" data-testid="loading-grid">
              {[0,1,2,3].map((i) => (
                <div key={i} className="relative shimmer-bg animate-shimmer rounded-2xl aspect-[3/4] overflow-hidden">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Sparkles className="h-8 w-8 text-gold/50 animate-pulse" style={{ animationDelay: `${i * 150}ms` }} />
                  </div>
                </div>
              ))}
              <div className="col-span-2 text-center mt-4 text-sm tracking-[0.2em] uppercase text-neutral-500 animate-pulse">
                {useAvatar ? "Dressing your avatar…" : "Tailoring your vision…"}
              </div>
            </div>
          ) : results ? (
            <div className="grid grid-cols-2 gap-3" data-testid="results-grid">
              {results.map((b64, i) => (
                <div
                  key={i}
                  className="relative group rounded-2xl overflow-hidden border border-neutral-200 aspect-[3/4]"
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
              <p className="font-medium text-ink">Four editorial looks will appear here.</p>
              <p className="text-sm mt-1">Upload your fabric, set your preferences, then hit Generate.</p>
            </div>
          )}
        </section>
      </main>

      <Footer />

      <BuyCreditsDialog open={showBuy} onOpenChange={setShowBuy} />
    </div>
  );
}
