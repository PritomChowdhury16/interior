import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  addApprovalEntry,
  authenticateUser,
  createProject,
  deleteCatalogueItem,
  deleteProject,
  getProjectById,
  getProjectByShareToken,
  listCatalogue,
  listProjects,
  listUsers,
  registerUser,
  signAuthToken,
  updateProject,
  updateUserRole,
  upsertCatalogueItem,
  verifyAuthToken,
} from './src/server/store.ts';
import { runDesignAgent, runSmartSpaceOptimizer } from './src/server/ai.ts';
import type { ApprovalStatus, UserAccount, UserRole } from './src/types/design.ts';

interface AuthedRequest extends Request {
  user?: UserAccount;
}

function getOptionalUser(req: Request): UserAccount | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return verifyAuthToken(token);
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = getOptionalUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  req.user = user;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = getOptionalUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }
  req.user = user;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    const hasGeminiKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
        process.env.GEMINI_API_KEY.trim().length >= 10
    );
    res.json({ ok: true, aiConfigured: hasGeminiKey });
  });

  // Auth Routes
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = authenticateUser(email, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = signAuthToken(user);
    res.json({ user, token });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password } = req.body || {};
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      typeof email !== 'string' ||
      !email.includes('@') ||
      typeof password !== 'string' ||
      password.length < 6
    ) {
      return res.status(400).json({
        error: 'Provide a valid name, email address, and password (minimum 6 characters).',
      });
    }
    try {
      const user = registerUser(name, email, password);
      const token = signAuthToken(user);
      res.status(201).json({ user, token });
    } catch (err) {
      res.status(409).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getOptionalUser(req);
    if (!user) return res.status(401).json({ error: 'Not authenticated' });
    res.json({ user });
  });

  // Catalogue Routes
  app.get('/api/catalogue', (_req, res) => {
    res.json({ items: listCatalogue() });
  });

  app.post('/api/catalogue', requireAdmin, (req, res) => {
    const body = req.body || {};
    if (!body.name || !body.archetype || typeof body.priceUsd !== 'number') {
      return res.status(400).json({ error: 'Name, archetype, and numeric priceUsd are required.' });
    }
    const item = upsertCatalogueItem(body);
    res.status(201).json({ item });
  });

  app.put('/api/catalogue/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id);
    const body = req.body || {};
    const item = upsertCatalogueItem({ ...body, id });
    res.json({ item });
  });

  app.delete('/api/catalogue/:id', requireAdmin, (req, res) => {
    const deleted = deleteCatalogueItem(String(req.params.id));
    if (!deleted) return res.status(404).json({ error: 'Catalogue item not found.' });
    res.json({ deleted: true });
  });

  // Admin User Management Routes
  app.get('/api/users', requireAdmin, (_req, res) => {
    res.json({ users: listUsers() });
  });

  app.patch('/api/users/:id/role', requireAdmin, (req, res) => {
    const { role } = req.body || {};
    if (role !== 'designer' && role !== 'client' && role !== 'admin') {
      return res.status(400).json({ error: 'Invalid role.' });
    }
    const updated = updateUserRole(String(req.params.id), role as UserRole);
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: updated });
  });

  // Project Routes
  app.get('/api/projects', (_req, res) => {
    res.json({ projects: listProjects() });
  });

  app.get('/api/projects/:id', (req, res) => {
    const project = getProjectById(String(req.params.id));
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    res.json({ project });
  });

  app.get('/api/share/:token', (req, res) => {
    const project = getProjectByShareToken(String(req.params.token));
    if (!project) return res.status(404).json({ error: 'Shared design link not found.' });
    res.json({ project });
  });

  app.post('/api/projects', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body || {};
    if (!body.name || !body.dimensions || !body.roomType) {
      return res.status(400).json({ error: 'Project name, roomType, and dimensions are required.' });
    }
    const project = createProject({
      ...body,
      ownerId: req.user!.id,
      ownerName: req.user!.name,
      approvalStatus: body.approvalStatus || 'draft',
    });
    res.status(201).json({ project });
  });

  app.put('/api/projects/:id', requireAuth, (req, res) => {
    const updated = updateProject(String(req.params.id), req.body || {});
    if (!updated) return res.status(404).json({ error: 'Project not found.' });
    res.json({ project: updated });
  });

  app.delete('/api/projects/:id', requireAuth, (req, res) => {
    const deleted = deleteProject(String(req.params.id));
    if (!deleted) return res.status(404).json({ error: 'Project not found.' });
    res.json({ deleted: true });
  });

  app.post('/api/projects/:id/approval', requireAuth, (req: AuthedRequest, res) => {
    const { status, message } = req.body || {};
    const validStatuses: ApprovalStatus[] = ['draft', 'in_review', 'approved', 'changes_requested'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid approval status.' });
    }
    const updated = addApprovalEntry(
      String(req.params.id),
      status,
      req.user!.name,
      req.user!.role,
      typeof message === 'string' && message.trim() ? message.trim() : `Updated status to ${status}`
    );
    if (!updated) return res.status(404).json({ error: 'Project not found.' });
    res.json({ project: updated });
  });

  // AI Operations
  app.post('/api/ai/optimize-space', async (req, res) => {
    const { dimensions, roomType, stylePreference, budgetUsd, constraints } = req.body || {};
    if (!dimensions || !roomType || !stylePreference || typeof budgetUsd !== 'number') {
      return res.status(400).json({ error: 'Invalid room dimensions, type, style, or budget.' });
    }
    const result = await runSmartSpaceOptimizer({
      dimensions,
      roomType,
      stylePreference,
      budgetUsd,
      constraints: constraints || {
        doorWall: 'south',
        windowWall: 'west',
        seatingCapacity: 4,
        workFromHome: false,
        accessiblePaths: true,
      },
      catalogue: listCatalogue(),
    });
    res.json(result);
  });

  app.post('/api/ai/design-agent', async (req, res) => {
    const { instruction, project } = req.body || {};
    if (typeof instruction !== 'string' || !instruction.trim() || !project) {
      return res.status(400).json({ error: 'Instruction and active project context are required.' });
    }
    const result = await runDesignAgent({
      instruction: instruction.trim(),
      project,
      catalogue: listCatalogue(),
    });
    res.json(result);
  });

  // Frontend Hosting (Vite dev middleware or static dist)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`SPACE-GENIUS architectural studio listening on http://0.0.0.0:${port}`);
  });
}

startServer();
