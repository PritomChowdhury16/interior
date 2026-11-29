import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, MessageSquare, Share2, XCircle } from 'lucide-react';
import { calculateBudgetBreakdown } from '../lib/spatial.ts';
import type { ApprovalStatus, CatalogueItem, RoomProject } from '../types/design.ts';
import { RoomViewport3D } from './editor/RoomViewport3D.tsx';
import { BudgetPanel } from './studio/BudgetPanel.tsx';

interface ClientPresentationViewProps {
  project: RoomProject;
  catalogue: CatalogueItem[];
  isAuthenticated: boolean;
  isPublicShare?: boolean;
  onBack?: () => void;
  onRequireAuth: () => void;
  onSubmitApproval: (status: ApprovalStatus, message: string) => Promise<void>;
}

export function ClientPresentationView({
  project,
  catalogue,
  isAuthenticated,
  isPublicShare = false,
  onBack,
  onRequireAuth,
  onSubmitApproval,
}: ClientPresentationViewProps) {
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const budget = useMemo(() => calculateBudgetBreakdown(project, catalogue), [project, catalogue]);

  const handleAction = async (status: ApprovalStatus) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmitApproval(
        status,
        comment.trim() ||
          (status === 'approved'
            ? 'Approved architectural layout and budget specification.'
            : status === 'changes_requested'
            ? 'Requested layout or material adjustments.'
            : 'Submitted for client sign-off.')
      );
      setComment('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record approval update.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyShareUrl = async () => {
    const url = `${window.location.origin}/?share=${encodeURIComponent(project.shareToken)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1E1F1C]">
      <div className="max-w-[1360px] mx-auto px-6 py-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DED8CE] pb-5">
          <div className="space-y-1">
            {!isPublicShare && onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B5A55] hover:text-[#1E1F1C] mb-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Return to Studio
              </button>
            )}
            <div className="text-xs text-[#4C6654] font-medium">
              Client Presentation Specification · {project.roomType} · {project.stylePreference}
            </div>
            <h1 className="font-editorial text-4xl font-semibold text-[#1E1F1C]">
              {project.name}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={copyShareUrl}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DED8CE] bg-white text-xs font-medium hover:bg-[#EAE5DC]"
            >
              <Share2 className="w-3.5 h-3.5" />
              {copied ? 'Link Copied' : 'Copy Share Link'}
            </button>
            <div className="px-3.5 py-2 rounded-lg bg-white border border-[#DED8CE] text-xs font-medium">
              Status:{' '}
              <span
                className={
                  project.approvalStatus === 'approved'
                    ? 'text-[#3B6E4C] font-semibold'
                    : project.approvalStatus === 'changes_requested'
                    ? 'text-[#B91C1C] font-semibold'
                    : 'text-[#1E1F1C] font-semibold'
                }
              >
                {project.approvalStatus.replace('_', ' ')}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns: Full 3D Interactive Showcase + Spec Sheet */}
          <div className="lg:col-span-8 space-y-6">
            <div className="h-[520px] rounded-xl overflow-hidden border border-[#DED8CE] bg-[#EAE5DC]">
              <RoomViewport3D
                dimensions={project.dimensions}
                constraints={project.constraints}
                finishes={project.finishes}
                items={project.items}
                selectedItemId={null}
                collidingItemIds={new Set()}
                readOnly
              />
            </div>

            <div className="p-6 rounded-xl bg-white border border-[#DED8CE] space-y-4">
              <h2 className="font-editorial text-2xl font-semibold text-[#1E1F1C]">
                Architectural Rationale & Material Palette
              </h2>
              <p className="text-sm text-[#5B5A55] leading-relaxed">
                {project.optimizerRationale}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {project.palette.map((sw) => (
                  <div key={sw.name} className="space-y-1.5">
                    <div
                      className="h-12 rounded-lg border border-[#DED8CE]"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <div className="text-xs font-semibold text-[#1E1F1C]">{sw.name}</div>
                    <div className="text-[11px] text-[#7C7A72]">{sw.role}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Furniture Schedule Table */}
            <div className="p-6 rounded-xl bg-white border border-[#DED8CE] space-y-4">
              <h2 className="font-editorial text-2xl font-semibold text-[#1E1F1C]">
                Furniture & Fixture Schedule
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-[#DED8CE] text-[#5B5A55]">
                      <th className="py-2 pr-3 font-medium">Piece</th>
                      <th className="py-2 px-3 font-medium">Finish</th>
                      <th className="py-2 px-3 font-medium">Dimensions</th>
                      <th className="py-2 pl-3 font-medium text-right">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {project.items.map((item) => (
                      <tr key={item.id} className="border-b border-[#EAE5DC] last:border-0">
                        <td className="py-2.5 pr-3 font-medium text-[#1E1F1C]">{item.name}</td>
                        <td className="py-2.5 px-3 text-[#5B5A55]">{item.materialFinish}</td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-[#5B5A55]">
                          {item.width.toFixed(2)} × {item.depth.toFixed(2)} × {item.height.toFixed(2)}m
                        </td>
                        <td className="py-2.5 pl-3 font-mono tabular-nums text-right font-medium">
                          ${item.unitPrice.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Budget & Client Approval Workflow */}
          <div className="lg:col-span-4 space-y-6">
            <BudgetPanel breakdown={budget} onSwapAlternative={() => {}} readOnly />

            <div className="p-5 rounded-xl bg-white border border-[#DED8CE] space-y-4">
              <div className="text-sm font-semibold text-[#1E1F1C]">
                Approval & Sign-Off Workflow
              </div>

              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add approval notes or requested material adjustments…"
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs resize-none focus:outline-none focus:border-[#4C6654]"
              />

              {error && (
                <div className="p-2 rounded-lg bg-[#FEF2F2] text-xs text-[#B91C1C]">{error}</div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAction('approved')}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142] disabled:opacity-60"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve Design
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAction('changes_requested')}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs font-semibold hover:bg-[#FEE2E2] disabled:opacity-60"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Request Changes
                </button>
              </div>

              {!isAuthenticated && (
                <p className="text-[11px] text-[#5B5A55]">
                  Sign in as Client or Designer to record formal approval sign-off.
                </p>
              )}

              {project.approvalHistory.length > 0 && (
                <div className="pt-3 border-t border-[#DED8CE] space-y-2.5">
                  <div className="text-xs font-semibold text-[#1E1F1C] flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#4C6654]" />
                    Review Log
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {project.approvalHistory.map((entry) => (
                      <div
                        key={entry.id}
                        className="p-2.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[#1E1F1C]">
                            {entry.authorName} ({entry.authorRole})
                          </span>
                          <span className="text-[#7C7A72] font-mono">
                            {new Date(entry.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-[#5B5A55]">{entry.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
