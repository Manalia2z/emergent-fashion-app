import React, { useRef, useState } from "react";
import { UploadCloud, X, Camera, Plus } from "lucide-react";
import { toast } from "sonner";

const MAX = 4;

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });

export default function FabricUploader({ fabrics, setFabrics }) {
  const fileRef = useRef(null);
  const camRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const addFiles = async (files) => {
    if (!files?.length) return;
    const remaining = MAX - fabrics.length;
    const arr = Array.from(files).slice(0, remaining);
    const next = [...fabrics];
    for (const f of arr) {
      if (!f.type.startsWith("image/")) { toast.error("Image files only"); continue; }
      if (f.size > 8 * 1024 * 1024) { toast.error("Max 8MB per image"); continue; }
      next.push(await fileToDataUrl(f));
    }
    setFabrics(next);
    if (files.length > remaining) toast.message(`Max ${MAX} images`);
  };

  const removeAt = (i) => setFabrics(fabrics.filter((_, idx) => idx !== i));

  const onDrop = (e) => {
    e.preventDefault(); setDragging(false);
    addFiles(e.dataTransfer?.files);
  };

  return (
    <div data-testid="fabric-uploader">
      {fabrics.length === 0 ? (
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
          <UploadCloud className={`h-9 w-9 transition ${dragging ? "text-ink" : "text-neutral-400 group-hover:text-ink"}`} />
          <div className="mt-3 font-medium">{dragging ? "Drop it here" : "Drop a fabric photo"}</div>
          <div className="text-xs text-neutral-500 mt-1">Click or drag · up to 4 · PNG, JPG · 8MB each</div>
        </button>
      ) : (
        <div
          className={`grid grid-cols-2 gap-2 rounded-2xl ${dragging ? "ring-2 ring-ink ring-offset-2" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          {fabrics.map((src, i) => (
            <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-neutral-200" data-testid={`fabric-thumb-${i}`}>
              <img src={src} alt={`fabric ${i + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeAt(i)}
                data-testid={`remove-fabric-${i}`}
                className="absolute top-1.5 right-1.5 h-7 w-7 bg-white/90 rounded-full flex items-center justify-center hover:bg-white shadow"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {fabrics.length < MAX && (
            <button
              type="button"
              data-testid="add-more-fabric"
              onClick={() => fileRef.current?.click()}
              className="aspect-square rounded-xl border-2 border-dashed border-neutral-300 hover:border-ink flex flex-col items-center justify-center text-xs text-neutral-500 hover:text-ink transition"
            >
              <Plus className="h-5 w-5 mb-1" /> Add more
            </button>
          )}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          data-testid="pick-file-btn"
          onClick={() => fileRef.current?.click()}
          disabled={fabrics.length >= MAX}
          className="flex-1 text-xs py-2 rounded-full border border-neutral-300 hover:border-ink flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          <UploadCloud className="h-3.5 w-3.5" /> Upload
        </button>
        <button
          type="button"
          data-testid="pick-camera-btn"
          onClick={() => camRef.current?.click()}
          disabled={fabrics.length >= MAX}
          className="flex-1 text-xs py-2 rounded-full border border-neutral-300 hover:border-ink flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          <Camera className="h-3.5 w-3.5" /> Camera
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => addFiles(e.target.files)}
      />
      <input
        ref={camRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => addFiles(e.target.files)}
      />
    </div>
  );
}
