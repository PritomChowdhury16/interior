import { useEffect, useState } from 'react';
import { LogOut, User } from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './lib/api.ts';
import type {
  ApprovalStatus,
  CatalogueItem,
  OptimizerResponse,
  RoomConstraints,
  RoomDimensions,
  RoomProject,
  RoomType,
  StylePreference,
  UserAccount,
} from './types/design.ts';
import { AdminView } from './components/AdminView.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { ClientPresentationView } from './components/ClientPresentationView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { NewProjectModal } from './components/NewProjectModal.tsx';
import { DesignerWorkspace } from './components/studio/DesignerWorkspace.tsx';
import { OptimizerPanel } from './components/studio/OptimizerPanel.tsx';

type AppView = 'landing' | 'dashboard' | 'studio' | 'optimizer' | 'presentation' | 'admin';

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [user, setUser] = useState<UserAccount | null>(null);
  const [projects, setProjects] = useState<RoomProject[]>([]);
  const [catalogue, setCatalogue] = useState<CatalogueItem[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [sharedProject, setSharedProject] = useState<RoomProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);

  const loadWorkspaceData = async () => {
    try {
      const [projRes, catRes] = await Promise.all([api.listProjects(), api.listCatalogue()]);
      setProjects(projRes.projects);
      setCatalogue(catRes.items);
      setActiveProjectId((prev) => prev || projRes.projects[0]?.id || null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load workspace data.');
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams(window.location.search);
        const shareToken = params.get('share');
        if (shareToken) {
          const [shareRes, catRes] = await Promise.all([
            api.getSharedProject(shareToken),
            api.listCatalogue(),
          ]);
          setSharedProject(shareRes.project);
          setCatalogue(catRes.items);
          setView('presentation');
          setLoading(false);
          return;
        }

        if (getStoredToken()) {
          try {
            const me = await api.me();
            setUser(me.user);
          } catch {
            setStoredToken(null);
          }
        }
        await loadWorkspaceData();
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Initialization failed.');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const activeProject =
    projects.find((p) => p.id === activeProjectId) || projects[0] || null;

  const ensureAuthenticatedOrDemo = async (): Promise<UserAccount | null> => {
    if (user) return user;
    setAuthModalOpen(true);
    return null;
  };

  const handleSaveProject = async (updated: RoomProject) => {
    const res = await api.updateProject(updated.id, updated);
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? res.project : p)));
  };

  const handleCreateProject = async (payload: {
    name: string;
    roomType: RoomType;
    stylePreference: StylePreference;
    budgetUsd: number;
    dimensions: RoomDimensions;
    constraints: RoomConstraints;
    runOptimizer: boolean;
  }) => {
    if (!user) {
      setAuthModalOpen(true);
      throw new Error('Please sign in first to save a new room project.');
    }
    let items: RoomProject['items'] = [];
    let finishes: RoomProject['finishes'] = {
      wallColor: '#F3EFE6',
      floorMaterial: 'white_oak',
      lightingPreset: 'daylight',
      lampIntensity: 1.1,
    };
    let palette: RoomProject['palette'] = [
      { name: 'Limewash Ivory', hex: '#F3EFE6', role: 'Primary Wall' },
      { name: 'Muted Sage', hex: '#4C6654', role: 'Accent' },
      { name: 'Honed Travertine', hex: '#DDD4C4', role: 'Stone' },
      { name: 'European Oak', hex: '#C8AC85', role: 'Flooring' },
    ];
    let optimizerRationale = 'Custom blank room ready for furniture placement.';

    if (payload.runOptimizer) {
      const opt = await api.optimizeSpace({
        dimensions: payload.dimensions,
        roomType: payload.roomType,
        stylePreference: payload.stylePreference,
        budgetUsd: payload.budgetUsd,
        constraints: payload.constraints,
      });
      items = opt.items;
      finishes = opt.recommendedFinishes;
      palette = opt.colorPalette;
      optimizerRationale = opt.layoutRationale;
    }

    const res = await api.createProject({
      name: payload.name,
      roomType: payload.roomType,
      stylePreference: payload.stylePreference,
      budgetUsd: payload.budgetUsd,
      dimensions: payload.dimensions,
      constraints: payload.constraints,
      finishes,
      items,
      palette,
      optimizerRationale,
    });

    setProjects((prev) => [res.project, ...prev]);
    setActiveProjectId(res.project.id);
    setView('studio');
  };

  const handleDeleteProject = async (id: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    await api.deleteProject(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const handleApplyOptimizedLayout = async (
    result: OptimizerResponse,
    updatedParams: {
      dimensions: RoomDimensions;
      roomType: RoomType;
      stylePreference: StylePreference;
      budgetUsd: number;
      constraints: RoomConstraints;
    }
  ) => {
    if (!activeProject) return;
    const merged: RoomProject = {
      ...activeProject,
      ...updatedParams,
      items: result.items,
      finishes: result.recommendedFinishes,
      palette: result.colorPalette,
      optimizerRationale: result.layoutRationale,
    };
    setProjects((prev) => prev.map((p) => (p.id === merged.id ? merged : p)));
    if (user) {
      await handleSaveProject(merged);
    }
    setView('studio');
  };

  const handleSubmitApproval = async (status: ApprovalStatus, message: string) => {
    const target = sharedProject || activeProject;
    if (!target) return;
    const res = await api.submitApproval(target.id, status, message);
    if (sharedProject) {
      setSharedProject(res.project);
    }
    setProjects((prev) => prev.map((p) => (p.id === res.project.id ? res.project : p)));
  };

  const handleSignOut = () => {
    setStoredToken(null);
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center text-sm text-[#5B5A55]">
        Initializing SPACE-GENIUS Architectural Studio…
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-6">
        <div className="max-w-md p-6 rounded-xl bg-white border border-[#DED8CE] space-y-3 text-center">
          <h1 className="font-editorial text-2xl font-semibold text-[#1E1F1C]">
            Studio Unavailable
          </h1>
          <p className="text-xs text-[#B91C1C]">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-[#4C6654] text-white text-xs font-semibold"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (sharedProject && view === 'presentation') {
    return (
      <>
        <ClientPresentationView
          project={sharedProject}
          catalogue={catalogue}
          isAuthenticated={Boolean(user)}
          isPublicShare
          onRequireAuth={() => setAuthModalOpen(true)}
          onSubmitApproval={handleSubmitApproval}
        />
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={(u) => setUser(u)}
        />
      </>
    );
  }

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          demoProject={projects[0] || null}
          onEnterStudio={() => setView('dashboard')}
          onLaunchOptimizerDemo={() => {
            if (projects[0]) setActiveProjectId(projects[0].id);
            setView('optimizer');
          }}
        />
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={(u) => setUser(u)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1E1F1C]">
      {/* Studio Workspace Top Bar (3-Zone Contract) */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#DED8CE]">
        <div className="max-w-[1600px] mx-auto px-5 py-3 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setView('landing')}
            className="font-editorial text-2xl font-semibold tracking-tight text-[#1E1F1C] whitespace-nowrap shrink-0"
          >
            SPACE-GENIUS
          </button>

          <nav className="flex items-center gap-6 text-xs font-medium text-[#5B5A55] overflow-x-auto">
            <button
              type="button"
              onClick={() => setView('dashboard')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                view === 'dashboard' ? 'text-[#1E1F1C] font-semibold underline underline-offset-8 decoration-[#4C6654] decoration-2' : 'hover:text-[#1E1F1C]'
              }`}
            >
              Projects
            </button>
            <button
              type="button"
              onClick={() => setView('studio')}
              disabled={!activeProject}
              className={`whitespace-nowrap shrink-0 transition-colors disabled:opacity-40 ${
                view === 'studio' ? 'text-[#1E1F1C] font-semibold underline underline-offset-8 decoration-[#4C6654] decoration-2' : 'hover:text-[#1E1F1C]'
              }`}
            >
              3D Studio
            </button>
            <button
              type="button"
              onClick={() => setView('optimizer')}
              disabled={!activeProject}
              className={`whitespace-nowrap shrink-0 transition-colors disabled:opacity-40 ${
                view === 'optimizer' ? 'text-[#1E1F1C] font-semibold underline underline-offset-8 decoration-[#4C6654] decoration-2' : 'hover:text-[#1E1F1C]'
              }`}
            >
              Smart Optimizer
            </button>
            <button
              type="button"
              onClick={() => setView('admin')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                view === 'admin' ? 'text-[#1E1F1C] font-semibold underline underline-offset-8 decoration-[#4C6654] decoration-2' : 'hover:text-[#1E1F1C]'
              }`}
            >
              Admin
            </button>
          </nav>

          <div className="shrink-0">
            {user ? (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#5B5A55] whitespace-nowrap">
                  <User className="w-3.5 h-3.5 text-[#4C6654]" />
                  {user.name} · {user.role}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DED8CE] bg-[#F7F5F0] text-xs font-medium text-[#1E1F1C] hover:bg-[#EAE5DC] whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-1.5 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142] whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {view === 'dashboard' && (
        <DashboardView
          projects={projects}
          catalogue={catalogue}
          onOpenStudio={(proj) => {
            setActiveProjectId(proj.id);
            setView('studio');
          }}
          onOpenOptimizer={(proj) => {
            setActiveProjectId(proj.id);
            setView('optimizer');
          }}
          onOpenPresentation={(proj) => {
            setActiveProjectId(proj.id);
            setView('presentation');
          }}
          onDeleteProject={handleDeleteProject}
          onNewProject={async () => {
            if (!user) {
              await ensureAuthenticatedOrDemo();
              return;
            }
            setNewProjectOpen(true);
          }}
        />
      )}

      {view === 'studio' && activeProject && (
        <DesignerWorkspace
          project={activeProject}
          catalogue={catalogue}
          onSaveProject={handleSaveProject}
          onOpenPresentation={() => setView('presentation')}
          onRequireAuth={() => setAuthModalOpen(true)}
          isAuthenticated={Boolean(user)}
        />
      )}

      {view === 'optimizer' && activeProject && (
        <OptimizerPanel
          project={activeProject}
          onApplyOptimizedLayout={handleApplyOptimizedLayout}
        />
      )}

      {view === 'presentation' && activeProject && (
        <ClientPresentationView
          project={activeProject}
          catalogue={catalogue}
          isAuthenticated={Boolean(user)}
          onBack={() => setView('studio')}
          onRequireAuth={() => setAuthModalOpen(true)}
          onSubmitApproval={handleSubmitApproval}
        />
      )}

      {view === 'admin' && (
        <AdminView
          currentUser={user}
          catalogue={catalogue}
          onRefreshCatalogue={loadWorkspaceData}
          onRequireAdminLogin={() => setAuthModalOpen(true)}
        />
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(u) => setUser(u)}
      />

      <NewProjectModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        onCreate={handleCreateProject}
      />
    </div>
  );
}
