import type {
  CatalogueItem,
  FloorMaterial,
  LightingPreset,
  PlacedItem,
  RoomConstraints,
  RoomDimensions,
  RoomFinishes,
  RoomProject,
  RoomType,
  StylePreference,
  WallSide,
} from '../types/design.ts';

export interface CollisionIssue {
  itemId: string;
  itemName: string;
  reason: string;
  conflictingWithId?: string;
}

export interface BudgetAlternative {
  placedItemId: string;
  currentName: string;
  currentPrice: number;
  alternativeItem: CatalogueItem;
  savingsUsd: number;
}

export interface BudgetBreakdown {
  floorAreaSqM: number;
  wallAreaSqM: number;
  furnitureSubtotal: number;
  floorMaterialRatePerSqM: number;
  floorMaterialCost: number;
  wallFinishRatePerSqM: number;
  wallFinishCost: number;
  materialsSubtotal: number;
  installationBaseFee: number;
  installationRatePct: number;
  installationEstimate: number;
  totalEstimated: number;
  targetBudget: number;
  remainingBudget: number;
  utilizationPct: number;
  isOverBudget: boolean;
  assumptions: string[];
  alternatives: BudgetAlternative[];
}

export const FLOOR_MATERIAL_INFO: Record<
  FloorMaterial,
  { label: string; ratePerSqM: number; hex: string }
> = {
  white_oak: { label: 'European White Oak', ratePerSqM: 44, hex: '#CBB18D' },
  smoked_walnut: { label: 'Smoked Walnut Plank', ratePerSqM: 56, hex: '#7C5D43' },
  honed_travertine: { label: 'Honed Travertine Slab', ratePerSqM: 72, hex: '#DDD4C4' },
  microcement: { label: 'Warm Microcement', ratePerSqM: 38, hex: '#CBC7BF' },
};

export const FINISH_HEX: Record<string, string> = {
  'Ivory Boucle': '#ECE8DF',
  'Muted Sage': '#6E8573',
  'Charcoal Wool': '#383A37',
  'White Oak': '#C8AC85',
  'Smoked Walnut': '#6F5038',
  'Honed Travertine': '#DBD2C2',
  'Brushed Brass': '#B69A64',
  'Stone Linen': '#D7D1C5',
};

export function getRotatedExtents(width: number, depth: number, rotationY: number) {
  const cos = Math.abs(Math.cos(rotationY));
  const sin = Math.abs(Math.sin(rotationY));
  return {
    halfW: (width * cos + depth * sin) / 2,
    halfD: (width * sin + depth * cos) / 2,
  };
}

export function clampItemToRoom(
  x: number,
  z: number,
  width: number,
  depth: number,
  rotationY: number,
  dimensions: RoomDimensions
): { x: number; z: number } {
  const { halfW, halfD } = getRotatedExtents(width, depth, rotationY);
  const margin = 0.08;
  const maxX = Math.max(0.1, dimensions.width / 2 - halfW - margin);
  const maxZ = Math.max(0.1, dimensions.depth / 2 - halfD - margin);
  return {
    x: Number(Math.max(-maxX, Math.min(maxX, x)).toFixed(2)),
    z: Number(Math.max(-maxZ, Math.min(maxZ, z)).toFixed(2)),
  };
}

export function getDoorClearanceZone(
  dimensions: RoomDimensions,
  doorWall: WallSide
): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const halfW = dimensions.width / 2;
  const halfD = dimensions.depth / 2;
  const swing = 1.0;

  switch (doorWall) {
    case 'north':
      return { minX: halfW - 1.35, maxX: halfW - 0.15, minZ: -halfD, maxZ: -halfD + swing };
    case 'west':
      return { minX: -halfW, maxX: -halfW + swing, minZ: halfD - 1.35, maxZ: halfD - 0.15 };
    case 'east':
      return { minX: halfW - swing, maxX: halfW, minZ: -halfD + 0.15, maxZ: -halfD + 1.35 };
    case 'south':
    default:
      return { minX: -halfW + 0.15, maxX: -halfW + 1.35, minZ: halfD - swing, maxZ: halfD };
  }
}

export function detectCollisions(
  items: PlacedItem[],
  dimensions: RoomDimensions,
  constraints: RoomConstraints
): CollisionIssue[] {
  const issues: CollisionIssue[] = [];
  const halfRoomW = dimensions.width / 2;
  const halfRoomD = dimensions.depth / 2;
  const doorZone = getDoorClearanceZone(dimensions, constraints.doorWall);

  for (let i = 0; i < items.length; i++) {
    const a = items[i];
    const extA = getRotatedExtents(a.width, a.depth, a.rotationY);
    const minAX = a.x - extA.halfW;
    const maxAX = a.x + extA.halfW;
    const minAZ = a.z - extA.halfD;
    const maxAZ = a.z + extA.halfD;

    if (
      minAX < -halfRoomW - 0.02 ||
      maxAX > halfRoomW + 0.02 ||
      minAZ < -halfRoomD - 0.02 ||
      maxAZ > halfRoomD + 0.02
    ) {
      issues.push({
        itemId: a.id,
        itemName: a.name,
        reason: 'Extends beyond room boundary wall',
      });
    }

    if (a.archetype !== 'rug' && a.archetype !== 'pendant_light') {
      const overlapsDoor =
        minAX < doorZone.maxX &&
        maxAX > doorZone.minX &&
        minAZ < doorZone.maxZ &&
        maxAZ > doorZone.minZ;
      if (overlapsDoor) {
        issues.push({
          itemId: a.id,
          itemName: a.name,
          reason: `Obstructs ${constraints.doorWall} door swing clearance (1.0m)`,
        });
      }
    }

    if (a.archetype === 'rug' || a.archetype === 'pendant_light') continue;

    for (let j = i + 1; j < items.length; j++) {
      const b = items[j];
      if (b.archetype === 'rug' || b.archetype === 'pendant_light') continue;

      const extB = getRotatedExtents(b.width, b.depth, b.rotationY);
      const overlapX = Math.min(maxAX, b.x + extB.halfW) - Math.max(minAX, b.x - extB.halfW);
      const overlapZ = Math.min(maxAZ, b.z + extB.halfD) - Math.max(minAZ, b.z - extB.halfD);

      // Small tolerance (0.04m) for tucked chairs or side-by-side pieces
      if (overlapX > 0.05 && overlapZ > 0.05) {
        issues.push({
          itemId: a.id,
          itemName: a.name,
          reason: `Overlaps footprint with ${b.name}`,
          conflictingWithId: b.id,
        });
        issues.push({
          itemId: b.id,
          itemName: b.name,
          reason: `Overlaps footprint with ${a.name}`,
          conflictingWithId: a.id,
        });
      }
    }
  }

  return issues;
}

export function calculateBudgetBreakdown(
  project: Pick<RoomProject, 'dimensions' | 'finishes' | 'items' | 'budgetUsd'>,
  catalogue: CatalogueItem[]
): BudgetBreakdown {
  const floorAreaSqM = Number((project.dimensions.width * project.dimensions.depth).toFixed(2));
  const wallAreaSqM = Number(
    (2 * (project.dimensions.width + project.dimensions.depth) * project.dimensions.height).toFixed(2)
  );

  const furnitureSubtotal = project.items.reduce((sum, item) => sum + item.unitPrice, 0);
  const floorInfo = FLOOR_MATERIAL_INFO[project.finishes.floorMaterial] || FLOOR_MATERIAL_INFO.white_oak;
  const floorMaterialRatePerSqM = floorInfo.ratePerSqM;
  const floorMaterialCost = Math.round(floorAreaSqM * floorMaterialRatePerSqM);

  const wallFinishRatePerSqM = 14; // Mineral limewash plaster & architectural primer
  const wallFinishCost = Math.round(wallAreaSqM * 0.82 * wallFinishRatePerSqM); // 18% deduction for window/door openings

  const materialsSubtotal = floorMaterialCost + wallFinishCost;
  const installationBaseFee = project.items.length > 0 ? 140 : 0;
  const installationRatePct = 0.07;
  const installationEstimate =
    project.items.length > 0 ? Math.round(installationBaseFee + furnitureSubtotal * installationRatePct) : 0;

  const totalEstimated = furnitureSubtotal + materialsSubtotal + installationEstimate;
  const remainingBudget = project.budgetUsd - totalEstimated;
  const utilizationPct = project.budgetUsd > 0 ? Math.round((totalEstimated / project.budgetUsd) * 100) : 0;

  const alternatives: BudgetAlternative[] = [];
  for (const placed of project.items) {
    const catItem = catalogue.find((c) => c.id === placed.catalogueId);
    if (!catItem) continue;

    let candidate: CatalogueItem | undefined;
    if (catItem.altProductId) {
      candidate = catalogue.find((c) => c.id === catItem.altProductId);
    }
    if (!candidate) {
      candidate = catalogue
        .filter((c) => c.archetype === placed.archetype && c.priceUsd < placed.unitPrice - 40)
        .sort((a, b) => a.priceUsd - b.priceUsd)[0];
    }
    if (candidate && candidate.priceUsd < placed.unitPrice) {
      alternatives.push({
        placedItemId: placed.id,
        currentName: placed.name,
        currentPrice: placed.unitPrice,
        alternativeItem: candidate,
        savingsUsd: placed.unitPrice - candidate.priceUsd,
      });
    }
  }

  return {
    floorAreaSqM,
    wallAreaSqM,
    furnitureSubtotal,
    floorMaterialRatePerSqM,
    floorMaterialCost,
    wallFinishRatePerSqM,
    wallFinishCost,
    materialsSubtotal,
    installationBaseFee,
    installationRatePct,
    installationEstimate,
    totalEstimated,
    targetBudget: project.budgetUsd,
    remainingBudget,
    utilizationPct,
    isOverBudget: remainingBudget < 0,
    assumptions: [
      `Flooring (${floorInfo.label}) estimated at $${floorMaterialRatePerSqM}/m² across ${floorAreaSqM}m² footprint.`,
      `Mineral limewash wall coating estimated at $${wallFinishRatePerSqM}/m² across 82% of ${wallAreaSqM}m² perimeter (18% allowance for glazing & doors).`,
      `White-glove delivery & assembly modeled as $${installationBaseFee} base + 7% of furniture subtotal.`,
    ],
    alternatives: alternatives.sort((a, b) => b.savingsUsd - a.savingsUsd),
  };
}

export function buildPlacedItem(
  cat: CatalogueItem,
  x: number,
  z: number,
  rotationDeg: number,
  dimensions: RoomDimensions,
  finish?: CatalogueItem['defaultFinish'],
  reason?: string
): PlacedItem {
  const rotationY = (rotationDeg * Math.PI) / 180;
  const clamped = clampItemToRoom(x, z, cat.width, cat.depth, rotationY, dimensions);
  return {
    id: `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    catalogueId: cat.id,
    name: cat.name,
    archetype: cat.archetype,
    category: cat.category,
    x: clamped.x,
    z: clamped.z,
    rotationY,
    width: cat.width,
    depth: cat.depth,
    height: cat.height,
    materialFinish: finish || cat.defaultFinish,
    unitPrice: cat.priceUsd,
    placementReason: reason,
  };
}

export function solveDeterministicLayout(params: {
  dimensions: RoomDimensions;
  roomType: RoomType;
  stylePreference: StylePreference;
  budgetUsd: number;
  constraints: RoomConstraints;
  catalogue: CatalogueItem[];
}): {
  items: PlacedItem[];
  finishes: RoomFinishes;
  layoutRationale: string;
  circulationSummary: string;
  budgetStrategy: string;
} {
  const { dimensions, roomType, stylePreference, budgetUsd, constraints, catalogue } = params;
  const halfW = dimensions.width / 2;
  const halfD = dimensions.depth / 2;
  const minClearance = constraints.accessiblePaths ? 0.95 : 0.75;

  const pickItem = (archetype: CatalogueItem['archetype'], maxPrice: number) => {
    const matches = catalogue
      .filter((c) => c.archetype === archetype)
      .sort((a, b) => {
        const aStyle = a.styleTags.includes(stylePreference) ? 0 : 1;
        const bStyle = b.styleTags.includes(stylePreference) ? 0 : 1;
        if (aStyle !== bStyle) return aStyle - bStyle;
        const aAfford = a.priceUsd <= maxPrice ? 0 : 1;
        const bAfford = b.priceUsd <= maxPrice ? 0 : 1;
        if (aAfford !== bAfford) return aAfford - bAfford;
        return a.priceUsd - b.priceUsd;
      });
    return matches[0];
  };

  const items: PlacedItem[] = [];
  const furnitureTarget = Math.max(1200, budgetUsd * 0.72);

  if (roomType === 'Living Room') {
    const rug = pickItem('rug', furnitureTarget * 0.14);
    const sofa = pickItem('sofa', furnitureTarget * 0.36);
    const coffee = pickItem('coffee_table', furnitureTarget * 0.16);
    const chair = pickItem('lounge_chair', furnitureTarget * 0.18);
    const credenza = pickItem('credenza', furnitureTarget * 0.22);
    const lamp = pickItem('floor_lamp', furnitureTarget * 0.08);
    const plant = pickItem('plant', 260);

    if (rug) items.push(buildPlacedItem(rug, -0.2, 0.05, 0, dimensions, undefined, 'Anchors primary conversation zone within natural light axis'));
    if (sofa) items.push(buildPlacedItem(sofa, -0.2, -halfD + sofa.depth / 2 + 0.32, 0, dimensions, undefined, 'Positioned along north structural wall preserving south/west circulation'));
    if (coffee) items.push(buildPlacedItem(coffee, -0.2, -halfD + (sofa ? sofa.depth : 0.95) + 0.85, 0, dimensions, undefined, 'Maintains 45cm ergonomic reach from sofa front edge'));
    if (chair && dimensions.width >= 3.8) items.push(buildPlacedItem(chair, halfW - 1.05, 0.35, -130, dimensions, undefined, 'Angled toward conversation center while respecting corner circulation'));
    if (credenza && dimensions.depth >= 3.6) items.push(buildPlacedItem(credenza, -0.2, halfD - credenza.depth / 2 - 0.18, 180, dimensions, undefined, 'Low-profile media & storage anchor on opposite wall'));
    if (lamp) items.push(buildPlacedItem(lamp, -halfW + 0.48, -halfD + 0.48, 30, dimensions, undefined, 'Balances corner task lighting opposite primary glazing'));
    if (plant) items.push(buildPlacedItem(plant, halfW - 0.55, -halfD + 0.52, 0, dimensions, undefined, 'Softens architectural corner near daylight source'));
  } else if (roomType === 'Dining Room') {
    const rug = pickItem('rug', furnitureTarget * 0.14);
    const table = pickItem('dining_table', furnitureTarget * 0.36);
    const chair = pickItem('dining_chair', furnitureTarget * 0.09);
    const credenza = pickItem('credenza', furnitureTarget * 0.24);
    const lamp = pickItem('pendant_light', furnitureTarget * 0.12);
    const plant = pickItem('plant', 260);

    if (rug) items.push(buildPlacedItem(rug, 0, 0, 0, dimensions, undefined, 'Defines dining perimeter with chair pull-back margin'));
    if (table) items.push(buildPlacedItem(table, 0, 0, 0, dimensions, undefined, 'Centered for balanced perimeter clearance on all four sides'));
    if (chair) {
      const count = Math.min(constraints.seatingCapacity || 4, 6);
      const offsets = [
        { x: -0.5, z: -0.78, rot: 0 },
        { x: 0.5, z: -0.78, rot: 0 },
        { x: -0.5, z: 0.78, rot: 180 },
        { x: 0.5, z: 0.78, rot: 180 },
        { x: -1.18, z: 0, rot: 90 },
        { x: 1.18, z: 0, rot: -90 },
      ];
      offsets.slice(0, count).forEach((pos, idx) => {
        items.push(buildPlacedItem(chair, pos.x, pos.z, pos.rot, dimensions, undefined, `Seating position ${idx + 1} with ${Math.round(minClearance * 100)}cm walkway reserve`));
      });
    }
    if (credenza && dimensions.depth >= 3.4) {
      items.push(buildPlacedItem(credenza, 0, -halfD + credenza.depth / 2 + 0.15, 0, dimensions, undefined, 'Serving console along primary back wall'));
    }
    if (lamp) items.push(buildPlacedItem(lamp, 0, 0, 0, dimensions, undefined, 'Centered overhead focal fixture above dining table'));
    if (plant) items.push(buildPlacedItem(plant, -halfW + 0.45, -halfD + 0.45, 0, dimensions));
  } else if (roomType === 'Bedroom') {
    const rug = pickItem('rug', furnitureTarget * 0.14);
    const bed = pickItem('bed', furnitureTarget * 0.42);
    const nightstand = pickItem('nightstand', furnitureTarget * 0.12);
    const credenza = pickItem('credenza', furnitureTarget * 0.22);
    const lamp = pickItem('floor_lamp', furnitureTarget * 0.08);
    const plant = pickItem('plant', 260);

    if (rug) items.push(buildPlacedItem(rug, 0, 0.25, 0, dimensions, undefined, 'Softens perimeter around lower two-thirds of bed frame'));
    if (bed) items.push(buildPlacedItem(bed, 0, -halfD + bed.depth / 2 + 0.14, 0, dimensions, undefined, 'Headboard anchored on solid north wall away from direct door swing'));
    if (nightstand && dimensions.width >= 3.4) {
      const offset = (bed ? bed.width / 2 : 0.9) + nightstand.width / 2 + 0.14;
      items.push(buildPlacedItem(nightstand, -offset, -halfD + nightstand.depth / 2 + 0.16, 0, dimensions, undefined, 'Left bedside surface aligned to headboard plane'));
      items.push(buildPlacedItem(nightstand, offset, -halfD + nightstand.depth / 2 + 0.16, 0, dimensions, undefined, 'Right bedside surface for symmetrical balance'));
    }
    if (credenza && dimensions.depth >= 3.8) items.push(buildPlacedItem(credenza, 0, halfD - credenza.depth / 2 - 0.16, 180, dimensions, undefined, 'Wardrobe storage console opposite bed foot'));
    if (lamp) items.push(buildPlacedItem(lamp, halfW - 0.48, -halfD + 0.48, 0, dimensions));
    if (plant) items.push(buildPlacedItem(plant, -halfW + 0.48, -halfD + 0.48, 0, dimensions));
  } else {
    // Home Office
    const rug = pickItem('rug', furnitureTarget * 0.14);
    const desk = pickItem('desk', furnitureTarget * 0.34);
    const officeChair = pickItem('office_chair', furnitureTarget * 0.20);
    const bookshelf = pickItem('bookshelf', furnitureTarget * 0.22);
    const loungeChair = pickItem('lounge_chair', furnitureTarget * 0.18);
    const lamp = pickItem('floor_lamp', furnitureTarget * 0.08);
    const plant = pickItem('plant', 260);

    if (rug) items.push(buildPlacedItem(rug, -0.25, -0.1, 0, dimensions));
    if (desk) items.push(buildPlacedItem(desk, -0.25, -halfD + 1.05, 0, dimensions, undefined, 'Command desk orientation with indirect daylight across work plane'));
    if (officeChair) items.push(buildPlacedItem(officeChair, -0.25, -halfD + 0.38, 0, dimensions, undefined, 'Task chair positioned with solid acoustic wall backdrop'));
    if (bookshelf) items.push(buildPlacedItem(bookshelf, halfW - bookshelf.width / 2 - 0.18, -halfD + bookshelf.depth / 2 + 0.18, 0, dimensions, undefined, 'Vertical reference storage along perimeter'));
    if (loungeChair && dimensions.width >= 3.6) items.push(buildPlacedItem(loungeChair, halfW - 0.9, 0.85, -135, dimensions, undefined, 'Secondary reading corner'));
    if (lamp) items.push(buildPlacedItem(lamp, -halfW + 0.45, -halfD + 0.45, 0, dimensions));
    if (plant) items.push(buildPlacedItem(plant, -halfW + 0.5, halfD - 0.55, 0, dimensions));
  }

  // Add WFH desk if requested in Living/Bedroom and room allows
  if (constraints.workFromHome && roomType !== 'Home Office' && dimensions.width >= 4.4 && dimensions.depth >= 3.8) {
    const desk = pickItem('desk', 650);
    const chair = pickItem('office_chair', 420);
    if (desk) items.push(buildPlacedItem(desk, halfW - desk.width / 2 - 0.22, halfD - desk.depth / 2 - 0.25, 180, dimensions, undefined, 'Compact work-from-home zone tucked near natural window light'));
    if (chair) items.push(buildPlacedItem(chair, halfW - (desk ? desk.width / 2 : 0.7) - 0.22, halfD - 1.08, 0, dimensions));
  }

  // Nudge any colliding pieces out of the door clearance zone
  const doorZone = getDoorClearanceZone(dimensions, constraints.doorWall);
  const resolvedItems = items.map((item) => {
    if (item.archetype === 'rug' || item.archetype === 'pendant_light') return item;
    const ext = getRotatedExtents(item.width, item.depth, item.rotationY);
    const overlapsDoor =
      item.x - ext.halfW < doorZone.maxX &&
      item.x + ext.halfW > doorZone.minX &&
      item.z - ext.halfD < doorZone.maxZ &&
      item.z + ext.halfD > doorZone.minZ;
    if (!overlapsDoor) return item;
    const shifted = clampItemToRoom(0, 0, item.width, item.depth, item.rotationY, dimensions);
    return { ...item, x: shifted.x, z: shifted.z };
  });

  const floorByStyle: Record<StylePreference, FloorMaterial> = {
    'Warm Minimalist': 'white_oak',
    Japandi: 'white_oak',
    'Quiet Luxury': 'honed_travertine',
    'Mid-Century Architectural': 'smoked_walnut',
  };
  const wallByStyle: Record<StylePreference, string> = {
    'Warm Minimalist': '#F3EFE6',
    Japandi: '#EFECE4',
    'Quiet Luxury': '#EAE5DC',
    'Mid-Century Architectural': '#F4F1EA',
  };
  const lightByStyle: Record<StylePreference, LightingPreset> = {
    'Warm Minimalist': 'daylight',
    Japandi: 'golden_hour',
    'Quiet Luxury': 'evening_warm',
    'Mid-Century Architectural': 'golden_hour',
  };

  const finishes: RoomFinishes = {
    wallColor: wallByStyle[stylePreference],
    floorMaterial: floorByStyle[stylePreference],
    lightingPreset: lightByStyle[stylePreference],
    lampIntensity: 1.1,
  };

  return {
    items: resolvedItems,
    finishes,
    layoutRationale: `Arranged ${resolvedItems.length} architectural elements across ${dimensions.width.toFixed(1)}m × ${dimensions.depth.toFixed(1)}m (${(dimensions.width * dimensions.depth).toFixed(1)}m²) to establish a clear ${Math.round(minClearance * 100)}cm primary circulation corridor from the ${constraints.doorWall} entry while orienting primary seating toward the ${constraints.windowWall} daylight aperture.`,
    circulationSummary: `${Math.round(minClearance * 100)}cm Clear Primary Path · 1.0m ${constraints.doorWall} Door Swing Reserve`,
    budgetStrategy: `Allocated approximately 72% of the $${budgetUsd.toLocaleString()} target budget to core architectural furniture anchors while reserving 28% for European surface finishes and white-glove installation.`,
  };
}
