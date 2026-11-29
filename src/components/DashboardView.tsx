import { ArrowRight, CheckCircle2, Clock, Compass, Eye, Plus, Sparkles, Trash2 } from 'lucide-react';
import { calculateBudgetBreakdown } from '../lib/spatial.ts';
import type { CatalogueItem, RoomProject } from '../types/design.ts';

interface DashboardViewProps {
  projects: RoomProject[];
  catalogue: CatalogueItem[];
  onOpenStudio: (project: RoomProject) => void;
  onOpenOptimizer: (project: RoomProject) => void;
  onOpenPresentation: (project: RoomProject) => void;
  onDeleteProject: (id: string) => void;
  onNewProject: () => void;
}

const STATUS_LABEL: Record<RoomProject['approvalStatus'], string> = {
  draft: 'Draft Specification',
  in_review: 'In Client Review',
  approved: 'Client Approved',
  changes_requested: 'Changes Requested',
};

export function DashboardView({
  projects,
  catalogue,
  onOpenStudio,
  onOpenOptimizer,
  onOpenPresentation,
  onDeleteProject,
  onNewProject,
}: DashboardViewProps) {
  return (
    <div className="max-w-[1360px] mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DED8CE] pb-6">
        <div>
          <p className="text-xs font-medium text-[#4C6654]">Architectural Workspace</p>
          <h1 className="font-editorial text-4xl font-semibold text-[#1E1F1C]">
            Room Projects
          </h1>
          <p className="text-sm text-[#5B5A55] mt-1">
            Select a room to refine in the 3D Studio, optimize circulation, or present to clients.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewProject}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Room Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="p-12 rounded-xl bg-white border border-[#DED8CE] text-center space-y-3">
          <Compass className="w-8 h-8 text-[#4C6654] mx-auto" />
          <h2 className="font-editorial text-2xl font-semibold text-[#1E1F1C]">
            No Room Projects Yet
          </h2>
          <p className="text-sm text-[#5B5A55] max-w-md mx-auto">
            Start by entering room dimensions, design preferences, and budget to generate your first
            3D interior arrangement.
          </p>
          <button
            type="button"
            onClick={onNewProject}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142]"
          >
            <Plus className="w-4 h-4" />
            Create First Room
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((proj) => {
            const budget = calculateBudgetBreakdown(proj, catalogue);
            return (
              <div
                key={proj.id}
                className="rounded-xl bg-white border border-[#DED8CE] p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  {/* Quiet inline metadata (Zero-Pill Discipline) */}
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5B5A55]">
                    <span>
                      {proj.roomType} · {proj.stylePreference}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        proj.approvalStatus === 'approved'
                          ? 'text-[#3B6E4C]'
                          : proj.approvalStatus === 'changes_requested'
                          ? 'text-[#B91C1C]'
                          : 'text-[#5B5A55]'
                      }`}
                    >
                      {proj.approvalStatus === 'approved' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {STATUS_LABEL[proj.approvalStatus]}
                    </span>
                  </div>

                  <h2 className="font-editorial text-2xl font-semibold text-[#1E1F1C] leading-snug">
                    {proj.name}
                  </h2>

                  <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#EAE5DC] text-xs">
                    <div>
                      <div className="text-[#7C7A72]">Dimensions</div>
                      <div className="font-mono tabular-nums font-medium text-[#1E1F1C]">
                        {proj.dimensions.width.toFixed(1)}×{proj.dimensions.depth.toFixed(1)}m
                      </div>
                    </div>
                    <div>
                      <div className="text-[#7C7A72]">Estimated</div>
                      <div
                        className={`font-mono tabular-nums font-medium ${
                          budget.isOverBudget ? 'text-[#B91C1C]' : 'text-[#1E1F1C]'
                        }`}
                      >
                        ${budget.totalEstimated.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#7C7A72]">Budget</div>
                      <div className="font-mono tabular-nums font-medium text-[#1E1F1C]">
                        ${proj.budgetUsd.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Palette Swatch Strip */}
                  <div className="flex items-center gap-1.5">
                    {proj.palette.slice(0, 4).map((sw) => (
                      <div
                        key={sw.name}
                        title={`${sw.name} (${sw.role})`}
                        className="h-5 flex-1 rounded border border-[#DED8CE]"
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>

                  <p className="text-xs text-[#5B5A55] line-clamp-2 leading-relaxed">
                    {proj.optimizerRationale}
                  </p>
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={() => onOpenStudio(proj)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142] transition-colors"
                  >
                    Open in 3D Studio
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenOptimizer(proj)}
                      className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-[#DED8CE] bg-[#F7F5F0] text-[11px] font-medium text-[#1E1F1C] hover:bg-[#EAE5DC]"
                    >
                      <Sparkles className="w-3 h-3 text-[#4C6654]" />
                      Optimize
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPresentation(proj)}
                      className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-[#DED8CE] bg-[#F7F5F0] text-[11px] font-medium text-[#1E1F1C] hover:bg-[#EAE5DC]"
                    >
                      <Eye className="w-3 h-3" />
                      Present
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(proj.id)}
                      className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-[#DED8CE] bg-white text-[11px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
