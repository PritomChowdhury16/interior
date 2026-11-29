# SPACE-GENIUS — Your Intelligent AI Interior Design Architect

SPACE-GENIUS is a full-stack AI-powered architectural interior planning platform combining structured Gemini spatial optimization, real-time Three.js 3D room editing, a synchronized 2D CAD floor plan, and transparent budget intelligence.

## Core Features

1. **Smart Space Optimizer (Signature Feature)**
   - Accepts room dimensions (`width`, `depth`, `height`), room type, design aesthetic, target budget, entry door wall, primary window wall, seating capacity, WFH requirements, and `95cm` accessible circulation constraints.
   - Generates a collision-free, explained furniture layout with architectural rationale, color palette, and recommended surface finishes via Gemini 4 Hydrogen structured JSON schemas (with a clearly labeled deterministic spatial solver fallback when `GEMINI_API_KEY` is unavailable).

2. **Interactive 3D & 2D Architectural Room Editor**
   - Real-time Three.js WebGL room visualization with procedural oak/walnut/travertine/microcement textures, `RoomEnvironment` IBL reflections, 3-point lighting moods (`Daylight`, `Golden Hour`, `Evening`), and composite multi-part procedural furniture models.
   - Floor-plane raycast dragging, rotation, coordinate nudging, material finish swapping, live AABB collision & door-swing clearance validation, Undo/Redo history (`Ctrl+Z` / `Ctrl+Y`), and synchronized 2D SVG CAD floor plan fallback.

3. **AI Design Agent with Confirmation Gate**
   - Interprets natural-language modification briefs, detects budget conflicts, suggests catalogue alternatives, and generates validated scene-editing actions requiring explicit designer confirmation before mutating the 3D room.

4. **Transparent Budget Intelligence**
   - Itemizes Furniture & Lighting, Flooring & Wall Plaster per $m^2$, and estimated White-Glove Delivery & Assembly with explicit assumptions and 1-click budget alternative swaps.

5. **SaaS Collaboration & Administration**
   - Account registration & login (`scrypt` password hashing + HMAC session tokens) plus 1-click Hackathon Judge Demo roles (`Designer`, `Client`, `Admin`).
   - Save & compare design revisions side-by-side.
   - Shareable Client Presentation URLs (`/?share=<token>`) with formal Approval / Request Revisions workflow.
   - Admin Product Catalogue CRUD & User Role Management.

## Technical Architecture

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Three.js (`OrbitControls`, `RoomEnvironment`, `ACESFilmicToneMapping`), Lucide icons.
- **Backend**: Express (`server.ts`) serving REST APIs (`/api/auth/*`, `/api/projects/*`, `/api/catalogue/*`, `/api/ai/*`, `/api/share/*`) and Vite middleware in development.
- **AI Layer**: Server-side `@google/genai` (`gemini-4-hydrogen`) with strict `Type` response schemas (`src/server/ai.ts`).
- **Persistence**: Atomic JSON file datastore (`data/space-genius-db.json`) seeded with realistic architectural demo projects and 21 furniture/material SKUs.

## Setup & Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (optional for live Gemini synthesis; deterministic demo mode activates automatically if omitted):
   ```bash
   cp .env.example .env
   # Set GEMINI_API_KEY="your-key"
   ```
3. Start development server on port 3000:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Verification & Testing

- Type-check: `npm run lint`
- Production bundle: `npm run build`
- Judge Demo Walkthrough:
  1. Explore the live 3D **Kensington Sunlit Living** preview directly on the landing page.
  2. Click **Launch Smart Optimizer Demo** to tune room constraints and generate an explained layout.
  3. Open **3D Studio** to drag furniture on the floor plane, switch to **2D Plan**, change flooring to **Honed Travertine**, consult the **AI Agent**, inspect **Budget Intelligence**, and compare **Option A vs Option B**.
  4. Switch to **Client View** or copy the shareable URL to test the client approval workflow, or sign in with the **Admin** demo button to manage SKUs and user roles.
