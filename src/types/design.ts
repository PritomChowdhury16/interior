export type UserRole = 'designer' | 'client' | 'admin';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export type RoomType = 'Living Room' | 'Dining Room' | 'Bedroom' | 'Home Office';

export type StylePreference =
  | 'Warm Minimalist'
  | 'Japandi'
  | 'Quiet Luxury'
  | 'Mid-Century Architectural';

export type FloorMaterial =
  | 'white_oak'
  | 'smoked_walnut'
  | 'honed_travertine'
  | 'microcement';

export type LightingPreset = 'daylight' | 'golden_hour' | 'evening_warm';

export type WallSide = 'north' | 'west' | 'south' | 'east';

export type FurnitureArchetype =
  | 'sofa'
  | 'lounge_chair'
  | 'coffee_table'
  | 'dining_table'
  | 'dining_chair'
  | 'credenza'
  | 'bookshelf'
  | 'floor_lamp'
  | 'pendant_light'
  | 'bed'
  | 'nightstand'
  | 'desk'
  | 'office_chair'
  | 'rug'
  | 'plant';

export type MaterialFinish =
  | 'Ivory Boucle'
  | 'Muted Sage'
  | 'Charcoal Wool'
  | 'White Oak'
  | 'Smoked Walnut'
  | 'Honed Travertine'
  | 'Brushed Brass'
  | 'Stone Linen';

export interface CatalogueItem {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: 'Seating' | 'Tables' | 'Storage' | 'Lighting' | 'Bedroom' | 'Workspace' | 'Rugs & Decor';
  archetype: FurnitureArchetype;
  width: number;
  depth: number;
  height: number;
  priceUsd: number;
  defaultFinish: MaterialFinish;
  materialOptions: MaterialFinish[];
  styleTags: StylePreference[];
  description: string;
  altProductId?: string;
}

export interface PlacedItem {
  id: string;
  catalogueId: string;
  name: string;
  archetype: FurnitureArchetype;
  category: CatalogueItem['category'];
  x: number;
  z: number;
  rotationY: number; // radians
  width: number;
  depth: number;
  height: number;
  materialFinish: MaterialFinish;
  unitPrice: number;
  placementReason?: string;
}

export interface RoomDimensions {
  width: number;
  depth: number;
  height: number;
}

export interface RoomConstraints {
  doorWall: WallSide;
  windowWall: WallSide;
  seatingCapacity: number;
  workFromHome: boolean;
  accessiblePaths: boolean;
}

export interface RoomFinishes {
  wallColor: string;
  floorMaterial: FloorMaterial;
  lightingPreset: LightingPreset;
  lampIntensity: number;
}

export interface ColorSwatch {
  name: string;
  hex: string;
  role: string;
}

export interface DesignRevision {
  id: string;
  label: string;
  createdAt: string;
  note: string;
  items: PlacedItem[];
  finishes: RoomFinishes;
  palette: ColorSwatch[];
  rationale?: string;
}

export type ApprovalStatus = 'draft' | 'in_review' | 'approved' | 'changes_requested';

export interface ApprovalComment {
  id: string;
  authorName: string;
  authorRole: UserRole;
  message: string;
  statusSnapshot: ApprovalStatus;
  createdAt: string;
}

export interface RoomProject {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  roomType: RoomType;
  stylePreference: StylePreference;
  budgetUsd: number;
  dimensions: RoomDimensions;
  constraints: RoomConstraints;
  finishes: RoomFinishes;
  items: PlacedItem[];
  palette: ColorSwatch[];
  optimizerRationale: string;
  revisions: DesignRevision[];
  approvalStatus: ApprovalStatus;
  approvalHistory: ApprovalComment[];
  shareToken: string;
  updatedAt: string;
  createdAt: string;
}

export interface ProposedSceneAction {
  type: 'add_item' | 'move_item' | 'rotate_item' | 'remove_item' | 'replace_item' | 'update_finishes';
  summary: string;
  targetItemId?: string;
  catalogueId?: string;
  x?: number;
  z?: number;
  rotationDeg?: number;
  materialFinish?: MaterialFinish;
  wallColor?: string;
  floorMaterial?: FloorMaterial;
  lightingPreset?: LightingPreset;
}

export interface AgentProposalResponse {
  mode: 'gemini' | 'deterministic-demo';
  warning?: string;
  reply: string;
  budgetAlerts: string[];
  colorPalette?: ColorSwatch[];
  proposedActions: ProposedSceneAction[];
  requiresConfirmation: boolean;
}

export interface OptimizerResponse {
  mode: 'gemini' | 'deterministic-demo';
  warning?: string;
  layoutRationale: string;
  circulationSummary: string;
  budgetStrategy: string;
  colorPalette: ColorSwatch[];
  recommendedFinishes: RoomFinishes;
  items: PlacedItem[];
}
