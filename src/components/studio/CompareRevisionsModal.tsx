import { useState } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';
import { calculateBudgetBreakdown } from '../../lib/spatial.ts';
import type { CatalogueItem, DesignRevision, RoomProject } from '../../types/design.ts';

interface CompareRevisionsModalProps {
  open: boolean;
  project: RoomProject;
  catalogue: CatalogueItem[];
  onClose: () => void;
  onSaveSnapshot: (label: string, note: string) => void;
  onRestoreRevision: (revision: DesignRevision) => void;
}

export function CompareRevisionsModal({
  open,
  project,
  catalogue,
  onClose,
  onSaveSnapshot,
  onRestoreRevision,
}: CompareRevisionsModalProps) {
  const [label, setLabel] = useState(`Revision ${project.revisions.length + 1}`);
  const [note, setNote] = useState('');
  const [leftId, setLeftId] = useState<string>(project.revisions[0]?.id || 'active');
  const [rightId, setRightId] = useState<string>(project.revisions[1]?.id || 'active');

  if (!open) return null;

  const options = [
    {
      id: 'active',
      label: 'Current Active Scene',
      note: 'Live editable workspace state',
      items: project.items,
      finishes: project.finishes,
      palette: project.palette,
      rationale: project.optimizerRationale,
    },
    ...project.revisions.map((r) => ({ ...r })),
  ];

  const left = options.find((o) => o.id === leftId) || options[0];
  const right = options.find((o) => o.id === rightId) || options[Math.min(1, options.length - 1)];

  const leftBudget = calculateBudgetBreakdown(
    {
      dimensions: project.dimensions,
      finishes: left.finishes,
      items: left.items,
      budgetUsd: project.budgetUsd,
    },
    catalogue
  );
  const rightBudget = calculateBudgetBreakdown(
    {
      dimensions: project.dimensions,
      finishes: right.finishes,
      items: right.items,
      budgetUsd: project.budgetUsd,
    },
    catalogue
  );

  const delta = rightBudget.totalEstimated - leftBudget.totalEstimated;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-4xl rounded-xl bg-[#F7F5F0] border border-[#DED8CE] shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DED8CE] bg-white">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1E1F1C]">
              Compare Alternative Designs & Saved Snapshots
            </h2>
            <p className="text-xs text-[#5B5A55]">
              Save the current layout as a snapshot or compare cost and material specifications side-by-side.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5B5A55] hover:bg-[#EAE5DC]"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Save Snapshot Form */}
          <div className="p-4 rounded-xl bg-white border border-[#DED8CE] flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1 w-full">
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Snapshot Title</label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
              />
            </div>
            <div className="flex-[1.5] w-full">
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Design Note</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Oak alternative with warm lighting"
                className="w-full px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                onSaveSnapshot(label.trim() || `Revision ${project.revisions.length + 1}`, note.trim());
                setNote('');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142] whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Snapshot
            </button>
          </div>

          {/* Comparison Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              { side: 'A', data: left, budget: leftBudget, selected: leftId, setSelected: setLeftId },
              { side: 'B', data: right, budget: rightBudget, selected: rightId, setSelected: setRightId },
            ].map((col) => (
              <div key={col.side} className="p-5 rounded-xl bg-white border border-[#DED8CE] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#4C6654]">Option {col.side}</span>
                  <select
                    value={col.selected}
                    onChange={(e) => col.setSelected(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs max-w-[230px]"
                  >
                    {options.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-3 py-3 border-y border-[#DED8CE] text-xs">
                  <div>
                    <div className="text-[#5B5A55]">Estimated Total</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-[#1E1F1C]">
                      ${col.budget.totalEstimated.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5B5A55]">Furniture</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-[#1E1F1C]">
                      ${col.budget.furnitureSubtotal.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5B5A55]">Items</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-[#1E1F1C]">
                      {col.data.items.length}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-[#5B5A55] space-y-1">
                  <div>
                    <span className="font-semibold text-[#1E1F1C]">Floor: </span>
                    {col.data.finishes.floorMaterial.replace('_', ' ')}
                  </div>
                  <div>
                    <span className="font-semibold text-[#1E1F1C]">Lighting: </span>
                    {col.data.finishes.lightingPreset.replace('_', ' ')}
                  </div>
                  {col.data.note && <p className="pt-1">{col.data.note}</p>}
                </div>

                <div className="max-h-40 overflow-y-auto space-y-1 text-xs">
                  {col.data.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between py-1 border-b border-[#EAE5DC] last:border-0"
                    >
                      <span className="text-[#1E1F1C] truncate pr-2">{item.name}</span>
                      <span className="font-mono tabular-nums text-[#5B5A55] shrink-0">
                        ${item.unitPrice}
                      </span>
                    </div>
                  ))}
                </div>

                {col.data.id !== 'active' && (
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreRevision(col.data as DesignRevision);
                      onClose();
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#4C6654] text-[#4C6654] text-xs font-semibold hover:bg-[#E7EFEA] transition-colors"
                  >
                    Restore This Revision to 3D Studio
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-[#DED8CE] flex items-center justify-between text-xs">
            <span className="text-[#5B5A55]">
              Cost Delta (Option B vs Option A)
            </span>
            <span
              className={`font-mono tabular-nums font-semibold ${
                delta <= 0 ? 'text-[#3B6E4C]' : 'text-[#B91C1C]'
              }`}
            >
              {delta <= 0 ? `-$${Math.abs(delta).toLocaleString()} savings` : `+$${delta.toLocaleString()} higher`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
