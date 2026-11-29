import { useRef, useState } from 'react';
import { Maximize2, RotateCw } from 'lucide-react';
import type { PlacedItem, RoomConstraints, RoomDimensions } from '../../types/design.ts';
import { clampItemToRoom, FINISH_HEX, getDoorClearanceZone } from '../../lib/spatial.ts';

interface FloorPlan2DProps {
  dimensions: RoomDimensions;
  constraints: RoomConstraints;
  items: PlacedItem[];
  selectedItemId: string | null;
  collidingItemIds: Set<string>;
  onSelectItem: (id: string | null) => void;
  onMoveItem: (id: string, x: number, z: number) => void;
  onMoveCommit: () => void;
  onRotateSelected: (deltaDeg: number) => void;
  onSwitchTo3D: () => void;
}

export function FloorPlan2D({
  dimensions,
  constraints,
  items,
  selectedItemId,
  collidingItemIds,
  onSelectItem,
  onMoveItem,
  onMoveCommit,
  onRotateSelected,
  onSwitchTo3D,
}: FloorPlan2DProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOffset = useRef({ x: 0, z: 0 });

  const pxPerMeter = 88;
  const pad = 64;
  const roomW = dimensions.width * pxPerMeter;
  const roomD = dimensions.depth * pxPerMeter;
  const svgW = roomW + pad * 2;
  const svgH = roomD + pad * 2;

  const toSvgX = (x: number) => pad + (x + dimensions.width / 2) * pxPerMeter;
  const toSvgY = (z: number) => pad + (z + dimensions.depth / 2) * pxPerMeter;

  const pointerToWorld = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, z: 0 };
    const rect = svg.getBoundingClientRect();
    const viewX = ((clientX - rect.left) / rect.width) * svgW;
    const viewY = ((clientY - rect.top) / rect.height) * svgH;
    return {
      x: (viewX - pad) / pxPerMeter - dimensions.width / 2,
      z: (viewY - pad) / pxPerMeter - dimensions.depth / 2,
    };
  };

  const doorZone = getDoorClearanceZone(dimensions, constraints.doorWall);
  const dzX = toSvgX(doorZone.minX);
  const dzY = toSvgY(doorZone.minZ);
  const dzW = (doorZone.maxX - doorZone.minX) * pxPerMeter;
  const dzH = (doorZone.maxZ - doorZone.minZ) * pxPerMeter;

  // Sort rugs under furniture
  const sortedItems = [...items].sort((a, b) => (a.archetype === 'rug' ? -1 : b.archetype === 'rug' ? 1 : 0));

  return (
    <div className="relative w-full h-full bg-[#F2EFE8] flex flex-col items-center justify-center p-4 overflow-auto">
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-4 pointer-events-none">
        <div className="pointer-events-auto bg-white border border-[#DED8CE] rounded-lg px-3 py-1.5 text-xs text-[#1E1F1C] flex items-center gap-2">
          <span className="font-semibold">2D Architectural Floor Plan</span>
          <span aria-hidden="true" className="text-[#7C7A72]">·</span>
          <span className="font-mono tabular-nums text-[#5B5A55]">
            {dimensions.width.toFixed(2)}m × {dimensions.depth.toFixed(2)}m ({(dimensions.width * dimensions.depth).toFixed(1)}m²)
          </span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          {selectedItemId && (
            <button
              type="button"
              onClick={() => onRotateSelected(45)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#DED8CE] text-xs font-medium text-[#1E1F1C] hover:bg-[#EAE5DC]"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Rotate +45°
            </button>
          )}
          <button
            type="button"
            onClick={onSwitchTo3D}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4C6654] text-white text-xs font-medium hover:bg-[#3B5142]"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Return to 3D Studio
          </button>
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="max-w-full max-h-[calc(100%-3rem)] drop-shadow-sm select-none touch-none"
        onPointerMove={(e) => {
          if (!draggingId) return;
          const item = items.find((i) => i.id === draggingId);
          if (!item) return;
          const world = pointerToWorld(e.clientX, e.clientY);
          const clamped = clampItemToRoom(
            world.x + dragOffset.current.x,
            world.z + dragOffset.current.z,
            item.width,
            item.depth,
            item.rotationY,
            dimensions
          );
          onMoveItem(draggingId, clamped.x, clamped.z);
        }}
        onPointerUp={() => {
          if (draggingId) {
            setDraggingId(null);
            onMoveCommit();
          }
        }}
        onClick={(e) => {
          if (e.target === svgRef.current) onSelectItem(null);
        }}
      >
        <defs>
          <pattern id="cad-grid" width={pxPerMeter / 2} height={pxPerMeter / 2} patternUnits="userSpaceOnUse">
            <path
              d={`M ${pxPerMeter / 2} 0 L 0 0 0 ${pxPerMeter / 2}`}
              fill="none"
              stroke="#DDD7CC"
              strokeWidth="0.75"
            />
          </pattern>
        </defs>

        {/* Room Interior Slab */}
        <rect x={pad} y={pad} width={roomW} height={roomD} fill="#FFFFFF" stroke="#1E1F1C" strokeWidth="4" />
        <rect x={pad} y={pad} width={roomW} height={roomD} fill="url(#cad-grid)" />

        {/* Architectural Dimension Callouts */}
        <g fill="#5B5A55" fontSize="12" fontFamily="JetBrains Mono, monospace">
          <line x1={pad} y1={pad - 24} x2={pad + roomW} y2={pad - 24} stroke="#9E9A90" strokeWidth="1" />
          <text x={pad + roomW / 2} y={pad - 32} textAnchor="middle">
            {dimensions.width.toFixed(2)} m
          </text>
          <line x1={pad - 24} y1={pad} x2={pad - 24} y2={pad + roomD} stroke="#9E9A90" strokeWidth="1" />
          <text
            x={pad - 34}
            y={pad + roomD / 2}
            textAnchor="middle"
            transform={`rotate(-90 ${pad - 34} ${pad + roomD / 2})`}
          >
            {dimensions.depth.toFixed(2)} m
          </text>
        </g>

        {/* Window Span Marker */}
        {constraints.windowWall === 'west' && (
          <rect x={pad - 4} y={pad + roomD * 0.25} width={8} height={roomD * 0.5} fill="#89A9B5" />
        )}
        {constraints.windowWall === 'north' && (
          <rect x={pad + roomW * 0.25} y={pad - 4} width={roomW * 0.5} height={8} fill="#89A9B5" />
        )}
        {constraints.windowWall === 'east' && (
          <rect x={pad + roomW - 4} y={pad + roomD * 0.25} width={8} height={roomD * 0.5} fill="#89A9B5" />
        )}
        {constraints.windowWall === 'south' && (
          <rect x={pad + roomW * 0.25} y={pad + roomD - 4} width={roomW * 0.5} height={8} fill="#89A9B5" />
        )}

        {/* Door Swing Clearance Zone */}
        <rect
          x={dzX}
          y={dzY}
          width={dzW}
          height={dzH}
          fill="#4C6654"
          fillOpacity="0.12"
          stroke="#4C6654"
          strokeDasharray="5 4"
          strokeWidth="1.5"
        />
        <text x={dzX + dzW / 2} y={dzY + dzH / 2 + 4} textAnchor="middle" fontSize="10" fill="#4C6654">
          Door Swing (1.0m)
        </text>

        {/* Furniture Footprints */}
        {sortedItems.map((item) => {
          const cx = toSvgX(item.x);
          const cy = toSvgY(item.z);
          const wPx = item.width * pxPerMeter;
          const dPx = item.depth * pxPerMeter;
          const deg = -(item.rotationY * 180) / Math.PI;
          const isSelected = item.id === selectedItemId;
          const isColliding = collidingItemIds.has(item.id);
          const fillHex = FINISH_HEX[item.materialFinish] || '#D7D1C5';

          return (
            <g
              key={item.id}
              transform={`translate(${cx}, ${cy}) rotate(${deg})`}
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelectItem(item.id);
                const world = pointerToWorld(e.clientX, e.clientY);
                dragOffset.current = { x: item.x - world.x, z: item.z - world.z };
                setDraggingId(item.id);
              }}
            >
              <rect
                x={-wPx / 2}
                y={-dPx / 2}
                width={wPx}
                height={dPx}
                rx={4}
                fill={fillHex}
                fillOpacity={item.archetype === 'rug' ? 0.38 : 0.88}
                stroke={isColliding ? '#B91C1C' : isSelected ? '#4C6654' : '#3E3F3B'}
                strokeWidth={isSelected || isColliding ? 2.5 : 1.2}
                strokeDasharray={item.archetype === 'pendant_light' ? '4 3' : undefined}
              />
              {/* Front orientation notch */}
              {item.archetype !== 'rug' && item.archetype !== 'pendant_light' && (
                <line x1={-wPx * 0.25} y1={dPx / 2 - 4} x2={wPx * 0.25} y2={dPx / 2 - 4} stroke="#1E1F1C" strokeWidth="1.5" />
              )}
              <text
                x={0}
                y={-2}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="#1E1F1C"
                pointerEvents="none"
              >
                {item.name.split(' ').slice(0, 2).join(' ')}
              </text>
              <text
                x={0}
                y={10}
                textAnchor="middle"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                fill="#5B5A55"
                pointerEvents="none"
              >
                {item.width.toFixed(1)}×{item.depth.toFixed(1)}m
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
