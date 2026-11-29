import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  GitCompare,
  Layers,
  Plus,
  RotateCw,
  Save,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import {
  buildPlacedItem,
  calculateBudgetBreakdown,
  clampItemToRoom,
  detectCollisions,
  FINISH_HEX,
  FLOOR_MATERIAL_INFO,
} from '../../lib/spatial.ts';
import type {
  CatalogueItem,
  ColorSwatch,
  DesignRevision,
  FloorMaterial,
  LightingPreset,
  MaterialFinish,
  PlacedItem,
  ProposedSceneAction,
  RoomFinishes,
  RoomProject,
} from '../../types/design.ts';
import { FloorPlan2D } from '../editor/FloorPlan2D.tsx';
import { RoomViewport3D } from '../editor/RoomViewport3D.tsx';
import { BudgetPanel } from './BudgetPanel.tsx';
import { CompareRevisionsModal } from './CompareRevisionsModal.tsx';
import { DesignAgentPanel } from './DesignAgentPanel.tsx';

interface DesignerWorkspaceProps {
  project: RoomProject;
  catalogue: CatalogueItem[];
  onSaveProject: (updated: RoomProject) => Promise<void>;
  onOpenPresentation: () => void;
  onRequireAuth: () => void;
  isAuthenticated: boolean;
}

const WALL_SWATCHES = [
  { name: 'Limewash Ivory', hex: '#F3EFE6' },
  { name: 'Warm Chalk', hex: '#F7F5F0' },
  { name: 'Soft Stone', hex: '#E5DFD3' },
  { name: 'Pale Sage', hex: '#E2E8E1' },
  { name: 'Warm Putty', hex: '#DDD6CA' },
];

export function DesignerWorkspace({
  project,
  catalogue,
  onSaveProject,
  onOpenPresentation,
  onRequireAuth,
  isAuthenticated,
}: DesignerWorkspaceProps) {
  const [items, setItems] = useState<PlacedItem[]>(project.items);
  const [finishes, setFinishes] = useState<RoomFinishes>(project.finishes);
  const [palette, setPalette] = useState<ColorSwatch[]>(project.palette);
  const [revisions, setRevisions] = useState<DesignRevision[]>(project.revisions);

  const [history, setHistory] = useState<{ items: PlacedItem[]; finishes: RoomFinishes }[]>([
    { items: project.items, finishes: project.finishes },
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [leftTab, setLeftTab] = useState<'catalogue' | 'finishes'>('catalogue');
  const [rightTab, setRightTab] = useState<'inspector' | 'agent' | 'budget'>('inspector');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [compareOpen, setCompareOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setItems(project.items);
    setFinishes(project.finishes);
    setPalette(project.palette);
    setRevisions(project.revisions);
    setHistory([{ items: project.items, finishes: project.finishes }]);
    setHistoryIndex(0);
    setSelectedItemId(null);
    setDirty(false);
  }, [project.id]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const pushHistory = useCallback(
    (nextItems: PlacedItem[], nextFinishes: RoomFinishes) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const next = [...sliced, { items: nextItems, finishes: nextFinishes }].slice(-25);
        setHistoryIndex(next.length - 1);
        return next;
      });
      setDirty(true);
    },
    [historyIndex]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const prev = history[historyIndex - 1];
    setItems(prev.items);
    setFinishes(prev.finishes);
    setHistoryIndex(historyIndex - 1);
    setDirty(true);
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const next = history[historyIndex + 1];
    setItems(next.items);
    setFinishes(next.finishes);
    setHistoryIndex(historyIndex + 1);
    setDirty(true);
  }, [history, historyIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const collisions = useMemo(
    () => detectCollisions(items, project.dimensions, project.constraints),
    [items, project.dimensions, project.constraints]
  );

  const collidingIds = useMemo(
    () => new Set(collisions.map((c) => c.itemId)),
    [collisions]
  );

  const budget = useMemo(
    () =>
      calculateBudgetBreakdown(
        {
          dimensions: project.dimensions,
          finishes,
          items,
          budgetUsd: project.budgetUsd,
        },
        catalogue
      ),
    [project.dimensions, project.budgetUsd, finishes, items, catalogue]
  );

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) || null,
    [items, selectedItemId]
  );

  const filteredCatalogue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogue.filter((c) => {
      const catOk = categoryFilter === 'All' || c.category === categoryFilter;
      const qOk =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.brand.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [catalogue, searchQuery, categoryFilter]);

  const handleAddCatalogueItem = (cat: CatalogueItem) => {
    const newItem = buildPlacedItem(cat, 0, 0, 0, project.dimensions);
    const nextItems = [...items, newItem];
    setItems(nextItems);
    setSelectedItemId(newItem.id);
    pushHistory(nextItems, finishes);
  };

  const handleMoveItem = useCallback((id: string, x: number, z: number) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, x, z } : it)));
  }, []);

  const handleMoveCommit = useCallback(() => {
    setItems((current) => {
      pushHistory(current, finishes);
      return current;
    });
  }, [finishes, pushHistory]);

  const handleRotateSelected = useCallback(
    (deltaDeg: number) => {
      if (!selectedItemId) return;
      const nextItems = items.map((it) => {
        if (it.id !== selectedItemId) return it;
        const nextRot = it.rotationY + (deltaDeg * Math.PI) / 180;
        const clamped = clampItemToRoom(it.x, it.z, it.width, it.depth, nextRot, project.dimensions);
        return { ...it, rotationY: nextRot, x: clamped.x, z: clamped.z };
      });
      setItems(nextItems);
      pushHistory(nextItems, finishes);
    },
    [selectedItemId, items, project.dimensions, finishes, pushHistory]
  );

  const handleChangeItemFinish = (id: string, finish: MaterialFinish) => {
    const nextItems = items.map((it) => (it.id === id ? { ...it, materialFinish: finish } : it));
    setItems(nextItems);
    pushHistory(nextItems, finishes);
  };

  const handleDeleteItem = (id: string) => {
    const nextItems = items.filter((it) => it.id !== id);
    setItems(nextItems);
    if (selectedItemId === id) setSelectedItemId(null);
    pushHistory(nextItems, finishes);
  };

  const handleDuplicateItem = (item: PlacedItem) => {
    const clamped = clampItemToRoom(
      item.x + 0.4,
      item.z + 0.4,
      item.width,
      item.depth,
      item.rotationY,
      project.dimensions
    );
    const copy: PlacedItem = {
      ...item,
      id: `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      x: clamped.x,
      z: clamped.z,
    };
    const nextItems = [...items, copy];
    setItems(nextItems);
    setSelectedItemId(copy.id);
    pushHistory(nextItems, finishes);
  };

  const handleSwapAlternative = (placedItemId: string, alternative: CatalogueItem) => {
    const nextItems = items.map((it) => {
      if (it.id !== placedItemId) return it;
      const clamped = clampItemToRoom(
        it.x,
        it.z,
        alternative.width,
        alternative.depth,
        it.rotationY,
        project.dimensions
      );
      return {
        ...it,
        catalogueId: alternative.id,
        name: alternative.name,
        width: alternative.width,
        depth: alternative.depth,
        height: alternative.height,
        unitPrice: alternative.priceUsd,
        materialFinish: alternative.defaultFinish,
        x: clamped.x,
        z: clamped.z,
      };
    });
    setItems(nextItems);
    pushHistory(nextItems, finishes);
    showToast(`Swapped to ${alternative.name}`);
  };

  const handleApplyAgentActions = (actions: ProposedSceneAction[], newPalette?: ColorSwatch[]) => {
    let nextItems = [...items];
    let nextFinishes = { ...finishes };

    for (const act of actions) {
      if (act.type === 'add_item' && act.catalogueId) {
        const cat = catalogue.find((c) => c.id === act.catalogueId);
        if (cat) {
          nextItems.push(
            buildPlacedItem(
              cat,
              act.x ?? 0,
              act.z ?? 0,
              act.rotationDeg ?? 0,
              project.dimensions,
              act.materialFinish || cat.defaultFinish
            )
          );
        }
      } else if (act.type === 'replace_item' && act.targetItemId && act.catalogueId) {
        const cat = catalogue.find((c) => c.id === act.catalogueId);
        if (cat) {
          nextItems = nextItems.map((it) =>
            it.id === act.targetItemId
              ? {
                  ...it,
                  catalogueId: cat.id,
                  name: cat.name,
                  width: cat.width,
                  depth: cat.depth,
                  height: cat.height,
                  unitPrice: cat.priceUsd,
                  materialFinish: act.materialFinish || cat.defaultFinish,
                }
              : it
          );
        }
      } else if (act.type === 'move_item' && act.targetItemId) {
        nextItems = nextItems.map((it) => {
          if (it.id !== act.targetItemId) return it;
          const clamped = clampItemToRoom(
            act.x ?? it.x,
            act.z ?? it.z,
            it.width,
            it.depth,
            it.rotationY,
            project.dimensions
          );
          return { ...it, x: clamped.x, z: clamped.z };
        });
      } else if (act.type === 'rotate_item' && act.targetItemId) {
        nextItems = nextItems.map((it) =>
          it.id === act.targetItemId && typeof act.rotationDeg === 'number'
            ? { ...it, rotationY: (act.rotationDeg * Math.PI) / 180 }
            : it
        );
      } else if (act.type === 'remove_item' && act.targetItemId) {
        nextItems = nextItems.filter((it) => it.id !== act.targetItemId);
      } else if (act.type === 'update_finishes') {
        nextFinishes = {
          ...nextFinishes,
          wallColor: act.wallColor || nextFinishes.wallColor,
          floorMaterial: act.floorMaterial || nextFinishes.floorMaterial,
          lightingPreset: act.lightingPreset || nextFinishes.lightingPreset,
        };
      }
    }

    if (newPalette && newPalette.length > 0) {
      setPalette(newPalette);
    }
    setItems(nextItems);
    setFinishes(nextFinishes);
    pushHistory(nextItems, nextFinishes);
  };

  const handleSave = async () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    try {
      await onSaveProject({
        ...project,
        items,
        finishes,
        palette,
        revisions,
      });
      setDirty(false);
      showToast('Project saved to workspace');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSnapshot = async (label: string, note: string) => {
    const snap: DesignRevision = {
      id: `rev_${Date.now().toString(36)}`,
      label,
      createdAt: new Date().toISOString(),
      note,
      items: JSON.parse(JSON.stringify(items)),
      finishes: { ...finishes },
      palette: [...palette],
    };
    const nextRevisions = [snap, ...revisions];
    setRevisions(nextRevisions);
    setDirty(true);
    if (isAuthenticated) {
      await onSaveProject({
        ...project,
        items,
        finishes,
        palette,
        revisions: nextRevisions,
      });
      setDirty(false);
    }
    showToast(`Saved snapshot "${label}"`);
  };

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}/?share=${encodeURIComponent(project.shareToken)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Client presentation link copied');
    } catch {
      showToast(`Share link ready: ?share=${project.shareToken}`);
    }
  };

  const selectedCatalogueItem = selectedItem
    ? catalogue.find((c) => c.id === selectedItem.catalogueId)
    : undefined;

  return (
    <div className="flex flex-col h-[calc(100vh-57px)] bg-[#F7F5F0]">
      {/* Studio Action Toolbar */}
      <div className="px-4 py-2.5 bg-white border-b border-[#DED8CE] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="truncate">
            <span className="font-editorial text-xl font-semibold text-[#1E1F1C]">
              {project.name}
            </span>
            <span className="ml-2.5 text-xs text-[#5B5A55]">
              {project.roomType} · {project.stylePreference} ·{' '}
              <span className="font-mono tabular-nums">${budget.totalEstimated.toLocaleString()}</span> /{' '}
              <span className="font-mono tabular-nums">${project.budgetUsd.toLocaleString()}</span>
            </span>
          </div>
          {collisions.length > 0 && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[11px] font-medium text-[#B91C1C] shrink-0">
              <AlertTriangle className="w-3.5 h-3.5" />
              {collisions.length} spatial collision{collisions.length > 1 ? 's' : ''}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {toast && (
            <span className="text-xs font-medium text-[#3B6E4C] mr-2">{toast}</span>
          )}
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DED8CE] bg-[#F7F5F0] text-xs font-medium text-[#1E1F1C] hover:bg-[#EAE5DC] whitespace-nowrap"
          >
            <GitCompare className="w-3.5 h-3.5" />
            Compare ({revisions.length})
          </button>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DED8CE] bg-[#F7F5F0] text-xs font-medium text-[#1E1F1C] hover:bg-[#EAE5DC] whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share
          </button>
          <button
            type="button"
            onClick={onOpenPresentation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DED8CE] bg-white text-xs font-medium text-[#1E1F1C] hover:bg-[#EAE5DC] whitespace-nowrap"
          >
            Client View
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142] disabled:opacity-60 whitespace-nowrap"
          >
            {dirty ? <Save className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
            {saving ? 'Saving…' : dirty ? 'Save Changes' : 'Saved'}
          </button>
        </div>
      </div>

      {/* Main 3-Column Studio Body */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[276px_1fr_336px]">
        {/* Left Sidebar: Catalogue & Finishes */}
        <aside className="border-r border-[#DED8CE] bg-[#F7F5F0] flex flex-col min-h-0 overflow-hidden">
          <div className="p-2.5 border-b border-[#DED8CE] bg-white flex gap-1">
            <button
              type="button"
              onClick={() => setLeftTab('catalogue')}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors ${
                leftTab === 'catalogue'
                  ? 'bg-[#EAE5DC] text-[#1E1F1C]'
                  : 'text-[#5B5A55] hover:text-[#1E1F1C]'
              }`}
            >
              Furniture
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('finishes')}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors ${
                leftTab === 'finishes'
                  ? 'bg-[#EAE5DC] text-[#1E1F1C]'
                  : 'text-[#5B5A55] hover:text-[#1E1F1C]'
              }`}
            >
              Room Finishes
            </button>
          </div>

          {leftTab === 'catalogue' ? (
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="p-3 space-y-2 border-b border-[#DED8CE]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#7C7A72] absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search catalogue…"
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-white border border-[#DED8CE] text-xs focus:outline-none focus:border-[#4C6654]"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DED8CE] text-xs"
                >
                  <option value="All">All Categories ({catalogue.length})</option>
                  <option value="Seating">Seating</option>
                  <option value="Tables">Tables</option>
                  <option value="Storage">Storage</option>
                  <option value="Lighting">Lighting</option>
                  <option value="Bedroom">Bedroom</option>
                  <option value="Workspace">Workspace</option>
                  <option value="Rugs & Decor">Rugs & Decor</option>
                </select>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {filteredCatalogue.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-white border border-[#DED8CE] space-y-2 hover:border-[#4C6654]/60 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#1E1F1C] truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-[#5B5A55]">
                          {item.brand} ·{' '}
                          <span className="font-mono tabular-nums">
                            {item.width.toFixed(1)}×{item.depth.toFixed(1)}m
                          </span>
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#1E1F1C] shrink-0">
                        ${item.priceUsd}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddCatalogueItem(item)}
                      className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] hover:bg-[#4C6654] hover:text-white hover:border-[#4C6654] text-[11px] font-medium text-[#1E1F1C] transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      Place in Room
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
              {/* Wall Plaster Color */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#1E1F1C]">Wall Plaster Finish</div>
                <div className="grid grid-cols-5 gap-2">
                  {WALL_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() => {
                        const next = { ...finishes, wallColor: sw.hex };
                        setFinishes(next);
                        pushHistory(items, next);
                      }}
                      className={`h-8 rounded-lg border transition-transform ${
                        finishes.wallColor === sw.hex
                          ? 'border-[#4C6654] ring-2 ring-[#4C6654]/30 scale-105'
                          : 'border-[#DED8CE]'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                </div>
              </div>

              {/* Flooring Material */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#1E1F1C]">Architectural Flooring</div>
                <div className="space-y-1.5">
                  {(Object.keys(FLOOR_MATERIAL_INFO) as FloorMaterial[]).map((key) => {
                    const info = FLOOR_MATERIAL_INFO[key];
                    const active = finishes.floorMaterial === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          const next = { ...finishes, floorMaterial: key };
                          setFinishes(next);
                          pushHistory(items, next);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors ${
                          active
                            ? 'bg-white border-[#4C6654] text-[#1E1F1C] font-semibold'
                            : 'bg-white/60 border-[#DED8CE] text-[#5B5A55] hover:bg-white'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="w-4 h-4 rounded border border-[#DED8CE]"
                            style={{ backgroundColor: info.hex }}
                          />
                          {info.label}
                        </span>
                        <span className="font-mono tabular-nums text-[11px]">
                          ${info.ratePerSqM}/m²
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lamp Illumination */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[#1E1F1C]">Accent Lamp Output</span>
                  <span className="font-mono tabular-nums text-[#5B5A55]">
                    {Math.round(finishes.lampIntensity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.0}
                  step={0.1}
                  value={finishes.lampIntensity}
                  onChange={(e) => {
                    const next = { ...finishes, lampIntensity: Number(e.target.value) };
                    setFinishes(next);
                    setDirty(true);
                  }}
                  className="w-full accent-[#4C6654]"
                />
              </div>
            </div>
          )}
        </aside>

        {/* Center 3D / 2D Viewport */}
        <section className="relative min-h-[420px] h-full">
          {viewMode === '3d' ? (
            <RoomViewport3D
              dimensions={project.dimensions}
              constraints={project.constraints}
              finishes={finishes}
              items={items}
              selectedItemId={selectedItemId}
              collidingItemIds={collidingIds}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              onSelectItem={setSelectedItemId}
              onMoveItem={handleMoveItem}
              onMoveCommit={handleMoveCommit}
              onRotateSelected={handleRotateSelected}
              onChangeLighting={(preset: LightingPreset) => {
                const next = { ...finishes, lightingPreset: preset };
                setFinishes(next);
                pushHistory(items, next);
              }}
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={historyIndex > 0}
              canRedo={historyIndex < history.length - 1}
            />
          ) : (
            <FloorPlan2D
              dimensions={project.dimensions}
              constraints={project.constraints}
              items={items}
              selectedItemId={selectedItemId}
              collidingItemIds={collidingIds}
              onSelectItem={setSelectedItemId}
              onMoveItem={handleMoveItem}
              onMoveCommit={handleMoveCommit}
              onRotateSelected={handleRotateSelected}
              onSwitchTo3D={() => setViewMode('3d')}
            />
          )}
        </section>

        {/* Right Sidebar: Inspector / AI Design Agent / Budget */}
        <aside className="border-l border-[#DED8CE] bg-[#F7F5F0] flex flex-col min-h-0 overflow-hidden">
          <div className="p-2.5 border-b border-[#DED8CE] bg-white flex gap-1">
            {(
              [
                ['inspector', 'Inspector'],
                ['agent', 'AI Agent'],
                ['budget', 'Budget'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRightTab(key)}
                className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  rightTab === key
                    ? 'bg-[#4C6654] text-white'
                    : 'text-[#5B5A55] hover:text-[#1E1F1C]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5">
            {rightTab === 'inspector' && (
              <div className="space-y-4">
                {selectedItem ? (
                  <div className="p-4 rounded-xl bg-white border border-[#DED8CE] space-y-4">
                    <div className="flex items-start justify-between gap-2 border-b border-[#DED8CE] pb-3">
                      <div>
                        <div className="text-[11px] text-[#4C6654] font-medium">
                          {selectedItem.category}
                        </div>
                        <div className="text-sm font-semibold text-[#1E1F1C]">
                          {selectedItem.name}
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#1E1F1C]">
                        ${selectedItem.unitPrice}
                      </span>
                    </div>

                    {/* Dimensions */}
                    <div className="grid grid-cols-3 gap-2 text-center py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-[11px]">
                      <div>
                        <div className="text-[#7C7A72]">Width</div>
                        <div className="font-mono tabular-nums font-medium">
                          {selectedItem.width.toFixed(2)}m
                        </div>
                      </div>
                      <div>
                        <div className="text-[#7C7A72]">Depth</div>
                        <div className="font-mono tabular-nums font-medium">
                          {selectedItem.depth.toFixed(2)}m
                        </div>
                      </div>
                      <div>
                        <div className="text-[#7C7A72]">Height</div>
                        <div className="font-mono tabular-nums font-medium">
                          {selectedItem.height.toFixed(2)}m
                        </div>
                      </div>
                    </div>

                    {/* Position Controls */}
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="block text-[11px] text-[#5B5A55] mb-1">X Position (m)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={Number(selectedItem.x.toFixed(2))}
                          onChange={(e) => {
                            const clamped = clampItemToRoom(
                              Number(e.target.value),
                              selectedItem.z,
                              selectedItem.width,
                              selectedItem.depth,
                              selectedItem.rotationY,
                              project.dimensions
                            );
                            handleMoveItem(selectedItem.id, clamped.x, clamped.z);
                            setDirty(true);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#5B5A55] mb-1">Z Position (m)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={Number(selectedItem.z.toFixed(2))}
                          onChange={(e) => {
                            const clamped = clampItemToRoom(
                              selectedItem.x,
                              Number(e.target.value),
                              selectedItem.width,
                              selectedItem.depth,
                              selectedItem.rotationY,
                              project.dimensions
                            );
                            handleMoveItem(selectedItem.id, clamped.x, clamped.z);
                            setDirty(true);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] font-mono tabular-nums"
                        />
                      </div>
                    </div>

                    {/* Rotation */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#5B5A55]">Orientation</span>
                        <span className="font-mono tabular-nums font-medium">
                          {Math.round(((selectedItem.rotationY * 180) / Math.PI) % 360)}°
                        </span>
                      </div>
                      <div className="flex gap-1.5">
                        {[-90, -15, 15, 90].map((deg) => (
                          <button
                            key={deg}
                            type="button"
                            onClick={() => handleRotateSelected(deg)}
                            className="flex-1 py-1.5 rounded-lg border border-[#DED8CE] bg-[#F7F5F0] hover:bg-[#EAE5DC] text-[11px] font-mono"
                          >
                            {deg > 0 ? `+${deg}°` : `${deg}°`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Material Finish Swatches */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-medium text-[#1E1F1C]">
                        Material Finish ·{' '}
                        <span className="text-[#5B5A55] font-normal">
                          {selectedItem.materialFinish}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(selectedCatalogueItem?.materialOptions || [
                          'Ivory Boucle',
                          'Muted Sage',
                          'Charcoal Wool',
                          'White Oak',
                          'Smoked Walnut',
                          'Honed Travertine',
                        ] as MaterialFinish[]).map((mat) => (
                          <button
                            key={mat}
                            type="button"
                            title={mat}
                            onClick={() => handleChangeItemFinish(selectedItem.id, mat)}
                            className={`w-7 h-7 rounded-full border transition-transform ${
                              selectedItem.materialFinish === mat
                                ? 'border-[#4C6654] ring-2 ring-[#4C6654]/35 scale-110'
                                : 'border-[#DED8CE]'
                            }`}
                            style={{ backgroundColor: FINISH_HEX[mat] || '#D7D1C5' }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Collision Note */}
                    {collidingIds.has(selectedItem.id) && (
                      <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[11px] text-[#B91C1C]">
                        {collisions
                          .filter((c) => c.itemId === selectedItem.id)
                          .map((c) => c.reason)
                          .join(' · ')}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 pt-2 border-t border-[#DED8CE]">
                      <button
                        type="button"
                        onClick={() => handleDuplicateItem(selectedItem)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#DED8CE] bg-[#F7F5F0] text-xs font-medium hover:bg-[#EAE5DC]"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(selectedItem.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-white border border-[#DED8CE] text-xs text-[#5B5A55] space-y-2">
                    <div className="flex items-center gap-1.5 font-semibold text-[#1E1F1C]">
                      <Layers className="w-3.5 h-3.5 text-[#4C6654]" />
                      Scene Object Inspector
                    </div>
                    <p>
                      Click any piece in the 3D room or select an item below to edit its position,
                      orientation, and upholstery/timber finish.
                    </p>
                  </div>
                )}

                {/* Placed Items Inventory */}
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#1E1F1C]">
                    Placed Items ({items.length})
                  </div>
                  {items.map((it) => {
                    const isSelected = it.id === selectedItemId;
                    const isCol = collidingIds.has(it.id);
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => setSelectedItemId(it.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                          isSelected
                            ? 'bg-white border-[#4C6654] text-[#1E1F1C]'
                            : 'bg-white/75 border-[#DED8CE] text-[#5B5A55] hover:bg-white'
                        }`}
                      >
                        <div className="truncate pr-2">
                          <div className="font-medium text-[#1E1F1C] truncate">{it.name}</div>
                          <div className="text-[11px] flex items-center gap-1.5">
                            <span>{it.materialFinish}</span>
                            {isCol && <span className="text-[#B91C1C] font-medium">· Overlap</span>}
                          </div>
                        </div>
                        <span className="font-mono tabular-nums text-[#1E1F1C] shrink-0">
                          ${it.unitPrice}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {rightTab === 'agent' && (
              <DesignAgentPanel
                project={{ ...project, items, finishes, palette }}
                onApplyActions={handleApplyAgentActions}
              />
            )}

            {rightTab === 'budget' && (
              <BudgetPanel
                breakdown={budget}
                onSwapAlternative={handleSwapAlternative}
              />
            )}
          </div>
        </aside>
      </div>

      <CompareRevisionsModal
        open={compareOpen}
        project={{ ...project, items, finishes, palette, revisions }}
        catalogue={catalogue}
        onClose={() => setCompareOpen(false)}
        onSaveSnapshot={handleSaveSnapshot}
        onRestoreRevision={(rev) => {
          setItems(rev.items);
          setFinishes(rev.finishes);
          setPalette(rev.palette);
          pushHistory(rev.items, rev.finishes);
          showToast(`Restored "${rev.label}"`);
        }}
      />
    </div>
  );
}
