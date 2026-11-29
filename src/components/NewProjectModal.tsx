import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type {
  RoomConstraints,
  RoomDimensions,
  RoomType,
  StylePreference,
  WallSide,
} from '../types/design.ts';

interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    roomType: RoomType;
    stylePreference: StylePreference;
    budgetUsd: number;
    dimensions: RoomDimensions;
    constraints: RoomConstraints;
    runOptimizer: boolean;
  }) => Promise<void>;
}

export function NewProjectModal({ open, onClose, onCreate }: NewProjectModalProps) {
  const [name, setName] = useState('Mayfair Reading Salon');
  const [roomType, setRoomType] = useState<RoomType>('Living Room');
  const [stylePreference, setStylePreference] = useState<StylePreference>('Warm Minimalist');
  const [budgetUsd, setBudgetUsd] = useState(6500);
  const [width, setWidth] = useState(5.4);
  const [depth, setDepth] = useState(4.2);
  const [height, setHeight] = useState(2.9);
  const [doorWall, setDoorWall] = useState<WallSide>('south');
  const [windowWall, setWindowWall] = useState<WallSide>('west');
  const [seatingCapacity, setSeatingCapacity] = useState(4);
  const [workFromHome, setWorkFromHome] = useState(false);
  const [accessiblePaths, setAccessiblePaths] = useState(true);
  const [runOptimizer, setRunOptimizer] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (width < 2.5 || width > 14 || depth < 2.5 || depth > 14) {
      setError('Room width and depth must be between 2.5m and 14.0m.');
      return;
    }
    if (budgetUsd < 1000) {
      setError('Budget must be at least $1,000 USD.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onCreate({
        name: name.trim() || 'Untitled Room',
        roomType,
        stylePreference,
        budgetUsd,
        dimensions: { width, depth, height },
        constraints: {
          doorWall,
          windowWall,
          seatingCapacity,
          workFromHome,
          accessiblePaths,
        },
        runOptimizer,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create project.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-2xl rounded-xl bg-[#F7F5F0] border border-[#DED8CE] shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DED8CE] bg-white">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1E1F1C]">
              New Room Specification
            </h2>
            <p className="text-xs text-[#5B5A55]">
              Enter architectural dimensions, style direction, and budget envelope.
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

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Project Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED8CE] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Target Budget (USD)</label>
              <input
                type="number"
                required
                min={1000}
                step={100}
                value={budgetUsd}
                onChange={(e) => setBudgetUsd(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED8CE] text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Room Type</label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value as RoomType)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED8CE] text-sm"
              >
                <option value="Living Room">Living Room</option>
                <option value="Dining Room">Dining Room</option>
                <option value="Bedroom">Bedroom</option>
                <option value="Home Office">Home Office</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Design Aesthetic</label>
              <select
                value={stylePreference}
                onChange={(e) => setStylePreference(e.target.value as StylePreference)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED8CE] text-sm"
              >
                <option value="Warm Minimalist">Warm Minimalist</option>
                <option value="Japandi">Japandi</option>
                <option value="Quiet Luxury">Quiet Luxury</option>
                <option value="Mid-Century Architectural">Mid-Century Architectural</option>
              </select>
            </div>
          </div>

          {/* Measurements */}
          <div className="p-4 rounded-xl bg-white border border-[#DED8CE] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1E1F1C]">Room Measurements (Meters)</span>
              <span className="text-xs font-mono tabular-nums text-[#4C6654]">
                Floor Area: {(width * depth).toFixed(2)} m²
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-[#5B5A55] mb-1">Width (m)</label>
                <input
                  type="number"
                  step="0.1"
                  min="2.5"
                  max="14"
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5B5A55] mb-1">Depth (m)</label>
                <input
                  type="number"
                  step="0.1"
                  min="2.5"
                  max="14"
                  value={depth}
                  onChange={(e) => setDepth(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5B5A55] mb-1">Ceiling Height (m)</label>
                <input
                  type="number"
                  step="0.1"
                  min="2.2"
                  max="5.0"
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-sm font-mono tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Spatial Constraints */}
          <div className="p-4 rounded-xl bg-white border border-[#DED8CE] space-y-3">
            <span className="block text-xs font-semibold text-[#1E1F1C]">
              Architectural Constraints & Circulation
            </span>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-[#5B5A55] mb-1">Entry Door Wall</label>
                <select
                  value={doorWall}
                  onChange={(e) => setDoorWall(e.target.value as WallSide)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
                >
                  <option value="south">South Wall</option>
                  <option value="north">North Wall</option>
                  <option value="east">East Wall</option>
                  <option value="west">West Wall</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#5B5A55] mb-1">Primary Window Wall</label>
                <select
                  value={windowWall}
                  onChange={(e) => setWindowWall(e.target.value as WallSide)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
                >
                  <option value="west">West Wall</option>
                  <option value="north">North Wall</option>
                  <option value="east">East Wall</option>
                  <option value="south">South Wall</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#5B5A55] mb-1">Seating Capacity</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={seatingCapacity}
                  onChange={(e) => setSeatingCapacity(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-1 text-xs text-[#1E1F1C]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={accessiblePaths}
                  onChange={(e) => setAccessiblePaths(e.target.checked)}
                  className="accent-[#4C6654]"
                />
                Enforce 95cm accessible circulation corridor
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={workFromHome}
                  onChange={(e) => setWorkFromHome(e.target.checked)}
                  className="accent-[#4C6654]"
                />
                Include work-from-home desk zone
              </label>
            </div>
          </div>

          <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#E7EFEA] border border-[#4C6654]/30 cursor-pointer">
            <input
              type="checkbox"
              checked={runOptimizer}
              onChange={(e) => setRunOptimizer(e.target.checked)}
              className="accent-[#4C6654]"
            />
            <div className="text-xs">
              <div className="font-semibold text-[#1E1F1C] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#4C6654]" />
                Generate initial 3D layout with Smart Space Optimizer
              </div>
              <div className="text-[#5B5A55]">
                Automatically populates collision-free furniture, palette, and finishes within budget.
              </div>
            </div>
          </label>

          {error && (
            <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#DED8CE]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#DED8CE] bg-white text-xs font-medium text-[#1E1F1C] hover:bg-[#EAE5DC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142] disabled:opacity-60"
            >
              {submitting ? 'Generating Room…' : 'Create Room Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
