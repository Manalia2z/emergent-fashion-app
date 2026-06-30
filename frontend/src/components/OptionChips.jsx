import React from "react";

export default function OptionChips({ label, options, value, onChange, testIdPrefix, allowClear = true }) {
  return (
    <div data-testid={`chip-group-${testIdPrefix}`}>
      <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-2">
        {label}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt;
          return (
            <button
              key={opt}
              type="button"
              data-testid={`chip-${testIdPrefix}-${opt.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              onClick={() => onChange(active && allowClear ? null : opt)}
              className={`px-4 py-2 rounded-full border text-sm font-medium transition-all
                ${active
                  ? "bg-ink text-white border-ink shadow-md"
                  : "bg-transparent text-ink border-neutral-300 hover:border-ink/60"}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
