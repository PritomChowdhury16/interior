import { GoogleGenAI, Type } from '@google/genai';
import type {
  AgentProposalResponse,
  CatalogueItem,
  ColorSwatch,
  OptimizerResponse,
  PlacedItem,
  ProposedSceneAction,
  RoomConstraints,
  RoomDimensions,
  RoomFinishes,
  RoomType,
  StylePreference,
} from '../types/design.ts';
import {
  buildPlacedItem,
  calculateBudgetBreakdown,
  clampItemToRoom,
  solveDeterministicLayout,
} from '../lib/spatial.ts';

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY' || key.trim().length < 10) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function runSmartSpaceOptimizer(params: {
  dimensions: RoomDimensions;
  roomType: RoomType;
  stylePreference: StylePreference;
  budgetUsd: number;
  constraints: RoomConstraints;
  catalogue: CatalogueItem[];
}): Promise<OptimizerResponse> {
  const { dimensions, roomType, stylePreference, budgetUsd, constraints, catalogue } = params;
  const fallback = solveDeterministicLayout(params);
  const defaultPalette: ColorSwatch[] = [
    { name: 'Warm Ivory Plaster', hex: fallback.finishes.wallColor, role: 'Wall Envelope' },
    { name: 'Muted Architectural Sage', hex: '#4C6654', role: 'Hero Upholstery' },
    { name: 'Honed Travertine', hex: '#DDD4C4', role: 'Stone Surface' },
    { name: 'Deep Charcoal', hex: '#1E1F1C', role: 'Hardware & Contrast' },
  ];

  const ai = getGeminiClient();
  if (!ai) {
    return {
      mode: 'deterministic-demo',
      warning: 'Running deterministic architectural spatial solver (configure GEMINI_API_KEY for live Gemini synthesis).',
      layoutRationale: fallback.layoutRationale,
      circulationSummary: fallback.circulationSummary,
      budgetStrategy: fallback.budgetStrategy,
      colorPalette: defaultPalette,
      recommendedFinishes: fallback.finishes,
      items: fallback.items,
    };
  }

  try {
    const catalogueSummary = catalogue.map((c) => ({
      id: c.id,
      name: c.name,
      archetype: c.archetype,
      width: c.width,
      depth: c.depth,
      priceUsd: c.priceUsd,
      materials: c.materialOptions,
      styles: c.styleTags,
    }));

    const prompt = `You are SPACE-GENIUS, a principal interior architect.
Design an optimal, collision-free furniture layout for this room:
- Room type: ${roomType}
- Style preference: ${stylePreference}
- Dimensions (meters): width=${dimensions.width} (X ranges from -${(dimensions.width / 2).toFixed(2)} to +${(dimensions.width / 2).toFixed(2)}), depth=${dimensions.depth} (Z ranges from -${(dimensions.depth / 2).toFixed(2)} to +${(dimensions.depth / 2).toFixed(2)}), height=${dimensions.height}
- Target total budget (including materials & ~7% installation): $${budgetUsd} USD
- Constraints: door on ${constraints.doorWall} wall (keep 1.0m swing clear), main window on ${constraints.windowWall} wall, seatingCapacity=${constraints.seatingCapacity}, workFromHome=${constraints.workFromHome}, accessiblePaths=${constraints.accessiblePaths} (${constraints.accessiblePaths ? '95cm' : '75cm'} minimum walkway).

Available Catalogue (choose ONLY valid catalogueId values from this list):
${JSON.stringify(catalogueSummary)}

Return a structured JSON proposal placing 5-9 coherent items within the room bounds without overlaps.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'You are a precision spatial interior architect. Output strictly valid JSON matching the schema. Coordinates x and z are in meters centered at (0,0). Never place items outside room boundaries.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            layoutRationale: { type: Type.STRING },
            circulationSummary: { type: Type.STRING },
            budgetStrategy: { type: Type.STRING },
            recommendedFinishes: {
              type: Type.OBJECT,
              properties: {
                wallColor: { type: Type.STRING },
                floorMaterial: { type: Type.STRING },
                lightingPreset: { type: Type.STRING },
              },
              required: ['wallColor', 'floorMaterial', 'lightingPreset'],
            },
            colorPalette: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  hex: { type: Type.STRING },
                  role: { type: Type.STRING },
                },
                required: ['name', 'hex', 'role'],
              },
            },
            placements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  catalogueId: { type: Type.STRING },
                  x: { type: Type.NUMBER },
                  z: { type: Type.NUMBER },
                  rotationDeg: { type: Type.NUMBER },
                  materialFinish: { type: Type.STRING },
                  placementReason: { type: Type.STRING },
                },
                required: ['catalogueId', 'x', 'z', 'rotationDeg', 'placementReason'],
              },
            },
          },
          required: [
            'layoutRationale',
            'circulationSummary',
            'budgetStrategy',
            'recommendedFinishes',
            'colorPalette',
            'placements',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    const validItems: PlacedItem[] = [];
    for (const p of parsed.placements || []) {
      const cat = catalogue.find((c) => c.id === p.catalogueId);
      if (!cat) continue;
      const finish = cat.materialOptions.includes(p.materialFinish)
        ? p.materialFinish
        : cat.defaultFinish;
      validItems.push(
        buildPlacedItem(
          cat,
          Number(p.x) || 0,
          Number(p.z) || 0,
          Number(p.rotationDeg) || 0,
          dimensions,
          finish,
          p.placementReason
        )
      );
    }

    if (validItems.length === 0) {
      throw new Error('AI returned no valid catalogue placements.');
    }

    const floorOptions = ['white_oak', 'smoked_walnut', 'honed_travertine', 'microcement'];
    const lightOptions = ['daylight', 'golden_hour', 'evening_warm'];
    const recFinishes: RoomFinishes = {
      wallColor:
        typeof parsed.recommendedFinishes?.wallColor === 'string' &&
        /^#[0-9A-Fa-f]{6}$/.test(parsed.recommendedFinishes.wallColor)
          ? parsed.recommendedFinishes.wallColor
          : fallback.finishes.wallColor,
      floorMaterial: floorOptions.includes(parsed.recommendedFinishes?.floorMaterial)
        ? parsed.recommendedFinishes.floorMaterial
        : fallback.finishes.floorMaterial,
      lightingPreset: lightOptions.includes(parsed.recommendedFinishes?.lightingPreset)
        ? parsed.recommendedFinishes.lightingPreset
        : fallback.finishes.lightingPreset,
      lampIntensity: 1.15,
    };

    return {
      mode: 'gemini',
      layoutRationale: parsed.layoutRationale || fallback.layoutRationale,
      circulationSummary: parsed.circulationSummary || fallback.circulationSummary,
      budgetStrategy: parsed.budgetStrategy || fallback.budgetStrategy,
      colorPalette:
        Array.isArray(parsed.colorPalette) && parsed.colorPalette.length > 0
          ? parsed.colorPalette.slice(0, 4)
          : defaultPalette,
      recommendedFinishes: recFinishes,
      items: validItems,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini request failed';
    return {
      mode: 'deterministic-demo',
      warning: `Live AI unavailable (${message}). Generated via deterministic spatial solver.`,
      layoutRationale: fallback.layoutRationale,
      circulationSummary: fallback.circulationSummary,
      budgetStrategy: fallback.budgetStrategy,
      colorPalette: defaultPalette,
      recommendedFinishes: fallback.finishes,
      items: fallback.items,
    };
  }
}

export async function runDesignAgent(params: {
  instruction: string;
  project: {
    name: string;
    roomType: RoomType;
    stylePreference: StylePreference;
    budgetUsd: number;
    dimensions: RoomDimensions;
    constraints: RoomConstraints;
    finishes: RoomFinishes;
    items: PlacedItem[];
  };
  catalogue: CatalogueItem[];
}): Promise<AgentProposalResponse> {
  const { instruction, project, catalogue } = params;
  const budget = calculateBudgetBreakdown(project, catalogue);

  const ai = getGeminiClient();
  if (!ai) {
    return buildDeterministicAgentProposal(instruction, project, catalogue, budget);
  }

  try {
    const prompt = `User Instruction: "${instruction}"

Current Room Project:
- Name: ${project.name} (${project.roomType}, ${project.stylePreference})
- Dimensions: ${project.dimensions.width}m × ${project.dimensions.depth}m × ${project.dimensions.height}m
- Finishes: wall=${project.finishes.wallColor}, floor=${project.finishes.floorMaterial}, lighting=${project.finishes.lightingPreset}
- Budget Summary: Target=$${project.budgetUsd}, Estimated Total=$${budget.totalEstimated}, Remaining=$${budget.remainingBudget} (Furniture=$${budget.furnitureSubtotal}, Materials=$${budget.materialsSubtotal}, Install=$${budget.installationEstimate})

Currently Placed Items:
${JSON.stringify(
  project.items.map((i) => ({
    targetItemId: i.id,
    catalogueId: i.catalogueId,
    name: i.name,
    archetype: i.archetype,
    x: i.x,
    z: i.z,
    rotationDeg: Math.round((i.rotationY * 180) / Math.PI),
    materialFinish: i.materialFinish,
    unitPrice: i.unitPrice,
  }))
)}

Available Catalogue:
${JSON.stringify(
  catalogue.map((c) => ({
    catalogueId: c.id,
    name: c.name,
    archetype: c.archetype,
    priceUsd: c.priceUsd,
    materials: c.materialOptions,
  }))
)}

Propose validated scene actions, detect any budget conflicts, suggest alternative materials or catalogue swaps if helpful, and explain why.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'You are the SPACE-GENIUS AI Design Agent. Always return structured JSON matching the schema. Only reference existing targetItemId values from Currently Placed Items and valid catalogueId values from Available Catalogue. Always set requiresConfirmation=true whenever proposedActions is non-empty.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            budgetAlerts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            colorPalette: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  hex: { type: Type.STRING },
                  role: { type: Type.STRING },
                },
                required: ['name', 'hex', 'role'],
              },
            },
            proposedActions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: {
                    type: Type.STRING,
                    description:
                      'One of: add_item, move_item, rotate_item, remove_item, replace_item, update_finishes',
                  },
                  summary: { type: Type.STRING },
                  targetItemId: { type: Type.STRING },
                  catalogueId: { type: Type.STRING },
                  x: { type: Type.NUMBER },
                  z: { type: Type.NUMBER },
                  rotationDeg: { type: Type.NUMBER },
                  materialFinish: { type: Type.STRING },
                  wallColor: { type: Type.STRING },
                  floorMaterial: { type: Type.STRING },
                  lightingPreset: { type: Type.STRING },
                },
                required: ['type', 'summary'],
              },
            },
          },
          required: ['reply', 'budgetAlerts', 'proposedActions'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    const validActions = sanitizeProposedActions(
      parsed.proposedActions || [],
      project.items,
      project.dimensions,
      catalogue
    );

    return {
      mode: 'gemini',
      reply: parsed.reply || 'Reviewed your room configuration and prepared a structured design update.',
      budgetAlerts: Array.isArray(parsed.budgetAlerts) ? parsed.budgetAlerts : [],
      colorPalette: Array.isArray(parsed.colorPalette) && parsed.colorPalette.length > 0 ? parsed.colorPalette : undefined,
      proposedActions: validActions,
      requiresConfirmation: validActions.length > 0,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini request failed';
    const fallback = buildDeterministicAgentProposal(instruction, project, catalogue, budget);
    return {
      ...fallback,
      warning: `Live AI unavailable (${message}). Showing deterministic design assistant proposal.`,
    };
  }
}

function sanitizeProposedActions(
  rawActions: any[],
  currentItems: PlacedItem[],
  dimensions: RoomDimensions,
  catalogue: CatalogueItem[]
): ProposedSceneAction[] {
  const allowedTypes = new Set([
    'add_item',
    'move_item',
    'rotate_item',
    'remove_item',
    'replace_item',
    'update_finishes',
  ]);
  const valid: ProposedSceneAction[] = [];

  for (const act of rawActions) {
    if (!act || !allowedTypes.has(act.type)) continue;
    if (act.type === 'add_item') {
      const cat = catalogue.find((c) => c.id === act.catalogueId);
      if (!cat) continue;
      const clamped = clampItemToRoom(Number(act.x) || 0, Number(act.z) || 0, cat.width, cat.depth, 0, dimensions);
      valid.push({
        type: 'add_item',
        summary: act.summary || `Add ${cat.name}`,
        catalogueId: cat.id,
        x: clamped.x,
        z: clamped.z,
        rotationDeg: Number(act.rotationDeg) || 0,
        materialFinish: cat.materialOptions.includes(act.materialFinish)
          ? act.materialFinish
          : cat.defaultFinish,
      });
    } else if (act.type === 'replace_item') {
      const target = currentItems.find((i) => i.id === act.targetItemId);
      const cat = catalogue.find((c) => c.id === act.catalogueId);
      if (!target || !cat) continue;
      valid.push({
        type: 'replace_item',
        summary: act.summary || `Replace ${target.name} with ${cat.name}`,
        targetItemId: target.id,
        catalogueId: cat.id,
        materialFinish: cat.materialOptions.includes(act.materialFinish)
          ? act.materialFinish
          : cat.defaultFinish,
      });
    } else if (act.type === 'move_item' || act.type === 'rotate_item' || act.type === 'remove_item') {
      const target = currentItems.find((i) => i.id === act.targetItemId);
      if (!target) continue;
      valid.push({
        type: act.type,
        summary: act.summary || `Update ${target.name}`,
        targetItemId: target.id,
        x: typeof act.x === 'number' ? act.x : target.x,
        z: typeof act.z === 'number' ? act.z : target.z,
        rotationDeg: typeof act.rotationDeg === 'number' ? act.rotationDeg : undefined,
        materialFinish: act.materialFinish,
      });
    } else if (act.type === 'update_finishes') {
      valid.push({
        type: 'update_finishes',
        summary: act.summary || 'Update room material & lighting finishes',
        wallColor: act.wallColor,
        floorMaterial: act.floorMaterial,
        lightingPreset: act.lightingPreset,
      });
    }
  }
  return valid;
}

function buildDeterministicAgentProposal(
  instruction: string,
  project: {
    budgetUsd: number;
    dimensions: RoomDimensions;
    items: PlacedItem[];
  },
  catalogue: CatalogueItem[],
  budget: ReturnType<typeof calculateBudgetBreakdown>
): AgentProposalResponse {
  const lower = instruction.toLowerCase();
  const proposedActions: ProposedSceneAction[] = [];
  const budgetAlerts: string[] = [];

  if (budget.isOverBudget) {
    budgetAlerts.push(
      `Current total ($${budget.totalEstimated.toLocaleString()}) exceeds your $${project.budgetUsd.toLocaleString()} budget by $${Math.abs(budget.remainingBudget).toLocaleString()}.`
    );
  }

  if (lower.includes('budget') || lower.includes('cheaper') || lower.includes('cost') || lower.includes('save')) {
    for (const alt of budget.alternatives.slice(0, 2)) {
      proposedActions.push({
        type: 'replace_item',
        summary: `Swap ${alt.currentName} ($${alt.currentPrice}) for ${alt.alternativeItem.name} ($${alt.alternativeItem.priceUsd}) — saves $${alt.savingsUsd}`,
        targetItemId: alt.placedItemId,
        catalogueId: alt.alternativeItem.id,
        materialFinish: alt.alternativeItem.defaultFinish,
      });
    }
  }

  if (lower.includes('evening') || lower.includes('warm') || lower.includes('golden')) {
    proposedActions.push({
      type: 'update_finishes',
      summary: 'Switch room lighting to warm evening ambience and warm limewash wall tone',
      lightingPreset: lower.includes('evening') ? 'evening_warm' : 'golden_hour',
      wallColor: '#F1ECE2',
    });
  } else if (lower.includes('travertine') || lower.includes('walnut') || lower.includes('oak')) {
    proposedActions.push({
      type: 'update_finishes',
      summary: `Update architectural flooring to ${lower.includes('travertine') ? 'Honed Travertine' : lower.includes('walnut') ? 'Smoked Walnut' : 'European White Oak'}`,
      floorMaterial: lower.includes('travertine')
        ? 'honed_travertine'
        : lower.includes('walnut')
        ? 'smoked_walnut'
        : 'white_oak',
    });
  }

  if (lower.includes('plant') || lower.includes('greenery')) {
    const plant = catalogue.find((c) => c.archetype === 'plant');
    if (plant) {
      proposedActions.push({
        type: 'add_item',
        summary: `Add ${plant.name} near perimeter daylight corner`,
        catalogueId: plant.id,
        x: project.dimensions.width / 2 - 0.55,
        z: -project.dimensions.depth / 2 + 0.55,
        rotationDeg: 0,
        materialFinish: plant.defaultFinish,
      });
    }
  }

  if (lower.includes('desk') || lower.includes('work')) {
    const desk = catalogue.find((c) => c.archetype === 'desk');
    if (desk) {
      proposedActions.push({
        type: 'add_item',
        summary: `Add ${desk.name} along rear perimeter`,
        catalogueId: desk.id,
        x: project.dimensions.width / 2 - 0.9,
        z: project.dimensions.depth / 2 - 0.6,
        rotationDeg: 180,
        materialFinish: desk.defaultFinish,
      });
    }
  }

  if (proposedActions.length === 0 && budget.alternatives.length > 0) {
    const topAlt = budget.alternatives[0];
    proposedActions.push({
      type: 'replace_item',
      summary: `Optimize material cost: swap ${topAlt.currentName} for ${topAlt.alternativeItem.name} (-$${topAlt.savingsUsd})`,
      targetItemId: topAlt.placedItemId,
      catalogueId: topAlt.alternativeItem.id,
    });
  }

  return {
    mode: 'deterministic-demo',
    warning: 'Running in deterministic design-assistant demo mode (live Gemini API key not detected).',
    reply:
      proposedActions.length > 0
        ? `Prepared ${proposedActions.length} validated scene modification(s) based on your brief. Review the proposed changes below and confirm to apply them to the 3D viewport.`
        : `Analyzed your current ${project.items.length}-piece layout. Total estimated cost is $${budget.totalEstimated.toLocaleString()} against your $${project.budgetUsd.toLocaleString()} target.`,
    budgetAlerts,
    colorPalette: [
      { name: 'Warm Ivory', hex: '#F3EFE6', role: 'Primary Wall' },
      { name: 'Muted Sage', hex: '#4C6654', role: 'Textile Accent' },
      { name: 'Honed Travertine', hex: '#DDD4C4', role: 'Stone Plane' },
      { name: 'Deep Charcoal', hex: '#1E1F1C', role: 'Architectural Trim' },
    ],
    proposedActions,
    requiresConfirmation: proposedActions.length > 0,
  };
}
