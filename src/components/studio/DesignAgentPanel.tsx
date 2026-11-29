import { useState } from 'react';
import { AlertCircle, Check, Send, Sparkles, X } from 'lucide-react';
import { api } from '../../lib/api.ts';
import type {
  AgentProposalResponse,
  ColorSwatch,
  ProposedSceneAction,
  RoomProject,
} from '../../types/design.ts';

interface DesignAgentPanelProps {
  project: RoomProject;
  onApplyActions: (actions: ProposedSceneAction[], palette?: ColorSwatch[]) => void;
}

const QUICK_PROMPTS = [
  'Identify budget conflicts and propose cheaper alternatives',
  'Switch to warm evening lighting with travertine finishes',
  'Add an indoor olive plant and a compact work desk',
];

export function DesignAgentPanel({ project, onApplyActions }: DesignAgentPanelProps) {
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<AgentProposalResponse | null>(null);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);

  const runPrompt = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setAppliedNotice(null);
    try {
      const res = await api.designAgent({
        instruction: clean,
        project: {
          name: project.name,
          roomType: project.roomType,
          stylePreference: project.stylePreference,
          budgetUsd: project.budgetUsd,
          dimensions: project.dimensions,
          constraints: project.constraints,
          finishes: project.finishes,
          items: project.items,
        },
      });
      setProposal(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Design agent request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (!proposal) return;
    onApplyActions(proposal.proposedActions, proposal.colorPalette);
    setAppliedNotice(`Applied ${proposal.proposedActions.length} confirmed change(s) to 3D scene.`);
    setProposal(null);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white border border-[#DED8CE] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E1F1C]">
            <Sparkles className="w-3.5 h-3.5 text-[#4C6654]" />
            AI Design Agent
          </div>
          <span className="text-[11px] text-[#5B5A55]">Confirmation required</span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runPrompt(instruction);
          }}
          className="space-y-2.5"
        >
          <textarea
            rows={3}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Describe layout, lighting, material, or budget changes…"
            className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs text-[#1E1F1C] resize-none focus:outline-none focus:border-[#4C6654]"
          />
          <button
            type="submit"
            disabled={loading || !instruction.trim()}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142] disabled:opacity-50 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            {loading ? 'Analyzing Room & Budget…' : 'Request Design Proposal'}
          </button>
        </form>

        <div className="space-y-1.5 pt-1">
          <div className="text-[11px] text-[#7C7A72]">Suggested briefs:</div>
          <div className="flex flex-col gap-1.5">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                disabled={loading}
                onClick={() => {
                  setInstruction(qp);
                  runPrompt(qp);
                }}
                className="text-left px-2.5 py-1.5 rounded-lg border border-[#DED8CE] bg-[#F7F5F0] hover:bg-[#EAE5DC] text-[11px] text-[#1E1F1C] transition-colors"
              >
                {qp}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {appliedNotice && (
        <div className="p-3 rounded-xl bg-[#E7EFEA] border border-[#4C6654]/30 text-xs text-[#3B6E4C] font-medium">
          {appliedNotice}
        </div>
      )}

      {proposal && (
        <div className="p-4 rounded-xl bg-white border border-[#DED8CE] space-y-3">
          {proposal.warning && (
            <div className="p-2.5 rounded-lg bg-[#FEF9C3]/60 border border-[#EAB308]/40 text-[11px] text-[#854D0E] flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{proposal.warning}</span>
            </div>
          )}

          <div className="text-xs text-[#1E1F1C] leading-relaxed">{proposal.reply}</div>

          {proposal.budgetAlerts.length > 0 && (
            <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] space-y-1 text-[11px] text-[#B91C1C]">
              <div className="font-semibold">Budget Conflict Analysis</div>
              {proposal.budgetAlerts.map((alert, idx) => (
                <div key={idx}>{alert}</div>
              ))}
            </div>
          )}

          {proposal.colorPalette && proposal.colorPalette.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#5B5A55]">Recommended Palette</div>
              <div className="grid grid-cols-4 gap-2">
                {proposal.colorPalette.slice(0, 4).map((sw) => (
                  <div key={sw.name} className="space-y-1">
                    <div
                      className="h-7 rounded border border-[#DED8CE]"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <div className="text-[10px] text-[#1E1F1C] truncate">{sw.name}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {proposal.proposedActions.length > 0 && (
            <div className="space-y-2 pt-1 border-t border-[#DED8CE]">
              <div className="text-[11px] font-semibold text-[#1E1F1C]">
                Proposed 3D Scene Modifications ({proposal.proposedActions.length})
              </div>
              <ul className="space-y-1.5 text-xs text-[#5B5A55]">
                {proposal.proposedActions.map((act, idx) => (
                  <li
                    key={idx}
                    className="p-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-[#1E1F1C]"
                  >
                    {act.summary}
                  </li>
                ))}
              </ul>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142]"
                >
                  <Check className="w-3.5 h-3.5" />
                  Apply Confirmed Changes
                </button>
                <button
                  type="button"
                  onClick={() => setProposal(null)}
                  className="inline-flex items-center justify-center p-2 rounded-lg border border-[#DED8CE] bg-white text-[#5B5A55] hover:bg-[#EAE5DC]"
                  title="Dismiss proposal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
