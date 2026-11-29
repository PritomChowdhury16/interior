import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ApprovalStatus,
  CatalogueItem,
  RoomProject,
  UserAccount,
  UserRole,
} from '../types/design.ts';
import { buildPlacedItem } from '../lib/spatial.ts';

interface StoredUser extends UserAccount {
  passwordHash: string;
}

interface DatabaseSchema {
  secret: string;
  users: StoredUser[];
  catalogue: CatalogueItem[];
  projects: RoomProject[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'space-genius-db.json');

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createInitialCatalogue(): CatalogueItem[] {
  return [
    {
      id: 'cat_sofa_atelier',
      sku: 'SG-SOF-01',
      name: 'Atelier Low-Profile Bouclé Sofa',
      brand: 'Nordic Form',
      category: 'Seating',
      archetype: 'sofa',
      width: 2.25,
      depth: 0.96,
      height: 0.76,
      priceUsd: 2150,
      defaultFinish: 'Ivory Boucle',
      materialOptions: ['Ivory Boucle', 'Muted Sage', 'Charcoal Wool', 'Stone Linen'],
      styleTags: ['Warm Minimalist', 'Quiet Luxury'],
      description: 'Deep-seated architectural three-seater with recessed solid oak plinth.',
      altProductId: 'cat_sofa_linnea',
    },
    {
      id: 'cat_sofa_linnea',
      sku: 'SG-SOF-02',
      name: 'Linnea Tailored Linen Sofa',
      brand: 'Studio Kanso',
      category: 'Seating',
      archetype: 'sofa',
      width: 2.05,
      depth: 0.90,
      height: 0.78,
      priceUsd: 1290,
      defaultFinish: 'Stone Linen',
      materialOptions: ['Stone Linen', 'Muted Sage', 'Charcoal Wool', 'Ivory Boucle'],
      styleTags: ['Japandi', 'Warm Minimalist'],
      description: 'Compact tailored frame in breathable Belgian linen with tapered legs.',
    },
    {
      id: 'cat_chair_lounge',
      sku: 'SG-CHR-01',
      name: 'Sora Sculpted Oak Lounge Chair',
      brand: 'Studio Kanso',
      category: 'Seating',
      archetype: 'lounge_chair',
      width: 0.78,
      depth: 0.80,
      height: 0.75,
      priceUsd: 780,
      defaultFinish: 'Muted Sage',
      materialOptions: ['Muted Sage', 'Ivory Boucle', 'Charcoal Wool', 'White Oak'],
      styleTags: ['Japandi', 'Mid-Century Architectural', 'Warm Minimalist'],
      description: 'Steam-bent oak arm frame paired with wool-bouclé cushions.',
      altProductId: 'cat_chair_oslo',
    },
    {
      id: 'cat_chair_oslo',
      sku: 'SG-CHR-02',
      name: 'Oslo Compact Accent Chair',
      brand: 'Atelier North',
      category: 'Seating',
      archetype: 'lounge_chair',
      width: 0.72,
      depth: 0.74,
      height: 0.74,
      priceUsd: 440,
      defaultFinish: 'Stone Linen',
      materialOptions: ['Stone Linen', 'Muted Sage', 'Charcoal Wool'],
      styleTags: ['Warm Minimalist', 'Japandi'],
      description: 'Lightweight corner reading chair engineered for compact footprints.',
    },
    {
      id: 'cat_coffee_travertine',
      sku: 'SG-TBL-01',
      name: 'Monolith Honed Travertine Coffee Table',
      brand: 'Pietra Studio',
      category: 'Tables',
      archetype: 'coffee_table',
      width: 1.25,
      depth: 0.72,
      height: 0.36,
      priceUsd: 980,
      defaultFinish: 'Honed Travertine',
      materialOptions: ['Honed Travertine', 'White Oak', 'Smoked Walnut'],
      styleTags: ['Quiet Luxury', 'Warm Minimalist'],
      description: 'Architectural bullnose travertine slab resting on twin plinth columns.',
      altProductId: 'cat_coffee_oak',
    },
    {
      id: 'cat_coffee_oak',
      sku: 'SG-TBL-02',
      name: 'Kanso Slatted Oak Coffee Table',
      brand: 'Studio Kanso',
      category: 'Tables',
      archetype: 'coffee_table',
      width: 1.15,
      depth: 0.65,
      height: 0.38,
      priceUsd: 460,
      defaultFinish: 'White Oak',
      materialOptions: ['White Oak', 'Smoked Walnut'],
      styleTags: ['Japandi', 'Warm Minimalist', 'Mid-Century Architectural'],
      description: 'Solid white oak table with lower architectural magazine shelf.',
    },
    {
      id: 'cat_dining_table',
      sku: 'SG-DIN-01',
      name: 'Kyoto Trestle Solid Oak Dining Table',
      brand: 'Studio Kanso',
      category: 'Tables',
      archetype: 'dining_table',
      width: 2.00,
      depth: 0.96,
      height: 0.75,
      priceUsd: 1680,
      defaultFinish: 'White Oak',
      materialOptions: ['White Oak', 'Smoked Walnut', 'Honed Travertine'],
      styleTags: ['Japandi', 'Warm Minimalist', 'Quiet Luxury'],
      description: 'Six-seat architectural dining table with chamfered underside profile.',
      altProductId: 'cat_dining_compact',
    },
    {
      id: 'cat_dining_compact',
      sku: 'SG-DIN-02',
      name: 'Vance 4-Seat Ash Dining Table',
      brand: 'Atelier North',
      category: 'Tables',
      archetype: 'dining_table',
      width: 1.55,
      depth: 0.88,
      height: 0.75,
      priceUsd: 890,
      defaultFinish: 'White Oak',
      materialOptions: ['White Oak', 'Smoked Walnut'],
      styleTags: ['Warm Minimalist', 'Mid-Century Architectural'],
      description: 'Clean-lined dining table proportioned for urban apartments.',
    },
    {
      id: 'cat_dining_chair',
      sku: 'SG-DCH-01',
      name: 'Mila Curved Timber Dining Chair',
      brand: 'Nordic Form',
      category: 'Seating',
      archetype: 'dining_chair',
      width: 0.52,
      depth: 0.54,
      height: 0.79,
      priceUsd: 260,
      defaultFinish: 'Muted Sage',
      materialOptions: ['Muted Sage', 'Stone Linen', 'Charcoal Wool', 'White Oak'],
      styleTags: ['Japandi', 'Warm Minimalist', 'Mid-Century Architectural'],
      description: 'Ergonomic wraparound backrest with upholstered seat cushion.',
    },
    {
      id: 'cat_credenza_walnut',
      sku: 'SG-STO-01',
      name: 'Fluted Timber Architectural Credenza',
      brand: 'Atelier North',
      category: 'Storage',
      archetype: 'credenza',
      width: 1.80,
      depth: 0.46,
      height: 0.72,
      priceUsd: 1340,
      defaultFinish: 'Smoked Walnut',
      materialOptions: ['Smoked Walnut', 'White Oak', 'Charcoal Wool'],
      styleTags: ['Mid-Century Architectural', 'Quiet Luxury', 'Warm Minimalist'],
      description: 'Low-slung media and storage sideboard with recessed brass pulls.',
      altProductId: 'cat_credenza_oak',
    },
    {
      id: 'cat_credenza_oak',
      sku: 'SG-STO-02',
      name: 'Alba Minimalist Oak Console',
      brand: 'Studio Kanso',
      category: 'Storage',
      archetype: 'credenza',
      width: 1.55,
      depth: 0.42,
      height: 0.68,
      priceUsd: 790,
      defaultFinish: 'White Oak',
      materialOptions: ['White Oak', 'Stone Linen'],
      styleTags: ['Japandi', 'Warm Minimalist'],
      description: 'Streamlined two-door cabinet with open center acoustic bay.',
    },
    {
      id: 'cat_bookshelf',
      sku: 'SG-STO-03',
      name: 'Gridline Architectural Shelving Unit',
      brand: 'Atelier North',
      category: 'Storage',
      archetype: 'bookshelf',
      width: 1.10,
      depth: 0.36,
      height: 1.85,
      priceUsd: 690,
      defaultFinish: 'White Oak',
      materialOptions: ['White Oak', 'Smoked Walnut', 'Charcoal Wool'],
      styleTags: ['Mid-Century Architectural', 'Warm Minimalist', 'Japandi'],
      description: 'Open vertical bookcase with slim steel uprights and timber shelves.',
    },
    {
      id: 'cat_floor_lamp',
      sku: 'SG-LGT-01',
      name: 'Arc Brushed Brass & Linen Floor Lamp',
      brand: 'Lumiere Studio',
      category: 'Lighting',
      archetype: 'floor_lamp',
      width: 0.42,
      depth: 0.42,
      height: 1.72,
      priceUsd: 380,
      defaultFinish: 'Brushed Brass',
      materialOptions: ['Brushed Brass', 'Charcoal Wool', 'Stone Linen'],
      styleTags: ['Quiet Luxury', 'Warm Minimalist', 'Mid-Century Architectural'],
      description: 'Weighted travertine plinth base with diffused Belgian linen shade.',
    },
    {
      id: 'cat_pendant_light',
      sku: 'SG-LGT-02',
      name: 'Horizon Linear Architectural Pendant',
      brand: 'Lumiere Studio',
      category: 'Lighting',
      archetype: 'pendant_light',
      width: 1.30,
      depth: 0.22,
      height: 0.35,
      priceUsd: 540,
      defaultFinish: 'Brushed Brass',
      materialOptions: ['Brushed Brass', 'Charcoal Wool'],
      styleTags: ['Warm Minimalist', 'Quiet Luxury', 'Japandi'],
      description: 'Suspended warm-dimming architectural light bar for dining planes.',
    },
    {
      id: 'cat_bed_platform',
      sku: 'SG-BED-01',
      name: 'Solstice Upholstered Oak Platform Bed',
      brand: 'Nordic Form',
      category: 'Bedroom',
      archetype: 'bed',
      width: 1.78,
      depth: 2.15,
      height: 0.98,
      priceUsd: 1850,
      defaultFinish: 'Stone Linen',
      materialOptions: ['Stone Linen', 'Ivory Boucle', 'Muted Sage', 'White Oak'],
      styleTags: ['Warm Minimalist', 'Japandi', 'Quiet Luxury'],
      description: 'Queen architectural timber platform with cushioned linen headboard.',
      altProductId: 'cat_bed_compact',
    },
    {
      id: 'cat_bed_compact',
      sku: 'SG-BED-02',
      name: 'Kanso Low Joinery Timber Bed',
      brand: 'Studio Kanso',
      category: 'Bedroom',
      archetype: 'bed',
      width: 1.68,
      depth: 2.08,
      height: 0.88,
      priceUsd: 1120,
      defaultFinish: 'White Oak',
      materialOptions: ['White Oak', 'Smoked Walnut'],
      styleTags: ['Japandi', 'Warm Minimalist'],
      description: 'Mortise-and-tenon oak bed frame engineered for serene low sightlines.',
    },
    {
      id: 'cat_nightstand',
      sku: 'SG-BED-03',
      name: 'Cove Floating-Base Nightstand',
      brand: 'Studio Kanso',
      category: 'Bedroom',
      archetype: 'nightstand',
      width: 0.52,
      depth: 0.44,
      height: 0.52,
      priceUsd: 340,
      defaultFinish: 'White Oak',
      materialOptions: ['White Oak', 'Smoked Walnut', 'Honed Travertine'],
      styleTags: ['Japandi', 'Warm Minimalist', 'Quiet Luxury'],
      description: 'Single-drawer bedside table with soft-close timber glide.',
    },
    {
      id: 'cat_desk_studio',
      sku: 'SG-WRK-01',
      name: 'Draftsman Solid Timber Studio Desk',
      brand: 'Atelier North',
      category: 'Workspace',
      archetype: 'desk',
      width: 1.45,
      depth: 0.72,
      height: 0.75,
      priceUsd: 790,
      defaultFinish: 'White Oak',
      materialOptions: ['White Oak', 'Smoked Walnut', 'Charcoal Wool'],
      styleTags: ['Mid-Century Architectural', 'Warm Minimalist', 'Japandi'],
      description: 'Concealed cable trough worktable proportioned for architectural studios.',
    },
    {
      id: 'cat_office_chair',
      sku: 'SG-WRK-02',
      name: 'Ergo Atelier Wool Task Chair',
      brand: 'Nordic Form',
      category: 'Workspace',
      archetype: 'office_chair',
      width: 0.62,
      depth: 0.62,
      height: 0.88,
      priceUsd: 490,
      defaultFinish: 'Charcoal Wool',
      materialOptions: ['Charcoal Wool', 'Muted Sage', 'Stone Linen'],
      styleTags: ['Warm Minimalist', 'Mid-Century Architectural'],
      description: 'Breathable woven wool task seat with synchronized lumbar tilt.',
    },
    {
      id: 'cat_rug_handwoven',
      sku: 'SG-DEC-01',
      name: 'Siena Hand-Loomed Wool Area Rug (2.4 × 3.2m)',
      brand: 'Atelier Textile',
      category: 'Rugs & Decor',
      archetype: 'rug',
      width: 3.10,
      depth: 2.30,
      height: 0.03,
      priceUsd: 590,
      defaultFinish: 'Stone Linen',
      materialOptions: ['Stone Linen', 'Ivory Boucle', 'Muted Sage'],
      styleTags: ['Warm Minimalist', 'Japandi', 'Quiet Luxury'],
      description: 'Unbleached New Zealand wool flatweave grounding main seating planes.',
    },
    {
      id: 'cat_plant_olive',
      sku: 'SG-DEC-02',
      name: 'Architectural Olive Tree in Limestone Vessel',
      brand: 'Botanica Form',
      category: 'Rugs & Decor',
      archetype: 'plant',
      width: 0.56,
      depth: 0.56,
      height: 1.65,
      priceUsd: 210,
      defaultFinish: 'Honed Travertine',
      materialOptions: ['Honed Travertine', 'Muted Sage'],
      styleTags: ['Warm Minimalist', 'Japandi', 'Quiet Luxury'],
      description: 'Sculptural indoor olive tree potted in matte stone planter.',
    },
  ];
}

function createInitialProjects(catalogue: CatalogueItem[], designerId: string): RoomProject[] {
  const byId = (id: string) => catalogue.find((c) => c.id === id)!;
  const now = new Date().toISOString();

  const kensingtonDims = { width: 5.8, depth: 4.4, height: 3.0 };
  const kensingtonItems = [
    buildPlacedItem(byId('cat_rug_handwoven'), -0.15, 0.1, 0, kensingtonDims, 'Stone Linen', 'Frames the primary conversation seating zone'),
    buildPlacedItem(byId('cat_sofa_atelier'), -0.2, -1.35, 0, kensingtonDims, 'Ivory Boucle', 'Faces south media plane while keeping west glazing unobstructed'),
    buildPlacedItem(byId('cat_coffee_travertine'), -0.2, -0.2, 0, kensingtonDims, 'Honed Travertine', '45cm ergonomic reach from sofa edge'),
    buildPlacedItem(byId('cat_chair_lounge'), 1.65, 0.25, -128, kensingtonDims, 'Muted Sage', 'Angled conversational anchor capturing afternoon light'),
    buildPlacedItem(byId('cat_credenza_walnut'), -0.2, 1.78, 180, kensingtonDims, 'Smoked Walnut', 'Balances north sofa elevation on south wall'),
    buildPlacedItem(byId('cat_floor_lamp'), -2.25, -1.65, 25, kensingtonDims, 'Brushed Brass', 'Warm corner reading illumination'),
    buildPlacedItem(byId('cat_plant_olive'), 2.25, -1.65, 0, kensingtonDims, 'Honed Travertine', 'Organic height counterpoint near window axis'),
  ];

  const kyotoDims = { width: 4.8, depth: 3.9, height: 2.85 };
  const kyotoItems = [
    buildPlacedItem(byId('cat_rug_handwoven'), 0, 0, 0, kyotoDims, 'Stone Linen'),
    buildPlacedItem(byId('cat_dining_table'), 0, 0, 0, kyotoDims, 'White Oak'),
    buildPlacedItem(byId('cat_dining_chair'), -0.52, -0.78, 0, kyotoDims, 'Muted Sage'),
    buildPlacedItem(byId('cat_dining_chair'), 0.52, -0.78, 0, kyotoDims, 'Muted Sage'),
    buildPlacedItem(byId('cat_dining_chair'), -0.52, 0.78, 180, kyotoDims, 'Muted Sage'),
    buildPlacedItem(byId('cat_dining_chair'), 0.52, 0.78, 180, kyotoDims, 'Muted Sage'),
    buildPlacedItem(byId('cat_pendant_light'), 0, 0, 0, kyotoDims, 'Brushed Brass'),
    buildPlacedItem(byId('cat_credenza_oak'), 0, -1.60, 0, kyotoDims, 'White Oak'),
    buildPlacedItem(byId('cat_plant_olive'), -1.9, -1.45, 0, kyotoDims, 'Honed Travertine'),
  ];

  const chelseaDims = { width: 4.6, depth: 4.2, height: 2.9 };
  const chelseaItems = [
    buildPlacedItem(byId('cat_rug_handwoven'), 0, 0.25, 0, chelseaDims, 'Ivory Boucle'),
    buildPlacedItem(byId('cat_bed_platform'), 0, -0.95, 0, chelseaDims, 'Stone Linen'),
    buildPlacedItem(byId('cat_nightstand'), -1.32, -1.65, 0, chelseaDims, 'White Oak'),
    buildPlacedItem(byId('cat_nightstand'), 1.32, -1.65, 0, chelseaDims, 'White Oak'),
    buildPlacedItem(byId('cat_floor_lamp'), 1.8, -1.55, 0, chelseaDims, 'Brushed Brass'),
    buildPlacedItem(byId('cat_plant_olive'), -1.8, -1.55, 0, chelseaDims, 'Honed Travertine'),
  ];

  return [
    {
      id: 'proj_kensington_living',
      ownerId: designerId,
      ownerName: 'Elena Vance',
      name: 'Kensington Sunlit Living',
      roomType: 'Living Room',
      stylePreference: 'Warm Minimalist',
      budgetUsd: 7800,
      dimensions: kensingtonDims,
      constraints: {
        doorWall: 'south',
        windowWall: 'west',
        seatingCapacity: 4,
        workFromHome: false,
        accessiblePaths: true,
      },
      finishes: {
        wallColor: '#F3EFE6',
        floorMaterial: 'white_oak',
        lightingPreset: 'golden_hour',
        lampIntensity: 1.15,
      },
      items: kensingtonItems,
      palette: [
        { name: 'Limewash Ivory', hex: '#F3EFE6', role: 'Primary Wall Plaster' },
        { name: 'Muted Sage', hex: '#4C6654', role: 'Accent Upholstery' },
        { name: 'Honed Travertine', hex: '#DDD4C4', role: 'Stone Focal Table' },
        { name: 'Smoked Walnut', hex: '#6F5038', role: 'Architectural Millwork' },
      ],
      optimizerRationale:
        'Primary seating is anchored along the north structural plane with 1.05m unobstructed circulation from the south entry door toward the west glazing aperture.',
      revisions: [
        {
          id: 'rev_kensington_v1',
          label: 'Option A · Travertine & Ivory',
          createdAt: now,
          note: 'Initial architectural specification with honed travertine focal table.',
          items: kensingtonItems,
          finishes: {
            wallColor: '#F3EFE6',
            floorMaterial: 'white_oak',
            lightingPreset: 'golden_hour',
            lampIntensity: 1.15,
          },
          palette: [
            { name: 'Limewash Ivory', hex: '#F3EFE6', role: 'Primary Wall Plaster' },
            { name: 'Muted Sage', hex: '#4C6654', role: 'Accent Upholstery' },
            { name: 'Honed Travertine', hex: '#DDD4C4', role: 'Stone Focal Table' },
            { name: 'Smoked Walnut', hex: '#6F5038', role: 'Architectural Millwork' },
          ],
          rationale: 'Balanced travertine + smoked walnut hierarchy under $7,800 target.',
        },
        {
          id: 'rev_kensington_v2',
          label: 'Option B · Value Oak Edition',
          createdAt: now,
          note: 'Cost-engineered oak coffee table and tailored linen sofa (-$1,930 savings).',
          items: [
            buildPlacedItem(byId('cat_rug_handwoven'), -0.15, 0.1, 0, kensingtonDims, 'Stone Linen'),
            buildPlacedItem(byId('cat_sofa_linnea'), -0.2, -1.35, 0, kensingtonDims, 'Stone Linen'),
            buildPlacedItem(byId('cat_coffee_oak'), -0.2, -0.2, 0, kensingtonDims, 'White Oak'),
            buildPlacedItem(byId('cat_chair_oslo'), 1.65, 0.25, -128, kensingtonDims, 'Muted Sage'),
            buildPlacedItem(byId('cat_credenza_oak'), -0.2, 1.78, 180, kensingtonDims, 'White Oak'),
            buildPlacedItem(byId('cat_floor_lamp'), -2.25, -1.65, 25, kensingtonDims, 'Brushed Brass'),
            buildPlacedItem(byId('cat_plant_olive'), 2.25, -1.65, 0, kensingtonDims, 'Honed Travertine'),
          ],
          finishes: {
            wallColor: '#F5F2EB',
            floorMaterial: 'white_oak',
            lightingPreset: 'daylight',
            lampIntensity: 1.0,
          },
          palette: [
            { name: 'Warm Chalk', hex: '#F5F2EB', role: 'Primary Wall' },
            { name: 'European Oak', hex: '#C8AC85', role: 'Timber Continuity' },
            { name: 'Muted Sage', hex: '#4C6654', role: 'Accent Chair' },
            { name: 'Belgian Linen', hex: '#D7D1C5', role: 'Sofa Upholstery' },
          ],
          rationale: 'Maximizes budget headroom by $1,930 while preserving identical spatial ergonomics.',
        },
      ],
      approvalStatus: 'in_review',
      approvalHistory: [
        {
          id: 'appr_1',
          authorName: 'Elena Vance',
          authorRole: 'designer',
          message: 'Submitted Option A specification for Kensington residence review.',
          statusSnapshot: 'in_review',
          createdAt: now,
        },
      ],
      shareToken: 'kensington-living-demo',
      updatedAt: now,
      createdAt: now,
    },
    {
      id: 'proj_kyoto_dining',
      ownerId: designerId,
      ownerName: 'Elena Vance',
      name: 'Kyoto Timber Dining Pavilion',
      roomType: 'Dining Room',
      stylePreference: 'Japandi',
      budgetUsd: 5200,
      dimensions: kyotoDims,
      constraints: {
        doorWall: 'south',
        windowWall: 'west',
        seatingCapacity: 4,
        workFromHome: false,
        accessiblePaths: true,
      },
      finishes: {
        wallColor: '#EFECE4',
        floorMaterial: 'white_oak',
        lightingPreset: 'daylight',
        lampIntensity: 1.1,
      },
      items: kyotoItems,
      palette: [
        { name: 'Shoji Warm Ivory', hex: '#EFECE4', role: 'Plaster Wall' },
        { name: 'Natural White Oak', hex: '#C8AC85', role: 'Dining Joinery' },
        { name: 'Forest Sage', hex: '#4C6654', role: 'Chair Upholstery' },
        { name: 'Brushed Brass', hex: '#B69A64', role: 'Linear Pendant' },
      ],
      optimizerRationale:
        'Centered trestle dining axis provides 1.25m pull-back clearance on all sides with serving credenza tucked along the north plane.',
      revisions: [],
      approvalStatus: 'approved',
      approvalHistory: [
        {
          id: 'appr_2',
          authorName: 'Claire Beaumont',
          authorRole: 'client',
          message: 'Approved sage dining chairs and linear brass fixture.',
          statusSnapshot: 'approved',
          createdAt: now,
        },
      ],
      shareToken: 'kyoto-dining-demo',
      updatedAt: now,
      createdAt: now,
    },
    {
      id: 'proj_chelsea_bedroom',
      ownerId: designerId,
      ownerName: 'Elena Vance',
      name: 'Chelsea Sanctuary Suite',
      roomType: 'Bedroom',
      stylePreference: 'Quiet Luxury',
      budgetUsd: 5600,
      dimensions: chelseaDims,
      constraints: {
        doorWall: 'south',
        windowWall: 'west',
        seatingCapacity: 2,
        workFromHome: false,
        accessiblePaths: true,
      },
      finishes: {
        wallColor: '#EAE5DC',
        floorMaterial: 'smoked_walnut',
        lightingPreset: 'evening_warm',
        lampIntensity: 1.25,
      },
      items: chelseaItems,
      palette: [
        { name: 'Stone Plaster', hex: '#EAE5DC', role: 'Wall Envelope' },
        { name: 'Smoked Walnut', hex: '#6F5038', role: 'Flooring Plane' },
        { name: 'Belgian Linen', hex: '#D7D1C5', role: 'Headboard & Bedding' },
        { name: 'Brushed Brass', hex: '#B69A64', role: 'Task Lighting' },
      ],
      optimizerRationale:
        'Queen platform bed centered on solid north acoustic wall with symmetrical 0.85m side walkways.',
      revisions: [],
      approvalStatus: 'draft',
      approvalHistory: [],
      shareToken: 'chelsea-suite-demo',
      updatedAt: now,
      createdAt: now,
    },
  ];
}

function createInitialDatabase(): DatabaseSchema {
  const designerId = 'usr_designer_elena';
  const adminId = 'usr_admin_marcus';
  const clientId = 'usr_client_claire';
  const catalogue = createInitialCatalogue();
  const projects = createInitialProjects(catalogue, designerId);
  const now = new Date().toISOString();

  return {
    secret: crypto.randomBytes(32).toString('hex'),
    users: [
      {
        id: designerId,
        name: 'Elena Vance',
        email: 'demo-designer@spacegenius.studio',
        role: 'designer',
        createdAt: now,
        passwordHash: hashPassword('spacegenius2026'),
      },
      {
        id: adminId,
        name: 'Marcus Thorne',
        email: 'admin@spacegenius.studio',
        role: 'admin',
        createdAt: now,
        passwordHash: hashPassword('spacegenius2026'),
      },
      {
        id: clientId,
        name: 'Claire Beaumont',
        email: 'client@kensington.co',
        role: 'client',
        createdAt: now,
        passwordHash: hashPassword('spacegenius2026'),
      },
    ],
    catalogue,
    projects,
  };
}

let cachedDb: DatabaseSchema | null = null;

function ensureDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.projects)) {
        cachedDb = parsed;
        return cachedDb;
      }
    } catch {
      // Re-seed if corrupted
    }
  }
  cachedDb = createInitialDatabase();
  saveDb(cachedDb);
  return cachedDb;
}

function saveDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function sanitizeUser(user: StoredUser): UserAccount {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function signAuthToken(user: UserAccount): string {
  const db = ensureDb();
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', db.secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAuthToken(token: string): UserAccount | null {
  const db = ensureDb();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', db.secret).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.sub || parsed.exp < Date.now()) return null;
    const found = db.users.find((u) => u.id === parsed.sub);
    return found ? sanitizeUser(found) : null;
  } catch {
    return null;
  }
}

export function authenticateUser(email: string, password: string): UserAccount | null {
  const db = ensureDb();
  const normalized = email.trim().toLowerCase();
  const user = db.users.find((u) => u.email.toLowerCase() === normalized);
  if (!user || !verifyPassword(password, user.passwordHash)) return null;
  return sanitizeUser(user);
}

export function registerUser(name: string, email: string, password: string): UserAccount {
  const db = ensureDb();
  const normalized = email.trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
    throw new Error('An account with this email already exists.');
  }
  const newUser: StoredUser = {
    id: `usr_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    name: name.trim(),
    email: normalized,
    role: 'designer',
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };
  db.users.push(newUser);
  saveDb(db);
  return sanitizeUser(newUser);
}

export function listUsers(): UserAccount[] {
  return ensureDb().users.map(sanitizeUser);
}

export function updateUserRole(userId: string, role: UserRole): UserAccount | null {
  const db = ensureDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  user.role = role;
  saveDb(db);
  return sanitizeUser(user);
}

export function listCatalogue(): CatalogueItem[] {
  return ensureDb().catalogue;
}

export function upsertCatalogueItem(item: Omit<CatalogueItem, 'id'> & { id?: string }): CatalogueItem {
  const db = ensureDb();
  if (item.id) {
    const idx = db.catalogue.findIndex((c) => c.id === item.id);
    if (idx !== -1) {
      const updated = { ...db.catalogue[idx], ...item, id: item.id };
      db.catalogue[idx] = updated;
      saveDb(db);
      return updated;
    }
  }
  const created: CatalogueItem = {
    ...item,
    id: `cat_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`,
  };
  db.catalogue.push(created);
  saveDb(db);
  return created;
}

export function deleteCatalogueItem(id: string): boolean {
  const db = ensureDb();
  const before = db.catalogue.length;
  db.catalogue = db.catalogue.filter((c) => c.id !== id);
  if (db.catalogue.length !== before) {
    saveDb(db);
    return true;
  }
  return false;
}

export function listProjects(): RoomProject[] {
  return ensureDb().projects;
}

export function getProjectById(id: string): RoomProject | null {
  return ensureDb().projects.find((p) => p.id === id) || null;
}

export function getProjectByShareToken(token: string): RoomProject | null {
  return ensureDb().projects.find((p) => p.shareToken === token) || null;
}

export function createProject(
  input: Omit<RoomProject, 'id' | 'shareToken' | 'createdAt' | 'updatedAt' | 'approvalHistory' | 'revisions'>
): RoomProject {
  const db = ensureDb();
  const now = new Date().toISOString();
  const project: RoomProject = {
    ...input,
    id: `proj_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`,
    shareToken: `${input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}-${crypto.randomBytes(3).toString('hex')}`,
    revisions: [],
    approvalHistory: [],
    createdAt: now,
    updatedAt: now,
  };
  db.projects.unshift(project);
  saveDb(db);
  return project;
}

export function updateProject(id: string, patch: Partial<RoomProject>): RoomProject | null {
  const db = ensureDb();
  const idx = db.projects.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  const updated: RoomProject = {
    ...db.projects[idx],
    ...patch,
    id: db.projects[idx].id,
    shareToken: db.projects[idx].shareToken,
    updatedAt: new Date().toISOString(),
  };
  db.projects[idx] = updated;
  saveDb(db);
  return updated;
}

export function deleteProject(id: string): boolean {
  const db = ensureDb();
  const before = db.projects.length;
  db.projects = db.projects.filter((p) => p.id !== id);
  if (db.projects.length !== before) {
    saveDb(db);
    return true;
  }
  return false;
}

export function addApprovalEntry(
  projectId: string,
  status: ApprovalStatus,
  authorName: string,
  authorRole: UserRole,
  message: string
): RoomProject | null {
  const db = ensureDb();
  const project = db.projects.find((p) => p.id === projectId);
  if (!project) return null;
  project.approvalStatus = status;
  project.approvalHistory.unshift({
    id: `appr_${Date.now().toString(36)}`,
    authorName,
    authorRole,
    message,
    statusSnapshot: status,
    createdAt: new Date().toISOString(),
  });
  project.updatedAt = new Date().toISOString();
  saveDb(db);
  return project;
}
