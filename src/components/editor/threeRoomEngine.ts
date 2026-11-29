import * as THREE from 'three';
import type { FloorMaterial, MaterialFinish, PlacedItem } from '../../types/design.ts';
import { FINISH_HEX } from '../../lib/spatial.ts';

export function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

const textureCache = new Map<string, THREE.CanvasTexture>();

export function getFloorTexture(material: FloorMaterial, maxAnisotropy: number): THREE.CanvasTexture {
  const key = `floor_${material}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (material === 'white_oak' || material === 'smoked_walnut') {
    const isOak = material === 'white_oak';
    ctx.fillStyle = isOak ? '#CBB18D' : '#6E5038';
    ctx.fillRect(0, 0, 512, 512);

    const plankRows = 8;
    const plankH = 512 / plankRows;
    for (let r = 0; r < plankRows; r++) {
      const y = r * plankH;
      const offset = (r % 2) * 128;
      for (let c = -1; c < 3; c++) {
        const x = c * 256 + offset;
        const shade = ((r * 7 + c * 13) % 14) - 7;
        const baseR = (isOak ? 203 : 110) + shade;
        const baseG = (isOak ? 177 : 80) + shade;
        const baseB = (isOak ? 141 : 56) + shade;
        ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
        ctx.fillRect(x + 1, y + 1, 254, plankH - 2);

        // Wood grain lines
        ctx.strokeStyle = isOak ? 'rgba(130, 98, 60, 0.14)' : 'rgba(42, 28, 18, 0.22)';
        ctx.lineWidth = 1;
        for (let g = 0; g < 7; g++) {
          ctx.beginPath();
          const gy = y + 6 + g * ((plankH - 12) / 7);
          ctx.moveTo(x + 2, gy);
          ctx.bezierCurveTo(x + 80, gy + ((g % 2) * 3 - 1.5), x + 170, gy - 1.5, x + 254, gy);
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(40, 32, 22, 0.18)';
      ctx.fillRect(0, y, 512, 1.5);
    }
  } else if (material === 'honed_travertine') {
    ctx.fillStyle = '#DDD4C4';
    ctx.fillRect(0, 0, 512, 512);
    const tileSize = 256;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const x = c * tileSize;
        const y = r * tileSize;
        const delta = (r + c) % 2 === 0 ? 3 : -3;
        ctx.fillStyle = `rgb(${221 + delta},${212 + delta},${196 + delta})`;
        ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
        // Subtle mineral veins
        ctx.strokeStyle = 'rgba(165, 152, 132, 0.22)';
        ctx.lineWidth = 2;
        for (let v = 0; v < 5; v++) {
          ctx.beginPath();
          ctx.moveTo(x + 10, y + 32 + v * 46);
          ctx.bezierCurveTo(x + 90, y + 24 + v * 46, x + 170, y + 40 + v * 46, x + tileSize - 10, y + 30 + v * 46);
          ctx.stroke();
        }
      }
    }
    ctx.fillStyle = 'rgba(130, 120, 108, 0.25)';
    ctx.fillRect(0, 255, 512, 2);
    ctx.fillRect(255, 0, 2, 512);
  } else {
    // microcement
    ctx.fillStyle = '#CAC6BE';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1800; i++) {
      const rx = (i * 73) % 512;
      const ry = (i * 139) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(70,68,64,0.06)';
      ctx.fillRect(rx, ry, 4, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  textureCache.set(key, tex);
  return tex;
}

export function getFabricTexture(hexColor: string, maxAnisotropy: number): THREE.CanvasTexture {
  const key = `fab_${hexColor}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, 0, 2, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAnisotropy;
  textureCache.set(key, tex);
  return tex;
}

function resolveFinishColor(finish: MaterialFinish): string {
  return FINISH_HEX[finish] || '#D7D1C5';
}

function makeTimberMaterial(finish: MaterialFinish): THREE.MeshStandardMaterial {
  const isWalnut = finish === 'Smoked Walnut';
  const isCharcoal = finish === 'Charcoal Wool';
  const color = isWalnut ? '#6F5038' : isCharcoal ? '#373936' : '#C8AC85';
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.56,
    metalness: 0.04,
  });
}

function makeFabricMaterial(finish: MaterialFinish, maxAniso: number): THREE.MeshStandardMaterial {
  const hex = resolveFinishColor(finish);
  return new THREE.MeshStandardMaterial({
    color: hex,
    map: getFabricTexture(hex, maxAniso),
    roughness: 0.9,
    metalness: 0.0,
  });
}

function makeMetalMaterial(finish: MaterialFinish): THREE.MeshStandardMaterial {
  const isBrass = finish === 'Brushed Brass';
  return new THREE.MeshStandardMaterial({
    color: isBrass ? '#C3A368' : '#323431',
    roughness: isBrass ? 0.28 : 0.38,
    metalness: 0.88,
  });
}

function makeStoneMaterial(finish: MaterialFinish): THREE.MeshStandardMaterial {
  const isTravertine = finish === 'Honed Travertine';
  return new THREE.MeshStandardMaterial({
    color: isTravertine ? '#DFD6C7' : resolveFinishColor(finish),
    roughness: isTravertine ? 0.48 : 0.58,
    metalness: 0.04,
  });
}

/**
 * Builds a composite 3-12 part procedural furniture THREE.Group pivoted at bottom-center (y = 0).
 */
export function buildFurnitureGroup(
  item: PlacedItem,
  options: {
    selected: boolean;
    colliding: boolean;
    lampIntensity: number;
    maxAnisotropy: number;
    castShadow: boolean;
  }
): THREE.Group {
  const { selected, colliding, lampIntensity, maxAnisotropy, castShadow } = options;
  const group = new THREE.Group();
  group.name = item.id;
  group.userData.placedItemId = item.id;

  const w = item.width;
  const d = item.depth;
  const h = item.height;
  const finish = item.materialFinish;

  const fabricMat = makeFabricMaterial(finish, maxAnisotropy);
  const timberMat = makeTimberMaterial(finish);
  const oakMat = makeTimberMaterial('White Oak');
  const metalMat = makeMetalMaterial(finish);
  const stoneMat = makeStoneMaterial(finish);

  const addPart = (mesh: THREE.Mesh, shadow = castShadow) => {
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.userData.placedItemId = item.id;
    group.add(mesh);
    return mesh;
  };

  switch (item.archetype) {
    case 'sofa': {
      // Plinth & 4 recessed legs
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.09, d - 0.08), oakMat);
      plinth.position.y = 0.12;
      addPart(plinth);
      const legGeo = new THREE.CylinderGeometry(0.025, 0.02, 0.08, 12);
      [
        [-w / 2 + 0.14, -d / 2 + 0.14],
        [w / 2 - 0.14, -d / 2 + 0.14],
        [-w / 2 + 0.14, d / 2 - 0.14],
        [w / 2 - 0.14, d / 2 - 0.14],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, timberMat);
        leg.position.set(lx, 0.04, lz);
        addPart(leg);
      });
      // Seat deck + 3 cushions
      const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), fabricMat);
      deck.position.y = 0.22;
      addPart(deck);
      const cushionW = (w - 0.34) / 3;
      for (let i = 0; i < 3; i++) {
        const cushion = new THREE.Mesh(
          new THREE.BoxGeometry(cushionW - 0.02, 0.14, d - 0.22),
          fabricMat
        );
        cushion.position.set(-w / 2 + 0.17 + cushionW * (i + 0.5), 0.35, 0.06);
        addPart(cushion);
      }
      // Backrest & two sculpted armrests
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.22, 0.19), fabricMat);
      backrest.position.set(0, 0.22 + (h - 0.22) / 2, -d / 2 + 0.095);
      addPart(backrest);
      [-1, 1].forEach((side) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, d - 0.04), fabricMat);
        arm.position.set(side * (w / 2 - 0.08), 0.42, 0);
        addPart(arm);
        const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.11), makeFabricMaterial('Muted Sage', maxAnisotropy));
        pillow.position.set(side * (w / 2 - 0.28), 0.52, -d / 2 + 0.28);
        pillow.rotation.z = side * -0.15;
        addPart(pillow);
      });
      break;
    }

    case 'lounge_chair': {
      // Sculpted timber frame + 4 splayed legs
      const legGeo = new THREE.CylinderGeometry(0.022, 0.016, 0.34, 12);
      [
        [-w / 2 + 0.09, -d / 2 + 0.09],
        [w / 2 - 0.09, -d / 2 + 0.09],
        [-w / 2 + 0.09, d / 2 - 0.09],
        [w / 2 - 0.09, d / 2 - 0.09],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, oakMat);
        leg.position.set(lx, 0.17, lz);
        addPart(leg);
      });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.14, d - 0.12), fabricMat);
      seat.position.set(0, 0.35, 0.03);
      addPart(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.36, 0.13), fabricMat);
      back.position.set(0, 0.56, -d / 2 + 0.13);
      back.rotation.x = -0.16;
      addPart(back);
      [-1, 1].forEach((side) => {
        const armRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, d - 0.14), oakMat);
        armRail.position.set(side * (w / 2 - 0.04), 0.52, 0);
        addPart(armRail);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 10), oakMat);
        post.position.set(side * (w / 2 - 0.04), 0.42, d / 2 - 0.12);
        addPart(post);
      });
      break;
    }

    case 'coffee_table': {
      const isTravertine = finish === 'Honed Travertine';
      const topMat = isTravertine ? stoneMat : timberMat;
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), topMat);
      top.position.y = h - 0.03;
      addPart(top);
      if (isTravertine) {
        // Architectural twin stone plinth columns
        [-w * 0.26, w * 0.26].forEach((px) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, h - 0.06, 20), stoneMat);
          col.position.set(px, (h - 0.06) / 2, 0);
          addPart(col);
        });
      } else {
        // Slatted timber table with lower magazine shelf
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, 0.025, d - 0.16), timberMat);
        shelf.position.y = 0.12;
        addPart(shelf);
        const legGeo = new THREE.CylinderGeometry(0.024, 0.018, h - 0.05, 12);
        [
          [-w / 2 + 0.08, -d / 2 + 0.08],
          [w / 2 - 0.08, -d / 2 + 0.08],
          [-w / 2 + 0.08, d / 2 - 0.08],
          [w / 2 - 0.08, d / 2 - 0.08],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(legGeo, timberMat);
          leg.position.set(lx, (h - 0.05) / 2, lz);
          addPart(leg);
        });
      }
      // Sculptural ceramic tray accent
      const tray = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.12, 0.035, 18),
        makeStoneMaterial('Muted Sage')
      );
      tray.position.set(0.12, h + 0.018, 0.02);
      addPart(tray);
      break;
    }

    case 'dining_table': {
      const topMat = finish === 'Honed Travertine' ? stoneMat : timberMat;
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), topMat);
      top.position.y = h - 0.025;
      addPart(top);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(w - 0.28, 0.06, d - 0.26), timberMat);
      apron.position.y = h - 0.08;
      addPart(apron);
      // Architectural trestle pedestals
      [-w * 0.34, w * 0.34].forEach((tx) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, h - 0.08, d * 0.56), timberMat);
        pillar.position.set(tx, (h - 0.08) / 2, 0);
        addPart(pillar);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, d * 0.72), timberMat);
        foot.position.set(tx, 0.02, 0);
        addPart(foot);
      });
      // Centerpiece vessel
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.08, 0.09, 20),
        makeStoneMaterial('Honed Travertine')
      );
      bowl.position.set(0, h + 0.045, 0);
      addPart(bowl);
      break;
    }

    case 'dining_chair':
    case 'office_chair': {
      const legGeo = new THREE.CylinderGeometry(0.018, 0.014, 0.44, 10);
      [
        [-w / 2 + 0.06, -d / 2 + 0.06],
        [w / 2 - 0.06, -d / 2 + 0.06],
        [-w / 2 + 0.06, d / 2 - 0.06],
        [w / 2 - 0.06, d / 2 - 0.06],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(
          legGeo,
          item.archetype === 'office_chair' ? metalMat : oakMat
        );
        leg.position.set(lx, 0.22, lz);
        addPart(leg);
      });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.06, d - 0.04), fabricMat);
      seat.position.y = 0.46;
      addPart(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, h - 0.48, 0.07), fabricMat);
      back.position.set(0, 0.48 + (h - 0.48) / 2, -d / 2 + 0.05);
      addPart(back);
      break;
    }

    case 'credenza': {
      const carcass = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.16, d), timberMat);
      carcass.position.y = 0.16 + (h - 0.16) / 2;
      addPart(carcass);
      // 4 slatted door fronts + brass pulls
      const doorCount = 4;
      const doorW = (w - 0.08) / doorCount;
      for (let i = 0; i < doorCount; i++) {
        const door = new THREE.Mesh(
          new THREE.BoxGeometry(doorW - 0.015, h - 0.22, 0.025),
          timberMat
        );
        const dx = -w / 2 + 0.04 + doorW * (i + 0.5);
        door.position.set(dx, 0.16 + (h - 0.16) / 2, d / 2 + 0.01);
        addPart(door);
        const pull = new THREE.Mesh(
          new THREE.BoxGeometry(0.015, 0.09, 0.015),
          makeMetalMaterial('Brushed Brass')
        );
        pull.position.set(dx + (i % 2 === 0 ? doorW * 0.34 : -doorW * 0.34), 0.16 + (h - 0.16) / 2, d / 2 + 0.028);
        addPart(pull);
      }
      const legGeo = new THREE.CylinderGeometry(0.022, 0.015, 0.16, 10);
      [
        [-w / 2 + 0.1, -d / 2 + 0.08],
        [w / 2 - 0.1, -d / 2 + 0.08],
        [-w / 2 + 0.1, d / 2 - 0.08],
        [w / 2 - 0.1, d / 2 - 0.08],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, metalMat);
        leg.position.set(lx, 0.08, lz);
        addPart(leg);
      });
      break;
    }

    case 'bookshelf': {
      const uprightGeo = new THREE.BoxGeometry(0.035, h, d);
      [-w / 2 + 0.02, 0, w / 2 - 0.02].forEach((ux) => {
        const upright = new THREE.Mesh(uprightGeo, metalMat);
        upright.position.set(ux, h / 2, 0);
        addPart(upright);
      });
      const shelfCount = 5;
      for (let s = 0; s < shelfCount; s++) {
        const sy = 0.14 + s * ((h - 0.22) / (shelfCount - 1));
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.03, d - 0.02), timberMat);
        shelf.position.y = sy;
        addPart(shelf);
        if (s > 0 && s < shelfCount - 1) {
          const bookBlock = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.24, 0.18),
            makeFabricMaterial(s % 2 === 0 ? 'Muted Sage' : 'Stone Linen', maxAnisotropy)
          );
          bookBlock.position.set(s % 2 === 0 ? -w * 0.24 : w * 0.22, sy + 0.135, 0);
          addPart(bookBlock);
        }
      }
      break;
    }

    case 'floor_lamp': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.05, 24), stoneMat);
      base.position.y = 0.025;
      addPart(base);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, h - 0.32, 12), metalMat);
      stem.position.y = (h - 0.32) / 2 + 0.04;
      addPart(stem);
      const shadeMat = new THREE.MeshStandardMaterial({
        color: '#F5EFE2',
        emissive: '#FFCF8B',
        emissiveIntensity: 0.45 * lampIntensity,
        roughness: 0.75,
        side: THREE.DoubleSide,
      });
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.28, 24, 1, true), shadeMat);
      shade.position.y = h - 0.16;
      addPart(shade);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.01, 24), shadeMat);
      cap.position.y = h - 0.02;
      addPart(cap);

      const lampGlow = new THREE.PointLight('#FFCF8E', 1.1 * lampIntensity, 4.5, 1.8);
      lampGlow.position.set(0, h - 0.18, 0);
      group.add(lampGlow);
      break;
    }

    case 'pendant_light': {
      const mountY = 2.15;
      const rodGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.75, 8);
      [-w * 0.28, w * 0.28].forEach((rx) => {
        const rod = new THREE.Mesh(rodGeo, metalMat);
        rod.position.set(rx, mountY + 0.37, 0);
        addPart(rod, false);
      });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.07), metalMat);
      bar.position.y = mountY;
      addPart(bar, false);
      const diffuser = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.08, 0.02, 0.05),
        new THREE.MeshStandardMaterial({
          color: '#FFF4DC',
          emissive: '#FFD394',
          emissiveIntensity: 0.85 * lampIntensity,
        })
      );
      diffuser.position.y = mountY - 0.03;
      addPart(diffuser, false);
      const pendantGlow = new THREE.PointLight('#FFD79A', 1.2 * lampIntensity, 5.0, 1.6);
      pendantGlow.position.set(0, mountY - 0.15, 0);
      group.add(pendantGlow);
      break;
    }

    case 'bed': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), oakMat);
      frame.position.y = 0.16;
      addPart(frame);
      const headboard = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h, 0.12), fabricMat);
      headboard.position.set(0, h / 2, -d / 2 + 0.06);
      addPart(headboard);
      const mattress = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.1, 0.24, d - 0.18),
        makeFabricMaterial('Ivory Boucle', maxAnisotropy)
      );
      mattress.position.set(0, 0.38, 0.04);
      addPart(mattress);
      const duvet = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.06, 0.07, d * 0.62),
        makeFabricMaterial('Muted Sage', maxAnisotropy)
      );
      duvet.position.set(0, 0.51, d * 0.17);
      addPart(duvet);
      [-w * 0.24, w * 0.24].forEach((px) => {
        const pillow = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.12, 0.38),
          makeFabricMaterial('Stone Linen', maxAnisotropy)
        );
        pillow.position.set(px, 0.54, -d / 2 + 0.36);
        addPart(pillow);
      });
      break;
    }

    case 'nightstand': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.14, d), timberMat);
      body.position.y = 0.14 + (h - 0.14) / 2;
      addPart(body);
      const drawer = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.16, 0.02), timberMat);
      drawer.position.set(0, h - 0.14, d / 2 + 0.01);
      addPart(drawer);
      const legGeo = new THREE.CylinderGeometry(0.018, 0.013, 0.14, 10);
      [
        [-w / 2 + 0.06, -d / 2 + 0.06],
        [w / 2 - 0.06, -d / 2 + 0.06],
        [-w / 2 + 0.06, d / 2 - 0.06],
        [w / 2 - 0.06, d / 2 - 0.06],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, oakMat);
        leg.position.set(lx, 0.07, lz);
        addPart(leg);
      });
      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.14, 14), stoneMat);
      lampBase.position.set(0, h + 0.07, 0);
      addPart(lampBase);
      break;
    }

    case 'desk': {
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, d), timberMat);
      top.position.y = h - 0.0225;
      addPart(top);
      const trough = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, 0.08, 0.12), timberMat);
      trough.position.set(0, h - 0.08, -d / 2 + 0.14);
      addPart(trough);
      const legGeo = new THREE.BoxGeometry(0.045, h - 0.045, 0.045);
      [
        [-w / 2 + 0.08, -d / 2 + 0.08],
        [w / 2 - 0.08, -d / 2 + 0.08],
        [-w / 2 + 0.08, d / 2 - 0.08],
        [w / 2 - 0.08, d / 2 - 0.08],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, metalMat);
        leg.position.set(lx, (h - 0.045) / 2, lz);
        addPart(leg);
      });
      break;
    }

    case 'rug': {
      const rugMat = new THREE.MeshStandardMaterial({
        color: resolveFinishColor(finish),
        map: getFabricTexture(resolveFinishColor(finish), maxAnisotropy),
        roughness: 0.96,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const rug = new THREE.Mesh(new THREE.BoxGeometry(w, 0.018, d), rugMat);
      rug.position.y = 0.012;
      addPart(rug, false);
      break;
    }

    case 'plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.38, 20), stoneMat);
      pot.position.y = 0.19;
      addPart(pot);
      const soil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.03, 18),
        new THREE.MeshStandardMaterial({ color: '#473B2E', roughness: 0.95 })
      );
      soil.position.y = 0.37;
      addPart(soil, false);
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.035, 0.72, 10),
        new THREE.MeshStandardMaterial({ color: '#6E5A46', roughness: 0.85 })
      );
      trunk.position.y = 0.72;
      addPart(trunk);
      const leafMat = new THREE.MeshStandardMaterial({ color: '#586F58', roughness: 0.78 });
      [
        [0, 1.25, 0, 0.24],
        [-0.14, 1.12, 0.1, 0.18],
        [0.15, 1.18, -0.08, 0.19],
        [0.05, 1.42, 0.06, 0.17],
      ].forEach(([cx, cy, cz, r]) => {
        const cluster = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
        cluster.position.set(cx, cy, cz);
        addPart(cluster);
      });
      break;
    }
  }

  // Selection or collision footprint indicator ring at floor level
  if (selected || colliding) {
    const color = colliding ? 0xb91c1c : 0x4c6654;
    const outlineGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.08, 0.02, d + 0.08));
    const outlineMat = new THREE.LineBasicMaterial({ color });
    const outline = new THREE.LineSegments(outlineGeo, outlineMat);
    outline.position.y = 0.028;
    group.add(outline);
  }

  group.position.set(item.x, 0, item.z);
  group.rotation.y = item.rotationY;
  return group;
}
