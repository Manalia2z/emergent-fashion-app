import React from "react";
import { FILTERS } from "@/data/categories";

export default function FilterPicker({ filters, onChange }) {
  const setFilter = (key, value) => {
    if (filters[key] === value) {
      const next = { ...filters };
      delete next[key];
      onChange(next);
    } else {
      onChange({ ...filters, [key]: value });
    }
  };

  return (
    <div className="space-y-4" data-testid="filter-picker">
      {Object.entries(FILTERS).map(([key, options]) => (
        <div key={key}>
          <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 font-medium mb-2">
            {key.replace("_", " ")}
          </div>
          <div className="flex flex-wrap gap-2">
            {options.map((opt) => {
              const active = filters[key] === opt;
              return (
                <button
                  type="button"
                  key={opt}
                  data-testid={`filter-${key.toLowerCase()}-${opt.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                  onClick={() => setFilter(key, opt)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-all
                    ${active ? "bg-ink text-white border-ink" : "border-neutral-300 hover:border-ink/60 text-neutral-700"}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
