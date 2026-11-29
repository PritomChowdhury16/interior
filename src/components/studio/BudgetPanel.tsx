import { AlertTriangle, ArrowRightLeft, CheckCircle2, Info } from 'lucide-react';
import type { BudgetBreakdown } from '../../lib/spatial.ts';
import type { CatalogueItem } from '../../types/design.ts';

interface BudgetPanelProps {
  breakdown: BudgetBreakdown;
  onSwapAlternative: (placedItemId: string, alternative: CatalogueItem) => void;
  readOnly?: boolean;
}

export function BudgetPanel({ breakdown, onSwapAlternative, readOnly = false }: BudgetPanelProps) {
  const barWidth = Math.min(100, Math.max(4, breakdown.utilizationPct));

  return (
    <div className="space-y-4">
      {/* Summary Header */}
      <div className="p-4 rounded-xl bg-white border border-[#DED8CE] space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-[#5B5A55]">Estimated Total Expenditure</div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#1E1F1C]">
              ${breakdown.totalEstimated.toLocaleString()}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#5B5A55]">Target Budget</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-[#1E1F1C]">
              ${breakdown.targetBudget.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Utilization Meter */}
        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-full bg-[#EAE5DC] overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                breakdown.isOverBudget ? 'bg-[#B91C1C]' : 'bg-[#4C6654]'
              }`}
              style={{ width: `${barWidth}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs">
            <span
              className={`inline-flex items-center gap-1 font-medium ${
                breakdown.isOverBudget ? 'text-[#B91C1C]' : 'text-[#3B6E4C]'
              }`}
            >
              {breakdown.isOverBudget ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Over budget by ${Math.abs(breakdown.remainingBudget).toLocaleString()}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  ${breakdown.remainingBudget.toLocaleString()} remaining
                </>
              )}
            </span>
            <span className="font-mono tabular-nums text-[#5B5A55]">
              {breakdown.utilizationPct}% utilized
            </span>
          </div>
        </div>
      </div>

      {/* Itemized Cost Breakdown */}
      <div className="p-4 rounded-xl bg-white border border-[#DED8CE] space-y-2.5 text-xs">
        <div className="font-semibold text-[#1E1F1C] pb-1 border-b border-[#DED8CE]">
          Transparent Cost Breakdown
        </div>
        <div className="flex justify-between py-1">
          <span className="text-[#5B5A55]">Furniture & Lighting</span>
          <span className="font-mono tabular-nums font-medium text-[#1E1F1C]">
            ${breakdown.furnitureSubtotal.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-[#5B5A55]">
            Flooring ({breakdown.floorAreaSqM}m² @ ${breakdown.floorMaterialRatePerSqM}/m²)
          </span>
          <span className="font-mono tabular-nums font-medium text-[#1E1F1C]">
            ${breakdown.floorMaterialCost.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-[#5B5A55]">
            Wall Plaster ({breakdown.wallAreaSqM}m² net)
          </span>
          <span className="font-mono tabular-nums font-medium text-[#1E1F1C]">
            ${breakdown.wallFinishCost.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-[#5B5A55]">Delivery & Assembly Estimate</span>
          <span className="font-mono tabular-nums font-medium text-[#1E1F1C]">
            ${breakdown.installationEstimate.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between pt-2 border-t border-[#DED8CE] font-semibold text-[#1E1F1C]">
          <span>Total Estimated Investment</span>
          <span className="font-mono tabular-nums">${breakdown.totalEstimated.toLocaleString()}</span>
        </div>
      </div>

      {/* Budget Alternatives */}
      {breakdown.alternatives.length > 0 && !readOnly && (
        <div className="p-4 rounded-xl bg-white border border-[#DED8CE] space-y-3">
          <div className="text-xs font-semibold text-[#1E1F1C]">
            Cost-Saving Alternative Specifications
          </div>
          <div className="space-y-2.5">
            {breakdown.alternatives.slice(0, 4).map((alt) => (
              <div
                key={alt.placedItemId}
                className="p-2.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2 text-xs">
                  <span className="text-[#5B5A55] line-through truncate">{alt.currentName}</span>
                  <span className="font-mono tabular-nums text-[#3B6E4C] font-semibold shrink-0">
                    -${alt.savingsUsd.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-medium text-[#1E1F1C] truncate">
                    {alt.alternativeItem.name} ·{' '}
                    <span className="font-mono tabular-nums">${alt.alternativeItem.priceUsd}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSwapAlternative(alt.placedItemId, alt.alternativeItem)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#4C6654] text-white text-[11px] font-medium hover:bg-[#3B5142] shrink-0 whitespace-nowrap"
                  >
                    <ArrowRightLeft className="w-3 h-3" />
                    Swap
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Explicit Assumptions */}
      <div className="p-3.5 rounded-xl bg-[#EAE5DC]/65 border border-[#DED8CE] space-y-1.5 text-[11px] text-[#5B5A55]">
        <div className="font-semibold text-[#1E1F1C] flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#4C6654]" />
          Estimate Assumptions
        </div>
        {breakdown.assumptions.map((line, i) => (
          <p key={i} className="leading-relaxed">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}
