import { useState } from 'react';
import { AlertCircle, CheckCircle2, Compass, Sparkles } from 'lucide-react';
import { api } from '../../lib/api.ts';
import type {
  OptimizerResponse,
  RoomConstraints,
  RoomDimensions,
  RoomProject,
  RoomType,
  StylePreference,
  WallSide,
} from '../../types/design.ts';

interface OptimizerPanelProps {
  project: RoomProject;
  onApplyOptimizedLayout: (result: OptimizerResponse, updatedParams: {
    dimensions: RoomDimensions;
    roomType: RoomType;
    stylePreference: StylePreference;
    budgetUsd: number;
    constraints: RoomConstraints;
  }) => void;
}

export function OptimizerPanel({ project, onApplyOptimizedLayout }: OptimizerPanelProps) {
  const [dimensions, setDimensions] = useState<RoomDimensions>(project.dimensions);
  const [roomType, setRoomType] = useState<RoomType>(project.roomType);
  const [stylePreference, setStylePreference] = useState<StylePreference>(project.stylePreference);
  const [budgetUsd, setBudgetUsd] = useState<number>(project.budgetUsd);
  const [constraints, setConstraints] = useState<RoomConstraints>(project.constraints);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewResult, setPreviewResult] = useState<OptimizerResponse | null>(null);

  const handleOptimize = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.optimizeSpace({
        dimensions,
        roomType,
        stylePreference,
        budgetUsd,
        constraints,
      });
      setPreviewResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Space optimization failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DED8CE] pb-5">
        <div>
          <div className="text-xs font-medium text-[#4C6654]">Signature Feature</div>
          <h1 className="font-editorial text-3xl font-semibold text-[#1E1F1C]">
            Smart Space Optimizer
          </h1>
          <p className="text-sm text-[#5B5A55] mt-1">
            Specify room envelope, aperture walls, circulation standards, and budget to synthesize
            an explained, collision-free 3D arrangement.
          </p>
        </div>
        <div className="font-mono tabular-nums text-xs text-[#5B5A55]">
          Active Project: <strong className="text-[#1E1F1C]">{project.name}</strong>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Constraints Form */}
        <form
          onSubmit={handleOptimize}
          className="lg:col-span-6 p-5 rounded-xl bg-white border border-[#DED8CE] space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Room Type</label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value as RoomType)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
              >
                <option value="Living Room">Living Room</option>
                <option value="Dining Room">Dining Room</option>
                <option value="Bedroom">Bedroom</option>
                <option value="Home Office">Home Office</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Style</label>
              <select
                value={stylePreference}
                onChange={(e) => setStylePreference(e.target.value as StylePreference)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
              >
                <option value="Warm Minimalist">Warm Minimalist</option>
                <option value="Japandi">Japandi</option>
                <option value="Quiet Luxury">Quiet Luxury</option>
                <option value="Mid-Century Architectural">Mid-Century Architectural</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Width (m)</label>
              <input
                type="number"
                step="0.1"
                min="2.5"
                max="14"
                value={dimensions.width}
                onChange={(e) => setDimensions({ ...dimensions, width: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Depth (m)</label>
              <input
                type="number"
                step="0.1"
                min="2.5"
                max="14"
                value={dimensions.depth}
                onChange={(e) => setDimensions({ ...dimensions, depth: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Height (m)</label>
              <input
                type="number"
                step="0.1"
                min="2.2"
                max="5.0"
                value={dimensions.height}
                onChange={(e) => setDimensions({ ...dimensions, height: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Target Budget ($)</label>
              <input
                type="number"
                min="1000"
                step="100"
                value={budgetUsd}
                onChange={(e) => setBudgetUsd(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Seating Needed</label>
              <input
                type="number"
                min={1}
                max={8}
                value={constraints.seatingCapacity}
                onChange={(e) =>
                  setConstraints({ ...constraints, seatingCapacity: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Entry Door Wall</label>
              <select
                value={constraints.doorWall}
                onChange={(e) =>
                  setConstraints({ ...constraints, doorWall: e.target.value as WallSide })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
              >
                <option value="south">South Wall</option>
                <option value="north">North Wall</option>
                <option value="east">East Wall</option>
                <option value="west">West Wall</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Primary Window</label>
              <select
                value={constraints.windowWall}
                onChange={(e) =>
                  setConstraints({ ...constraints, windowWall: e.target.value as WallSide })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
              >
                <option value="west">West Wall</option>
                <option value="north">North Wall</option>
                <option value="east">East Wall</option>
                <option value="south">South Wall</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-1 text-xs text-[#1E1F1C]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={constraints.accessiblePaths}
                onChange={(e) =>
                  setConstraints({ ...constraints, accessiblePaths: e.target.checked })
                }
                className="accent-[#4C6654]"
              />
              95cm wheelchair-accessible circulation paths
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={constraints.workFromHome}
                onChange={(e) =>
                  setConstraints({ ...constraints, workFromHome: e.target.checked })
                }
                className="accent-[#4C6654]"
              />
              Reserve dedicated work-from-home desk footprint
            </label>
          </div>

          {error && (
            <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142] disabled:opacity-60 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Synthesizing Spatial Layout…' : 'Generate Optimal Layout'}
          </button>
        </form>

        {/* Explanation & Spatial Reasoning Output */}
        <div className="lg:col-span-6 space-y-4">
          {!previewResult ? (
            <div className="p-6 rounded-xl bg-white border border-[#DED8CE] space-y-3 text-xs text-[#5B5A55]">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1E1F1C]">
                <Compass className="w-4 h-4 text-[#4C6654]" />
                Current Architectural Rationale
              </div>
              <p className="leading-relaxed">{project.optimizerRationale}</p>
              <p className="text-[11px] text-[#7C7A72]">
                Adjust any measurement or constraint on the left and click Generate Optimal Layout to
                preview a new arrangement before applying it to the 3D editor.
              </p>
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-white border border-[#DED8CE] space-y-4">
              {previewResult.warning && (
                <div className="p-2.5 rounded-lg bg-[#FEF9C3]/60 border border-[#EAB308]/40 text-[11px] text-[#854D0E] flex items-start gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{previewResult.warning}</span>
                </div>
              )}

              <div className="flex items-center justify-between border-b border-[#DED8CE] pb-3">
                <div>
                  <div className="text-xs font-semibold text-[#1E1F1C]">
                    Proposed Arrangement ({previewResult.items.length} elements)
                  </div>
                  <div className="text-[11px] text-[#4C6654] font-medium">
                    {previewResult.circulationSummary}
                  </div>
                </div>
                <span className="text-[11px] font-mono text-[#5B5A55]">
                  {previewResult.mode === 'gemini' ? 'Gemini 4' : 'Solver Demo'}
                </span>
              </div>

              <div className="space-y-2 text-xs text-[#5B5A55]">
                <div>
                  <span className="font-semibold text-[#1E1F1C]">Why This Fits: </span>
                  {previewResult.layoutRationale}
                </div>
                <div>
                  <span className="font-semibold text-[#1E1F1C]">Budget Allocation: </span>
                  {previewResult.budgetStrategy}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {previewResult.colorPalette.map((sw) => (
                  <div key={sw.name} className="space-y-1">
                    <div
                      className="h-7 rounded border border-[#DED8CE]"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <div className="text-[10px] font-medium text-[#1E1F1C] truncate">{sw.name}</div>
                  </div>
                ))}
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {previewResult.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
                  >
                    <div className="truncate pr-2">
                      <span className="font-medium text-[#1E1F1C]">{item.name}</span>
                      {item.placementReason && (
                        <div className="text-[11px] text-[#5B5A55] truncate">
                          {item.placementReason}
                        </div>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-[#1E1F1C] shrink-0">
                      ${item.unitPrice}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  onApplyOptimizedLayout(previewResult, {
                    dimensions,
                    roomType,
                    stylePreference,
                    budgetUsd,
                    constraints,
                  })
                }
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142] transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                Apply Layout & Open in 3D Editor
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
