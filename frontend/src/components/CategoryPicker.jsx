import React, { useState } from "react";
import { ChevronDown, ChevronRight, Check } from "lucide-react";
import { CATEGORIES } from "@/data/categories";

export default function CategoryPicker({ gender, selected, onChange }) {
  const groups = gender ? CATEGORIES[gender] : null;
  const [open, setOpen] = useState(() => (groups ? { [groups[0].group]: true } : {}));

  if (!gender) {
    return (
      <div className="p-4 rounded-xl border border-dashed border-neutral-300 text-sm text-neutral-500 bg-white/50">
        Pick a wearer above to see category options.
      </div>
    );
  }

  const toggleItem = (item) => {
    if (selected.includes(item)) onChange(selected.filter((s) => s !== item));
    else onChange([...selected, item]);
  };

  const toggleGroup = (g) => setOpen((o) => ({ ...o, [g]: !o[g] }));

  return (
    <div className="space-y-2" data-testid="category-picker">
      {groups.map((g) => {
        const isOpen = !!open[g.group];
        const count = g.items.filter((i) => selected.includes(i)).length;
        return (
          <div key={g.group} className="border border-neutral-200 rounded-xl bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => toggleGroup(g.group)}
              data-testid={`cat-group-${g.group.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-neutral-50"
            >
              <div className="flex items-center gap-2">
                {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                <span className="font-medium text-sm">{g.group}</span>
                {count > 0 && (
                  <span className="ml-1 text-[10px] tracking-wider uppercase bg-ink text-white px-1.5 py-0.5 rounded-full">
                    {count}
                  </span>
                )}
              </div>
              <span className="text-xs text-neutral-400">{g.items.length}</span>
            </button>
            {isOpen && (
              <div className="px-4 pb-4 pt-1 flex flex-wrap gap-2">
                {g.items.map((item) => {
                  const active = selected.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(item)}
                      data-testid={`cat-item-${item.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all flex items-center gap-1
                        ${active
                          ? "bg-ink text-white border-ink"
                          : "border-neutral-300 hover:border-ink/60 text-neutral-700"}`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      {item}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
