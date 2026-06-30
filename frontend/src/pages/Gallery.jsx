import React, { useEffect, useState } from "react";
import { Download, ImageOff, Sparkles } from "lucide-react";
import Header from "@/components/Header";
import BuyCreditsDialog from "@/components/BuyCreditsDialog";
import { api } from "@/lib/api";

export default function Gallery() {
  const [gens, setGens] = useState(null);
  const [active, setActive] = useState(null);
  const [showBuy, setShowBuy] = useState(false);

  useEffect(() => {
    api.get("/generations").then(({ data }) => setGens(data.generations || [])).catch(() => setGens([]));
  }, []);

  const download = (b64, name) => {
    const a = document.createElement("a");
    a.href = `data:image/png;base64,${b64}`;
    a.download = `${name}.png`;
    a.click();
  };

  return (
    <div className="min-h-screen grain pb-20">
      <Header onBuyCredits={() => setShowBuy(true)} />

      <main className="max-w-6xl mx-auto px-5 md:px-12 pt-8 md:pt-12">
        <div className="text-xs tracking-[0.2em] uppercase text-neutral-500 mb-1">Archive</div>
        <h2 className="font-heading text-4xl mb-8">Your gallery</h2>

        {gens === null ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[0,1,2,3,4,5,6,7].map((i) => (
              <div key={i} className="aspect-[3/4] rounded-2xl shimmer-bg animate-shimmer" />
            ))}
          </div>
        ) : gens.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white/60 p-16 text-center" data-testid="gallery-empty">
            <ImageOff className="h-8 w-8 text-neutral-400 mx-auto mb-3" />
            <p className="font-medium">No looks yet</p>
            <p className="text-sm text-neutral-500 mt-1">Head to the Studio and create your first outfit.</p>
          </div>
        ) : (
          <div className="space-y-12" data-testid="gallery-list">
            {gens.map((g) => (
              <div key={g.gen_id} data-testid={`gallery-gen-${g.gen_id}`}>
                <div className="flex items-baseline justify-between mb-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                    <Sparkles className="h-3.5 w-3.5 text-gold" />
                    {g.options?.surprise ? (
                      <span className="italic">Surprise me</span>
                    ) : (
                      <>
                        {g.options?.gender && <span className="px-2 py-0.5 bg-neutral-100 rounded-full">{g.options.gender}</span>}
                        {g.options?.style && <span className="px-2 py-0.5 bg-neutral-100 rounded-full">{g.options.style}</span>}
                        {g.options?.sleeves && <span className="px-2 py-0.5 bg-neutral-100 rounded-full">{g.options.sleeves}</span>}
                        {g.options?.neck && <span className="px-2 py-0.5 bg-neutral-100 rounded-full">{g.options.neck}</span>}
                      </>
                    )}
                  </div>
                  <div className="text-xs text-neutral-400">
                    {new Date(g.created_at).toLocaleString()}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {g.images.map((b64, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActive({ b64, name: `${g.gen_id}-${i + 1}` })}
                      className={`relative group rounded-2xl overflow-hidden border border-neutral-200 ${i === 0 ? "col-span-2 row-span-2 aspect-square md:aspect-[4/5]" : "aspect-[3/4]"}`}
                    >
                      <img
                        alt={`look ${i + 1}`}
                        src={`data:image/png;base64,${b64}`}
                        className="w-full h-full object-cover transition-transform group-hover:scale-[1.03]"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {active && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActive(null)}
        >
          <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            <img
              alt="look"
              src={`data:image/png;base64,${active.b64}`}
              className="w-full rounded-2xl"
            />
            <button
              onClick={() => download(active.b64, active.name)}
              className="absolute top-3 right-3 h-10 w-10 rounded-full bg-white flex items-center justify-center shadow-lg hover:bg-neutral-50"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <BuyCreditsDialog open={showBuy} onOpenChange={setShowBuy} />
    </div>
  );
}
