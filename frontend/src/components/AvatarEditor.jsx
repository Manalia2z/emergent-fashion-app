import React, { useRef, useState } from "react";
import { Camera, Plus, X, UploadCloud, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";

const SKIN = ["Fair", "Medium", "Olive", "Wheatish", "Tan", "Brown", "Dark"];
const GENDER = ["Male", "Female", "Child"];
const HAIR_TYPE = ["Straight", "Wavy", "Curly", "Coily", "Bald"];
const HAIR_COLOR = ["Black", "Dark Brown", "Brown", "Blonde", "Red", "Grey", "Coloured"];
const BODY = ["Skinny", "Slim", "Normal", "Athletic", "Curvy", "Plus"];

const toDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });

const Pill = ({ active, onClick, children, testId }) => (
  <button
    type="button"
    onClick={onClick}
    data-testid={testId}
    className={`text-xs px-3 py-1.5 rounded-full border transition
      ${active ? "bg-ink text-white border-ink" : "border-neutral-300 hover:border-ink/60 text-neutral-700"}`}
  >
    {children}
  </button>
);

export default function AvatarEditor({ initial = {}, onSaved }) {
  const faceRef = useRef(null);
  const bodyRef = useRef(null);
  const [faces, setFaces] = useState(initial.face_images?.map((b) => `data:image/jpeg;base64,${b}`) || []);
  const [body, setBody] = useState(initial.full_body_image ? `data:image/jpeg;base64,${initial.full_body_image}` : null);
  const [skin, setSkin] = useState(initial.skin_tone || null);
  const [gender, setGender] = useState(initial.gender || null);
  const [hairType, setHairType] = useState(initial.hair_type || null);
  const [hairColor, setHairColor] = useState(initial.hair_color || null);
  const [height, setHeight] = useState(initial.height || "");
  const [bodyType, setBodyType] = useState(initial.body_type || null);
  const [saving, setSaving] = useState(false);

  const addFaces = async (files) => {
    if (!files?.length) return;
    const remaining = 3 - faces.length;
    const next = [...faces];
    for (const f of Array.from(files).slice(0, remaining)) {
      if (!f.type.startsWith("image/")) continue;
      if (f.size > 6 * 1024 * 1024) { toast.error("Max 6MB per image"); continue; }
      next.push(await toDataUrl(f));
    }
    setFaces(next);
  };

  const setFullBody = async (file) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { toast.error("Max 8MB"); return; }
    setBody(await toDataUrl(file));
  };

  const save = async () => {
    if (faces.length === 0) { toast.error("Add at least one face photo"); return; }
    setSaving(true);
    try {
      const { data } = await api.patch("/avatar", {
        face_images: faces,
        full_body_image: body,
        skin_tone: skin,
        gender,
        hair_type: hairType,
        hair_color: hairColor,
        height: height || null,
        body_type: bodyType,
      });
      toast.success("Avatar saved");
      onSaved?.(data);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not save avatar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="avatar-editor">
      {/* Face images */}
      <div>
        <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-2">
          Face photos · 2-3 recommended <span className="text-rose-500">*</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {faces.map((src, i) => (
            <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-neutral-200">
              <img src={src} alt={`face ${i + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => setFaces(faces.filter((_, idx) => idx !== i))}
                data-testid={`remove-face-${i}`}
                className="absolute top-1 right-1 h-6 w-6 bg-white/90 rounded-full flex items-center justify-center shadow"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          {faces.length < 3 && (
            <button
              type="button"
              data-testid="add-face-btn"
              onClick={() => faceRef.current?.click()}
              className="aspect-square rounded-xl border-2 border-dashed border-neutral-300 hover:border-ink flex flex-col items-center justify-center text-xs text-neutral-500"
            >
              <Plus className="h-5 w-5 mb-1" /> Add
            </button>
          )}
        </div>
        <input ref={faceRef} type="file" accept="image/*" capture="user" multiple hidden onChange={(e) => addFaces(e.target.files)} />
      </div>

      {/* Full body */}
      <div>
        <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-2">
          Full body photo (optional)
        </div>
        {body ? (
          <div className="relative inline-block rounded-xl overflow-hidden border border-neutral-200 max-w-[160px]">
            <img src={body} alt="full body" className="w-full object-cover" />
            <button
              type="button"
              onClick={() => setBody(null)}
              className="absolute top-1 right-1 h-7 w-7 bg-white/90 rounded-full flex items-center justify-center shadow"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            data-testid="upload-body-btn"
            onClick={() => bodyRef.current?.click()}
            className="px-4 py-3 text-sm rounded-xl border border-dashed border-neutral-300 hover:border-ink inline-flex items-center gap-2"
          >
            <UploadCloud className="h-4 w-4" /> Upload full-body photo
          </button>
        )}
        <input ref={bodyRef} type="file" accept="image/*" hidden onChange={(e) => setFullBody(e.target.files?.[0])} />
      </div>

      {/* Attributes */}
      <Group label="Gender">
        {GENDER.map((g) => (
          <Pill key={g} active={gender === g} onClick={() => setGender(g)} testId={`avatar-gender-${g.toLowerCase()}`}>{g}</Pill>
        ))}
      </Group>

      <Group label="Skin tone">
        {SKIN.map((s) => (
          <Pill key={s} active={skin === s} onClick={() => setSkin(s)} testId={`avatar-skin-${s.toLowerCase()}`}>{s}</Pill>
        ))}
      </Group>

      <Group label="Hair type">
        {HAIR_TYPE.map((h) => (
          <Pill key={h} active={hairType === h} onClick={() => setHairType(h)}>{h}</Pill>
        ))}
      </Group>

      <Group label="Hair color">
        {HAIR_COLOR.map((h) => (
          <Pill key={h} active={hairColor === h} onClick={() => setHairColor(h)}>{h}</Pill>
        ))}
      </Group>

      <Group label="Body type">
        {BODY.map((b) => (
          <Pill key={b} active={bodyType === b} onClick={() => setBodyType(b)} testId={`avatar-body-${b.toLowerCase()}`}>{b}</Pill>
        ))}
      </Group>

      <div>
        <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-2">Height (optional)</div>
        <input
          type="text"
          value={height}
          onChange={(e) => setHeight(e.target.value)}
          placeholder="e.g. 5'6&quot; or 168 cm"
          data-testid="avatar-height-input"
          className="w-full max-w-xs rounded-xl border border-neutral-300 focus:border-ink px-4 py-3 text-sm bg-white outline-none"
        />
      </div>

      <button
        type="button"
        data-testid="avatar-save-btn"
        onClick={save}
        disabled={saving}
        className="px-6 py-3 rounded-full bg-ink text-white hover:bg-neutral-800 disabled:opacity-60 flex items-center gap-2"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {saving ? "Saving avatar…" : "Save avatar"}
      </button>
    </div>
  );
}

function Group({ label, children }) {
  return (
    <div>
      <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-2">{label}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
