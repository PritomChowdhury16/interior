import { ArrowRight, CheckCircle2, Compass, Layers, ShieldCheck, Sliders } from 'lucide-react';
import type { RoomProject } from '../types/design.ts';
import { RoomViewport3D } from './editor/RoomViewport3D.tsx';

interface LandingPageProps {
  demoProject: RoomProject | null;
  onEnterStudio: () => void;
  onLaunchOptimizerDemo: () => void;
}

export function LandingPage({
  demoProject,
  onEnterStudio,
  onLaunchOptimizerDemo,
}: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1E1F1C]">
      {/* Top Bar Contract: [Brand title, one line] — [4 nav links] — [1 primary action] */}
      <header className="sticky top-0 z-30 bg-[#F7F5F0]/95 border-b border-[#DED8CE]">
        <div className="max-w-[1360px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-editorial text-2xl font-semibold tracking-tight text-[#1E1F1C] whitespace-nowrap shrink-0"
          >
            SPACE-GENIUS
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5B5A55]">
            <a href="#problem-solution" className="hover:text-[#1E1F1C] transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#smart-optimizer" className="hover:text-[#1E1F1C] transition-colors whitespace-nowrap shrink-0">
              Optimizer
            </a>
            <a href="#workflow" className="hover:text-[#1E1F1C] transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#architecture" className="hover:text-[#1E1F1C] transition-colors whitespace-nowrap shrink-0">
              Architecture
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onEnterStudio}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#4C6654] rounded-lg hover:bg-[#3B5142] transition-colors whitespace-nowrap shrink-0"
            >
              Open Studio
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-[1360px] mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between py-2">
              <div className="space-y-6">
                <p className="text-xs font-medium tracking-wide text-[#5B5A55]">
                  Architectural Space Planning · Real-Time 3D · Budget Intelligence
                </p>

                <h1
                  className="font-editorial font-semibold text-[#1E1F1C] leading-[1.04] tracking-tight"
                  style={{ fontSize: 'clamp(2.4rem, 4.1vw, 3.85rem)', textWrap: 'balance' }}
                >
                  Design every room to the millimeter before you spend a dollar.
                </h1>

                <p className="text-base text-[#5B5A55] leading-relaxed max-w-xl">
                  SPACE-GENIUS pairs Gemini spatial reasoning with an interactive 3D architectural
                  viewport and live cost engine. Enter room measurements, define your budget, and
                  refine collision-free layouts with client-ready transparency.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={onLaunchOptimizerDemo}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4C6654] text-white text-sm font-semibold hover:bg-[#3B5142] transition-colors whitespace-nowrap"
                  >
                    Launch Smart Optimizer Demo
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onEnterStudio}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#DED8CE] bg-white text-sm font-medium text-[#1E1F1C] hover:bg-[#EAE5DC] transition-colors whitespace-nowrap"
                  >
                    Open Project Workspace
                  </button>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#DED8CE] grid grid-cols-3 gap-4">
                <div>
                  <div className="font-mono tabular-nums text-xl font-medium text-[#1E1F1C]">100%</div>
                  <div className="text-xs text-[#5B5A55] mt-0.5">Bounds & door-swing validated</div>
                </div>
                <div>
                  <div className="font-mono tabular-nums text-xl font-medium text-[#1E1F1C]">3D + 2D</div>
                  <div className="text-xs text-[#5B5A55] mt-0.5">Synced CAD & WebGL editor</div>
                </div>
                <div>
                  <div className="font-mono tabular-nums text-xl font-medium text-[#1E1F1C]">Itemized</div>
                  <div className="text-xs text-[#5B5A55] mt-0.5">Furniture, finishes & labor</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="h-[440px] lg:h-full min-h-[460px] rounded-xl overflow-hidden border border-[#DED8CE] bg-[#EAE5DC] relative">
                {demoProject ? (
                  <RoomViewport3D
                    dimensions={demoProject.dimensions}
                    constraints={demoProject.constraints}
                    finishes={demoProject.finishes}
                    items={demoProject.items}
                    selectedItemId={null}
                    collidingItemIds={new Set()}
                    readOnly
                    compactHero
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm text-[#5B5A55]">
                    Preparing interactive 3D architectural model…
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Problem -> Solution & Material Craft */}
        <section id="problem-solution" className="border-t border-[#DED8CE] bg-white">
          <div className="max-w-[1360px] mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-medium text-[#4C6654]">The Spatial & Financial Gap</p>
              <h2 className="font-editorial text-3xl lg:text-4xl font-semibold leading-tight text-[#1E1F1C]">
                Why homeowners and studios misjudge scale and cost.
              </h2>
              <p className="text-sm text-[#5B5A55] leading-relaxed">
                Flat moodboards hide clearance conflicts, door-swing obstructions, and hidden
                installation fees. SPACE-GENIUS unifies parametric floor geometry, real catalogue
                dimensions, and transparent cost modeling inside one collaborative canvas.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="p-6 rounded-xl border border-[#DED8CE] bg-[#F7F5F0] space-y-2.5">
                <Compass className="w-5 h-5 text-[#4C6654]" />
                <h3 className="text-base font-semibold text-[#1E1F1C]">01. Dimensional Certainty</h3>
                <p className="text-sm text-[#5B5A55] leading-relaxed">
                  Every sofa, table, and credenza renders at true-to-meter architectural proportions
                  with live AABB footprint collision and 1.0m door-swing validation.
                </p>
              </div>
              <div className="p-6 rounded-xl border border-[#DED8CE] bg-[#F7F5F0] space-y-2.5">
                <Sliders className="w-5 h-5 text-[#4C6654]" />
                <h3 className="text-base font-semibold text-[#1E1F1C]">02. Budget Intelligence</h3>
                <p className="text-sm text-[#5B5A55] leading-relaxed">
                  Real-time expenditure tracking separates furniture, surface finishes per square
                  meter, and installation fees—flagging overruns with 1-click catalogue swaps.
                </p>
              </div>
              <div className="p-6 rounded-xl border border-[#DED8CE] bg-[#F7F5F0] space-y-2.5">
                <Layers className="w-5 h-5 text-[#4C6654]" />
                <h3 className="text-base font-semibold text-[#1E1F1C]">03. Revision Comparison</h3>
                <p className="text-sm text-[#5B5A55] leading-relaxed">
                  Save architectural variants side-by-side—comparing Option A Travertine Luxury
                  against Option B Oak Value before submitting for client sign-off.
                </p>
              </div>
              <div className="p-6 rounded-xl border border-[#DED8CE] bg-[#F7F5F0] space-y-2.5">
                <ShieldCheck className="w-5 h-5 text-[#4C6654]" />
                <h3 className="text-base font-semibold text-[#1E1F1C]">04. Confirmed AI Actions</h3>
                <p className="text-sm text-[#5B5A55] leading-relaxed">
                  The AI Design Agent proposes validated JSON scene diffs with rationale and cost
                  impact, always waiting for designer confirmation before mutating the room.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Hackathon Signature Feature: Smart Space Optimizer */}
        <section id="smart-optimizer" className="border-t border-[#DED8CE] bg-[#F7F5F0]">
          <div className="max-w-[1360px] mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-medium text-[#4C6654]">Signature Innovation</p>
              <h2 className="font-editorial text-3xl lg:text-4xl font-semibold text-[#1E1F1C] leading-tight">
                Smart Space Optimizer
              </h2>
              <p className="text-sm text-[#5B5A55] leading-relaxed">
                Input exact room width, depth, ceiling height, entry door wall, window aperture,
                and circulation requirements. Our hybrid Gemini + deterministic geometry engine
                synthesizes an editable 3D arrangement and documents why each piece belongs there.
              </p>

              <ul className="space-y-3 pt-2 text-sm text-[#1E1F1C]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4C6654] mt-0.5 shrink-0" />
                  <span>Respects 75cm standard or 95cm accessible primary circulation corridors.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4C6654] mt-0.5 shrink-0" />
                  <span>Orients focal seating toward natural glazing while protecting door swing arcs.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4C6654] mt-0.5 shrink-0" />
                  <span>Allocates furniture vs. surface finishes cleanly inside your target budget.</span>
                </li>
              </ul>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onLaunchOptimizerDemo}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E1F1C] text-[#F7F5F0] text-sm font-medium hover:bg-[#343631] transition-colors"
                >
                  Run Optimizer on Kensington Loft
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Architectural Material & Spec Specimen Card */}
            <div className="lg:col-span-6 rounded-xl border border-[#DED8CE] bg-white p-7 space-y-6">
              <div className="flex items-center justify-between border-b border-[#DED8CE] pb-4">
                <div>
                  <div className="text-xs text-[#5B5A55]">Sample Specification Sheet</div>
                  <div className="font-editorial text-2xl font-semibold text-[#1E1F1C]">
                    Kensington Sunlit Living
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums text-xs text-[#5B5A55]">
                  <div>5.80m × 4.40m × 3.00m</div>
                  <div>25.52 m² · Budget $7,800</div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                {[
                  { name: 'Limewash Ivory', hex: '#F3EFE6', role: 'Walls' },
                  { name: 'Muted Sage', hex: '#4C6654', role: 'Accent' },
                  { name: 'Honed Travertine', hex: '#DDD4C4', role: 'Table' },
                  { name: 'European Oak', hex: '#C8AC85', role: 'Flooring' },
                ].map((sw) => (
                  <div key={sw.name} className="space-y-1.5">
                    <div
                      className="h-14 rounded-lg border border-[#DED8CE]"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <div className="text-xs font-medium text-[#1E1F1C] truncate">{sw.name}</div>
                    <div className="text-[11px] text-[#7C7A72]">{sw.role}</div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs text-[#5B5A55] leading-relaxed">
                <strong className="text-[#1E1F1C]">Spatial Rationale:</strong> Primary seating
                anchored along north structural wall with 1.05m unobstructed path from south entry
                door toward west glazing. Honed travertine coffee table maintains 45cm reach clearance.
              </div>
            </div>
          </div>
        </section>

        {/* Workflow & Architecture */}
        <section id="workflow" className="border-t border-[#DED8CE] bg-white">
          <div className="max-w-[1360px] mx-auto px-6 py-16 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-medium text-[#4C6654]">End-to-End Studio Journey</p>
              <h2 className="font-editorial text-3xl lg:text-4xl font-semibold text-[#1E1F1C]">
                From room measurements to approved client specification.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[
                {
                  step: '01. Measure & Constrain',
                  desc: 'Enter exact room width, depth, height, door/window walls, and total budget.',
                },
                {
                  step: '02. AI Space Optimization',
                  desc: 'Generate a collision-free 3D layout with palette, finishes, and circulation rationale.',
                },
                {
                  step: '03. 3D & 2D Refinement',
                  desc: 'Drag furniture directly on the floor plane, swap materials, undo/redo, and save variants.',
                },
                {
                  step: '04. Share & Client Sign-Off',
                  desc: 'Publish a presentation link with transparent cost assumptions for formal client approval.',
                },
              ].map((item) => (
                <div key={item.step} className="p-5 rounded-xl border border-[#DED8CE] bg-[#F7F5F0] space-y-2">
                  <div className="text-sm font-semibold text-[#1E1F1C]">{item.step}</div>
                  <p className="text-xs text-[#5B5A55] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>

            <div
              id="architecture"
              className="pt-8 border-t border-[#DED8CE] grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs text-[#5B5A55]"
            >
              <div>
                <div className="text-sm font-semibold text-[#1E1F1C] mb-1">3D Spatial Engine</div>
                <p className="leading-relaxed">
                  Three.js WebGL renderer with ACES Filmic tone mapping, procedural RoomEnvironment
                  IBL, composite multi-part furniture groups, raycast floor dragging, and synced 2D SVG CAD plan.
                </p>
              </div>
              <div>
                <div className="text-sm font-semibold text-[#1E1F1C] mb-1">Structured AI Pipeline</div>
                <p className="leading-relaxed">
                  Server-side Gemini 4 Hydrogen structured JSON schemas paired with deterministic
                  AABB wall-clamp and door-clearance geometry validation.
                </p>
              </div>
              <div>
                <div className="text-sm font-semibold text-[#1E1F1C] mb-1">Full-Stack Persistence</div>
                <p className="leading-relaxed">
                  Express REST API with scrypt authentication, role-based access control (Designer,
                  Client, Admin), persistent project revisions, shared presentation URLs, and catalogue CRUD.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DED8CE] bg-[#F7F5F0]">
        <div className="max-w-[1360px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5B5A55]">
          <span className="font-editorial text-lg font-semibold text-[#1E1F1C]">SPACE-GENIUS</span>
          <span>Intelligent AI Interior Design Architect · Warm Ivory Architectural Studio</span>
          <button
            type="button"
            onClick={onEnterStudio}
            className="text-[#4C6654] font-semibold hover:underline"
          >
            Enter Workspace
          </button>
        </div>
      </footer>
    </div>
  );
}
