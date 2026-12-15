import * as THREE from 'three';
import {
  BASEMENT_DIMS,
  CROSSWALK_SPEC,
  EMERGENCY_ZONE_SPEC,
  LIFT_SHAFT_SPEC,
  generateParkingStalls,
} from './basementSpecs';

export interface BasementTextureBundle {
  soilStrataMap: THREE.CanvasTexture;
  soilStrataBump: THREE.CanvasTexture;
  topsoilMap: THREE.CanvasTexture;
  topsoilBump: THREE.CanvasTexture;
  concreteWallMap: THREE.CanvasTexture;
  concreteWallBump: THREE.CanvasTexture;
  concreteCleanMap: THREE.CanvasTexture;
  parkingFloorMap: THREE.CanvasTexture;
  parkingFloorBump: THREE.CanvasTexture;
  rampSlopeMap: THREE.CanvasTexture;
  rampSlopeBump: THREE.CanvasTexture;
  rampApronMap: THREE.CanvasTexture;
  sidewalkTileMap: THREE.CanvasTexture;
  hazardChevronMap: THREE.CanvasTexture;
  brushedSteelMap: THREE.CanvasTexture;
  exitSignMap: THREE.CanvasTexture;
  liftDisplayMap: THREE.CanvasTexture;
  dispose: () => void;
}

/** Deterministic PRNG so procedural textures are consistent across renders and GLB exports */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  options: {
    color?: boolean;
    repeatX?: number;
    repeatY?: number;
    wrap?: THREE.Wrapping;
  } = {}
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = options.color === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  const wrap = options.wrap ?? THREE.RepeatWrapping;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  if (options.repeatX !== undefined || options.repeatY !== undefined) {
    tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  }
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Geological stratified soil cross-section texture for the cutaway earth flanks.
 */
function buildSoilStrataTextures(anisotropy: number): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const W = 512;
  const H = 512;
  const [cColor, ctx] = makeCanvas(W, H);
  const [cBump, bctx] = makeCanvas(W, H);
  const rng = mulberry32(1017);

  // Geological horizontal strata from top (0) to bottom (H)
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0.0, '#5a422d');
  grad.addColorStop(0.14, '#6e5239');
  grad.addColorStop(0.28, '#8d6c48');
  grad.addColorStop(0.42, '#755638');
  grad.addColorStop(0.56, '#93704b');
  grad.addColorStop(0.72, '#64472e');
  grad.addColorStop(0.86, '#503723');
  grad.addColorStop(1.0, '#3e2a1a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, W, H);

  // Undulating sediment veins
  for (let band = 0; band < 28; band++) {
    const baseY = (band / 28) * H + (rng() - 0.5) * 14;
    const thickness = 5 + rng() * 18;
    const shade = rng();
    ctx.beginPath();
    bctx.beginPath();
    const freq1 = (1 + Math.floor(rng() * 3)) * ((Math.PI * 2) / W);
    const phase1 = rng() * Math.PI * 2;
    const amp = 4 + rng() * 10;

    for (let x = 0; x <= W; x += 8) {
      const y = baseY + Math.sin(x * freq1 + phase1) * amp;
      if (x === 0) {
        ctx.moveTo(x, y);
        bctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
        bctx.lineTo(x, y);
      }
    }
    ctx.lineWidth = thickness;
    ctx.strokeStyle =
      shade > 0.65
        ? 'rgba(182, 148, 106, 0.34)'
        : shade > 0.3
          ? 'rgba(85, 59, 36, 0.32)'
          : 'rgba(130, 96, 62, 0.28)';
    ctx.stroke();

    bctx.lineWidth = thickness * 0.7;
    bctx.strokeStyle = shade > 0.5 ? 'rgba(215,215,215,0.22)' : 'rgba(55,55,55,0.22)';
    bctx.stroke();
  }

  // Granular soil pebbles, roots, and grit
  for (let i = 0; i < 4200; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 0.7 + rng() * 2.6;
    const dark = rng() > 0.45;
    ctx.fillStyle = dark
      ? `rgba(48, 32, 20, ${0.15 + rng() * 0.28})`
      : `rgba(196, 168, 128, ${0.12 + rng() * 0.24})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = dark ? 60 + Math.floor(rng() * 40) : 160 + Math.floor(rng() * 65);
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bctx.fillRect(x, y, r * 1.4, r * 1.4);
  }

  // Darker topsoil crust rim right at top edge
  const topCrust = ctx.createLinearGradient(0, 0, 0, 38);
  topCrust.addColorStop(0, 'rgba(52, 37, 24, 0.65)');
  topCrust.addColorStop(1, 'rgba(52, 37, 24, 0)');
  ctx.fillStyle = topCrust;
  ctx.fillRect(0, 0, W, 38);

  return [
    finalizeTexture(cColor, anisotropy, { color: true, repeatX: 2, repeatY: 1 }),
    finalizeTexture(cBump, anisotropy, { color: false, repeatX: 2, repeatY: 1 }),
  ];
}

/**
 * Natural brown compacted earth / dirt surface texture for the top ground plane.
 */
function buildTopsoilTextures(anisotropy: number): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const W = 512;
  const H = 512;
  const [cColor, ctx] = makeCanvas(W, H);
  const [cBump, bctx] = makeCanvas(W, H);
  const rng = mulberry32(2029);

  ctx.fillStyle = '#8b6f50';
  ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, W, H);

  // Soft mottled earth patches
  for (let i = 0; i < 220; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 16 + rng() * 54;
    const light = rng() > 0.5;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, light ? 'rgba(176, 148, 112, 0.24)' : 'rgba(79, 59, 40, 0.24)');
    g.addColorStop(1, 'rgba(120, 95, 68, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);

    const bg = bctx.createRadialGradient(x, y, 2, x, y, r);
    bg.addColorStop(0, light ? 'rgba(200,200,200,0.22)' : 'rgba(60,60,60,0.22)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = bg;
    bctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine gravel / dirt specks
  for (let i = 0; i < 5000; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const s = 0.8 + rng() * 2.2;
    const v = rng();
    ctx.fillStyle =
      v > 0.65
        ? 'rgba(195, 172, 138, 0.35)'
        : v > 0.3
          ? 'rgba(68, 48, 32, 0.32)'
          : 'rgba(122, 98, 70, 0.25)';
    ctx.fillRect(x, y, s, s);

    const b = v > 0.5 ? 185 : 75;
    bctx.fillStyle = `rgba(${b},${b},${b},0.35)`;
    bctx.fillRect(x, y, s, s);
  }

  return [
    finalizeTexture(cColor, anisotropy, { color: true, repeatX: 4, repeatY: 4 }),
    finalizeTexture(cBump, anisotropy, { color: false, repeatX: 4, repeatY: 4 }),
  ];
}

/**
 * Architectural panel-formed concrete (beton ekspos) with subtle panel joints and tie-rod holes.
 */
function buildConcreteWallTextures(anisotropy: number): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const W = 512;
  const H = 512;
  const [cColor, ctx] = makeCanvas(W, H);
  const [cBump, bctx] = makeCanvas(W, H);
  const rng = mulberry32(3041);

  ctx.fillStyle = '#aeb3b7';
  ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#848484';
  bctx.fillRect(0, 0, W, H);

  // Subtle vertical formwork variation per panel
  const panelsX = 4;
  const panelsY = 2;
  const pw = W / panelsX;
  const ph = H / panelsY;

  for (let py = 0; py < panelsY; py++) {
    for (let px = 0; px < panelsX; px++) {
      const tint = Math.floor((rng() - 0.5) * 14);
      const base = 150 + tint;
      ctx.fillStyle = `rgb(${base}, ${base + 2}, ${base + 4})`;
      ctx.fillRect(px * pw, py * ph, pw, ph);
    }
  }

  // Mottled mineral texture
  for (let i = 0; i < 3600; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const s = 1 + rng() * 3.5;
    const light = rng() > 0.5;
    ctx.fillStyle = light ? 'rgba(235,238,240,0.08)' : 'rgba(90,94,98,0.08)';
    ctx.fillRect(x, y, s, s);
    bctx.fillStyle = light ? 'rgba(170,170,170,0.16)' : 'rgba(95,95,95,0.16)';
    bctx.fillRect(x, y, s, s);
  }

  // Formwork panel seam grooves
  ctx.strokeStyle = 'rgba(84, 88, 92, 0.55)';
  ctx.lineWidth = 2;
  bctx.strokeStyle = 'rgba(30, 30, 30, 0.85)';
  bctx.lineWidth = 3;

  for (let px = 0; px <= panelsX; px++) {
    const x = px * pw;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(x, 0);
    bctx.lineTo(x, H);
    bctx.stroke();
  }
  for (let py = 0; py <= panelsY; py++) {
    const y = py * ph;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(W, y);
    bctx.stroke();
  }

  // Tie-rod dimples (2 per panel)
  for (let py = 0; py < panelsY; py++) {
    for (let px = 0; px < panelsX; px++) {
      const cx1 = px * pw + pw * 0.25;
      const cx2 = px * pw + pw * 0.75;
      const cy1 = py * ph + ph * 0.28;
      const cy2 = py * ph + ph * 0.72;
      for (const [cx, cy] of [
        [cx1, cy1],
        [cx2, cy1],
        [cx1, cy2],
        [cx2, cy2],
      ]) {
        ctx.fillStyle = 'rgba(72, 76, 80, 0.65)';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();

        bctx.fillStyle = '#202020';
        bctx.beginPath();
        bctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
        bctx.fill();
      }
    }
  }

  return [
    finalizeTexture(cColor, anisotropy, { color: true, repeatX: 3, repeatY: 1 }),
    finalizeTexture(cBump, anisotropy, { color: false, repeatX: 3, repeatY: 1 }),
  ];
}

/**
 * Smooth light-grey architectural concrete for slabs, columns, and cutaway caps.
 */
function buildCleanConcreteTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const [canvas, ctx] = makeCanvas(W, H);
  const rng = mulberry32(4111);

  ctx.fillStyle = '#cfd3d7';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 2200; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const s = 1 + rng() * 3;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(110,115,120,0.08)';
    ctx.fillRect(x, y, s, s);
  }
  return finalizeTexture(canvas, anisotropy, { color: true, repeatX: 2, repeatY: 2 });
}

/**
 * Helper to draw a crisp directional arrow on 2D canvas.
 */
function drawPaintedArrow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  length: number,
  shaftW: number,
  headW: number,
  headL: number,
  angleRad: number,
  color = '#f4f6f8'
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.fillStyle = color;

  const halfL = length / 2;
  ctx.beginPath();
  ctx.moveTo(-halfL, -shaftW / 2);
  ctx.lineTo(halfL - headL, -shaftW / 2);
  ctx.lineTo(halfL - headL, -headW / 2);
  ctx.lineTo(halfL, 0);
  ctx.lineTo(halfL - headL, headW / 2);
  ctx.lineTo(halfL - headL, shaftW / 2);
  ctx.lineTo(-halfL, shaftW / 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * High-resolution 2048×2048 Basement B1 floor map with exact world-to-UV mapping:
 * - U ∈ [0, 1] corresponds to x ∈ [-11.1, +11.1] (22.2 m clear width)
 * - V (canvas y) ∈ [0, 1] corresponds to z ∈ [-14.15, +14.15] (28.3 m clear length)
 * Includes concrete expansion joints, crisp white parking stall dividers, stall numbers,
 * dashed centerline, lane arrows, pedestrian zebra crossing, yellow lift safety border,
 * and yellow diagonal-hatched emergency stairwell clearance zone.
 */
function buildParkingFloorTextures(anisotropy: number): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const W = 2048;
  const H = 2048;
  const [cColor, ctx] = makeCanvas(W, H);
  const [cBump, bctx] = makeCanvas(W, H);
  const rng = mulberry32(5099);

  const minX = BASEMENT_DIMS.interiorMinX;
  const maxX = BASEMENT_DIMS.interiorMaxX;
  const minZ = BASEMENT_DIMS.interiorMinZ;
  const maxZ = BASEMENT_DIMS.interiorMaxZ;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;

  const toU = (x: number) => ((x - minX) / spanX) * W;
  const toV = (z: number) => ((z - minZ) / spanZ) * H;
  const scaleX = (dx: number) => (dx / spanX) * W;
  const scaleZ = (dz: number) => (dz / spanZ) * H;

  // Base power-troweled basement concrete floor (rich mid-grey matching mockup)
  ctx.fillStyle = '#878c92';
  ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, W, H);

  // Subtle concrete troweling & tonal variation
  for (let i = 0; i < 380; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 40 + rng() * 140;
    const light = rng() > 0.5;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, light ? 'rgba(195, 200, 206, 0.08)' : 'rgba(72, 76, 82, 0.11)');
    g.addColorStop(1, 'rgba(135, 140, 146, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Baked architectural ambient occlusion along West wall, North wall, Lift Shaft, Stairwell, and 4 Columns
  const westAo = ctx.createLinearGradient(0, 0, scaleX(3.2), 0);
  westAo.addColorStop(0, 'rgba(32, 36, 42, 0.42)');
  westAo.addColorStop(0.45, 'rgba(32, 36, 42, 0.16)');
  westAo.addColorStop(1, 'rgba(32, 36, 42, 0)');
  ctx.fillStyle = westAo;
  ctx.fillRect(0, 0, scaleX(3.2), H);

  const northAo = ctx.createLinearGradient(0, 0, 0, scaleZ(3.8));
  northAo.addColorStop(0, 'rgba(32, 36, 42, 0.44)');
  northAo.addColorStop(0.5, 'rgba(32, 36, 42, 0.16)');
  northAo.addColorStop(1, 'rgba(32, 36, 42, 0)');
  ctx.fillStyle = northAo;
  ctx.fillRect(0, 0, W, scaleZ(3.8));

  // Soft warm ambient light pool in front of Lift Lobby & MEP corridor (signature mockup warmth)
  const liftWarm = ctx.createRadialGradient(
    toU(LIFT_SHAFT_SPEC.centerX),
    toV(LIFT_SHAFT_SPEC.maxZ + 1.6),
    scaleX(0.4),
    toU(LIFT_SHAFT_SPEC.centerX),
    toV(LIFT_SHAFT_SPEC.maxZ + 1.6),
    scaleX(5.2)
  );
  liftWarm.addColorStop(0, 'rgba(255, 224, 160, 0.24)');
  liftWarm.addColorStop(1, 'rgba(255, 224, 160, 0)');
  ctx.fillStyle = liftWarm;
  ctx.fillRect(0, 0, W, H);

  // Soft contact AO shadows around all 4 structural column bases and lift shaft base
  for (const [cx, cz, rad] of [
    [-5.4, 5.55, 1.35],
    [-5.4, -3.6, 1.35],
    [5.4, 5.55, 1.35],
    [5.4, -3.6, 1.35],
    [LIFT_SHAFT_SPEC.centerX, LIFT_SHAFT_SPEC.centerZ, 2.75],
  ]) {
    const ao = ctx.createRadialGradient(toU(cx), toV(cz), scaleX(rad * 0.22), toU(cx), toV(cz), scaleX(rad));
    ao.addColorStop(0, 'rgba(28, 32, 38, 0.36)');
    ao.addColorStop(1, 'rgba(28, 32, 38, 0)');
    ctx.fillStyle = ao;
    ctx.fillRect(toU(cx - rad), toV(cz - rad), scaleX(rad * 2), scaleZ(rad * 2));
  }

  // Subtle concrete floor expansion control joints (4.5m grid)
  ctx.strokeStyle = 'rgba(92, 96, 102, 0.28)';
  ctx.lineWidth = 2;
  bctx.strokeStyle = 'rgba(45, 45, 45, 0.6)';
  bctx.lineWidth = 3;
  for (let gx = -9; gx <= 9; gx += 4.5) {
    const px = toU(gx);
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, H);
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(px, 0);
    bctx.lineTo(px, H);
    bctx.stroke();
  }
  for (let gz = -12; gz <= 12; gz += 4.5) {
    const py = toV(gz);
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(W, py);
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(0, py);
    bctx.lineTo(W, py);
    bctx.stroke();
  }

  // Slight darker tire-wear tracks along central driving aisle
  for (const laneX of [-2.4, 2.4]) {
    const gx = toU(laneX);
    const laneGrad = ctx.createLinearGradient(gx - 110, 0, gx + 110, 0);
    laneGrad.addColorStop(0, 'rgba(85,88,92,0)');
    laneGrad.addColorStop(0.28, 'rgba(85,88,92,0.08)');
    laneGrad.addColorStop(0.5, 'rgba(85,88,92,0.02)');
    laneGrad.addColorStop(0.72, 'rgba(85,88,92,0.08)');
    laneGrad.addColorStop(1, 'rgba(85,88,92,0)');
    ctx.fillStyle = laneGrad;
    ctx.fillRect(gx - 110, toV(-9.5), 220, scaleZ(23.5));
  }

  // --- 1. PARKING STALL LINES & NUMBERS ---
  const stalls = generateParkingStalls();
  const lineW = Math.max(7, scaleX(0.1));

  ctx.strokeStyle = '#f2f4f7';
  ctx.fillStyle = '#f2f4f7';
  ctx.lineWidth = lineW;
  ctx.lineCap = 'butt';

  for (const stall of stalls) {
    const xStart = stall.centerX - stall.depthX / 2;
    const xEnd = stall.centerX + stall.depthX / 2;
    const zTop = stall.centerZ - stall.widthZ / 2;
    const zBot = stall.centerZ + stall.widthZ / 2;

    // Top and bottom stall divider lines
    ctx.beginPath();
    ctx.moveTo(toU(xStart), toV(zTop));
    ctx.lineTo(toU(xEnd), toV(zTop));
    ctx.moveTo(toU(xStart), toV(zBot));
    ctx.lineTo(toU(xEnd), toV(zBot));
    ctx.stroke();

    // Small T-tick at aisle edge
    const edgeX = stall.side === 'west' ? xEnd : xStart;
    ctx.beginPath();
    ctx.moveTo(toU(edgeX), toV(zTop));
    ctx.lineTo(toU(edgeX), toV(zTop + 0.25));
    ctx.moveTo(toU(edgeX), toV(zBot - 0.25));
    ctx.lineTo(toU(edgeX), toV(zBot));
    ctx.stroke();

    // Crisp painted stall number facing the driving aisle
    ctx.save();
    ctx.translate(toU(stall.numberX), toV(stall.centerZ));
    ctx.rotate(stall.side === 'west' ? -Math.PI / 2 : Math.PI / 2);
    ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(245, 247, 250, 0.92)';
    ctx.fillText(stall.label, 0, 0);
    ctx.restore();
  }

  // --- 2. CENTRAL DRIVING AISLE DASHED CENTERLINE ---
  ctx.save();
  ctx.strokeStyle = '#f2f4f7';
  ctx.lineWidth = Math.max(9, scaleX(0.13));
  ctx.setLineDash([scaleZ(1.45), scaleZ(1.15)]);
  ctx.beginPath();
  ctx.moveTo(toU(0), toV(13.6));
  ctx.lineTo(toU(0), toV(-6.8));
  ctx.stroke();
  ctx.restore();

  // --- 3. DRIVING LANE DIRECTIONAL ARROWS ---
  // Left (west) lane arrow pointing toward +Z (front-left) — angle = +PI/2 in canvas (downward = +Z)
  drawPaintedArrow(
    ctx,
    toU(-2.35),
    toV(1.5),
    scaleZ(3.1),
    scaleX(0.38),
    scaleX(1.05),
    scaleZ(1.05),
    Math.PI / 2
  );
  // Right (east) lane arrow pointing toward -Z (back-right toward lift/ramp) — angle = -PI/2
  drawPaintedArrow(
    ctx,
    toU(2.35),
    toV(5.8),
    scaleZ(3.1),
    scaleX(0.38),
    scaleX(1.05),
    scaleZ(1.05),
    -Math.PI / 2
  );
  // Second arrow near rear east lane heading toward rear circulation
  drawPaintedArrow(
    ctx,
    toU(2.35),
    toV(-0.8),
    scaleZ(2.5),
    scaleX(0.34),
    scaleX(0.92),
    scaleZ(0.88),
    -Math.PI / 2
  );

  // --- 4. PEDESTRIAN ZEBRA CROSSWALK (between Lift Shaft and Stairwell) ---
  const cwMinX = toU(CROSSWALK_SPEC.minX);
  const cwMaxX = toU(CROSSWALK_SPEC.maxX);
  const cwMinZ = toV(CROSSWALK_SPEC.minZ);
  const cwMaxZ = toV(CROSSWALK_SPEC.maxZ);
  const stripeCount = 6;
  const cwSpanX = cwMaxX - cwMinX;
  const stripeW = cwSpanX / (stripeCount * 2 - 1);
  ctx.fillStyle = '#f2f4f7';
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillRect(cwMinX + i * 2 * stripeW, cwMinZ, stripeW, cwMaxZ - cwMinZ);
  }

  // --- 5. YELLOW SAFETY LINE AROUND LIFT SHAFT ---
  ctx.save();
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = Math.max(9, scaleX(0.13));
  ctx.lineJoin = 'round';
  const pad = 0.72;
  ctx.beginPath();
  ctx.moveTo(toU(LIFT_SHAFT_SPEC.minX - pad), toV(LIFT_SHAFT_SPEC.minZ));
  ctx.lineTo(toU(LIFT_SHAFT_SPEC.minX - pad), toV(LIFT_SHAFT_SPEC.maxZ + pad));
  ctx.lineTo(toU(LIFT_SHAFT_SPEC.maxX + pad), toV(LIFT_SHAFT_SPEC.maxZ + pad));
  ctx.lineTo(toU(LIFT_SHAFT_SPEC.maxX + pad), toV(LIFT_SHAFT_SPEC.minZ));
  ctx.stroke();
  ctx.restore();

  // --- 6. YELLOW DIAGONAL-HATCHED EMERGENCY CLEARANCE ZONE (front of Tangga Darurat) ---
  const ezX = toU(EMERGENCY_ZONE_SPEC.minX);
  const ezY = toV(EMERGENCY_ZONE_SPEC.minZ);
  const ezW = toU(EMERGENCY_ZONE_SPEC.maxX) - ezX;
  const ezH = toV(EMERGENCY_ZONE_SPEC.maxZ) - ezY;

  ctx.save();
  ctx.beginPath();
  ctx.rect(ezX, ezY, ezW, ezH);
  ctx.clip();

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = Math.max(10, scaleX(0.13));
  const step = 38;
  for (let d = -ezH; d < ezW + ezH; d += step) {
    ctx.beginPath();
    ctx.moveTo(ezX + d, ezY);
    ctx.lineTo(ezX + d - ezH, ezY + ezH);
    ctx.stroke();
  }
  ctx.restore();

  // Outer yellow box border around emergency zone
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = Math.max(11, scaleX(0.14));
  ctx.strokeRect(ezX, ezY, ezW, ezH);

  // Subtle floor micro-grit in bump map
  for (let i = 0; i < 6500; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const v = rng() > 0.5 ? 148 : 112;
    bctx.fillStyle = `rgba(${v},${v},${v},0.3)`;
    bctx.fillRect(x, y, 2, 2);
  }

  return [
    finalizeTexture(cColor, anisotropy, {
      color: true,
      wrap: THREE.ClampToEdgeWrapping,
    }),
    finalizeTexture(cBump, anisotropy, {
      color: false,
      wrap: THREE.ClampToEdgeWrapping,
    }),
  ];
}

/**
 * Ribbed anti-slip concrete ramp texture with transverse traction grooves and curved white lane arrows.
 */
function buildRampSlopeTextures(anisotropy: number): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const W = 512;
  const H = 1024;
  const [cColor, ctx] = makeCanvas(W, H);
  const [cBump, bctx] = makeCanvas(W, H);
  const rng = mulberry32(6101);

  ctx.fillStyle = '#7e848b';
  ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, W, H);

  // Transverse anti-slip concrete grooves (high visibility ribs matching mockup)
  const grooveSpacing = 14;
  for (let y = 0; y < H; y += grooveSpacing) {
    ctx.fillStyle = 'rgba(48, 52, 58, 0.48)';
    ctx.fillRect(14, y, W - 28, 4);
    ctx.fillStyle = 'rgba(225, 228, 232, 0.28)';
    ctx.fillRect(14, y + 4, W - 28, 2);

    bctx.fillStyle = '#1c1c1c';
    bctx.fillRect(14, y, W - 28, 4);
    bctx.fillStyle = '#dcdcdc';
    bctx.fillRect(14, y + 4, W - 28, 3);
  }

  // Slight concrete speckle
  for (let i = 0; i < 2400; i++) {
    const x = rng() * W;
    const y = rng() * H;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(55,58,62,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Side curb shadow borders
  ctx.fillStyle = '#7c8288';
  ctx.fillRect(0, 0, 16, H);
  ctx.fillRect(W - 16, 0, 16, H);

  // Subtle white edge & center guide line
  ctx.strokeStyle = 'rgba(242, 245, 248, 0.85)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(W / 2, 24);
  ctx.lineTo(W / 2, H - 24);
  ctx.stroke();

  // Two directional lane arrows on the sloped concrete ramp
  // U runs across X (-16.5 -> -11.5), V runs along Z (top of canvas = -Z bottom of ramp, bottom of canvas = +Z top of ramp)
  // Outer west lane (left side): exiting up (+Z = downward in canvas = +PI/2)
  drawPaintedArrow(ctx, W * 0.26, H * 0.62, 170, 20, 56, 56, Math.PI / 2, 'rgba(245,247,250,0.88)');
  // Inner east lane (right side): descending down (-Z = upward in canvas = -PI/2)
  drawPaintedArrow(ctx, W * 0.74, H * 0.42, 170, 20, 56, 56, -Math.PI / 2, 'rgba(245,247,250,0.88)');

  return [
    finalizeTexture(cColor, anisotropy, { color: true, wrap: THREE.ClampToEdgeWrapping }),
    finalizeTexture(cBump, anisotropy, { color: false, wrap: THREE.ClampToEdgeWrapping }),
  ];
}

/**
 * Dark asphalt top driveway apron at the upper end of the West Ramp (matching mockup).
 */
function buildRampApronTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);
  const rng = mulberry32(7213);

  ctx.fillStyle = '#53585e';
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 4800; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const s = 1 + rng() * 2.2;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(210,215,220,0.09)' : 'rgba(28,30,34,0.14)';
    ctx.fillRect(x, y, s, s);
  }

  // White side border lines and solid center divider
  ctx.fillStyle = '#eceff3';
  ctx.fillRect(18, 0, 10, H);
  ctx.fillRect(W - 28, 0, 10, H);
  ctx.fillRect(W / 2 - 5, 10, 10, H - 20);

  // Two bold white arrows matching the mockup's asphalt entry/exit apron
  // Left lane (west outer) pointing out (+Z = downward in canvas)
  drawPaintedArrow(ctx, W * 0.26, H * 0.52, 220, 28, 76, 74, Math.PI / 2, '#f1f4f8');
  // Right lane (inner) pointing into ramp (-Z = upward in canvas)
  drawPaintedArrow(ctx, W * 0.74, H * 0.52, 220, 28, 76, 74, -Math.PI / 2, '#f1f4f8');

  return finalizeTexture(canvas, anisotropy, { color: true, wrap: THREE.ClampToEdgeWrapping });
}

/**
 * Tiled concrete sidewalk texture flanking the upper ramp apron.
 */
function buildSidewalkTileTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);
  const rng = mulberry32(7800);

  ctx.fillStyle = '#c5c9cd';
  ctx.fillRect(0, 0, W, H);

  const cols = 2;
  const rows = 8;
  const tw = W / cols;
  const th = H / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const d = Math.floor((rng() - 0.5) * 14);
      ctx.fillStyle = `rgb(${194 + d}, ${198 + d}, ${202 + d})`;
      ctx.fillRect(c * tw + 2, r * th + 2, tw - 4, th - 4);
    }
  }
  ctx.strokeStyle = 'rgba(105, 110, 115, 0.6)';
  ctx.lineWidth = 3;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * th);
    ctx.lineTo(W, r * th);
    ctx.stroke();
  }
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * tw, 0);
    ctx.lineTo(c * tw, H);
    ctx.stroke();
  }

  return finalizeTexture(canvas, anisotropy, { color: true, repeatX: 1, repeatY: 1 });
}

/**
 * High-contrast black-and-yellow diagonal hazard stripes (columns, ramp tunnel lintel & corner guard).
 */
function buildHazardChevronTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#f2be1a';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#1b1d20';
  const stripeW = 32;
  for (let i = -H; i < W + H; i += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + stripeW, 0);
    ctx.lineTo(i + stripeW - H, H);
    ctx.lineTo(i - H, H);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeTexture(canvas, anisotropy, { color: true, repeatX: 1, repeatY: 1 });
}

/**
 * Brushed stainless steel elevator double-door texture.
 */
function buildBrushedSteelTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);
  const rng = mulberry32(8421);

  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0.0, '#a4aab0');
  grad.addColorStop(0.24, '#c2c8ce');
  grad.addColorStop(0.49, '#adb3b9');
  grad.addColorStop(0.5, '#3b3f44');
  grad.addColorStop(0.51, '#c7cdd3');
  grad.addColorStop(0.78, '#b0b6bc');
  grad.addColorStop(1.0, '#9ba1a7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Fine horizontal brushed grain lines
  for (let y = 0; y < H; y += 2) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(50,55,60,0.06)';
    ctx.fillRect(0, y, W, 1);
  }

  // Center door seam shadow
  ctx.fillStyle = '#25282c';
  ctx.fillRect(W / 2 - 2, 0, 4, H);

  return finalizeTexture(canvas, anisotropy, { color: true, wrap: THREE.ClampToEdgeWrapping });
}

/**
 * Green illuminated EXIT / KELUAR sign for the emergency stairwell doorway.
 */
function buildExitSignTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 96;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#0f6a3c';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#d9f9e6';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 48px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', W / 2, H / 2 + 2);

  return finalizeTexture(canvas, anisotropy, { color: true, wrap: THREE.ClampToEdgeWrapping });
}

/**
 * Elevator floor display panel ("B1 ▲") above the lift doorway.
 */
function buildLiftDisplayTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 96;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#181c20';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#525860';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, W - 8, H - 8);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 46px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('B1  ▲', W / 2, H / 2 + 2);

  return finalizeTexture(canvas, anisotropy, { color: true, wrap: THREE.ClampToEdgeWrapping });
}

export function createBasementTextures(anisotropy: number): BasementTextureBundle {
  const [soilStrataMap, soilStrataBump] = buildSoilStrataTextures(anisotropy);
  const [topsoilMap, topsoilBump] = buildTopsoilTextures(anisotropy);
  const [concreteWallMap, concreteWallBump] = buildConcreteWallTextures(anisotropy);
  const concreteCleanMap = buildCleanConcreteTexture(anisotropy);
  const [parkingFloorMap, parkingFloorBump] = buildParkingFloorTextures(anisotropy);
  const [rampSlopeMap, rampSlopeBump] = buildRampSlopeTextures(anisotropy);
  const rampApronMap = buildRampApronTexture(anisotropy);
  const sidewalkTileMap = buildSidewalkTileTexture(anisotropy);
  const hazardChevronMap = buildHazardChevronTexture(anisotropy);
  const brushedSteelMap = buildBrushedSteelTexture(anisotropy);
  const exitSignMap = buildExitSignTexture(anisotropy);
  const liftDisplayMap = buildLiftDisplayTexture(anisotropy);

  const allTextures = [
    soilStrataMap,
    soilStrataBump,
    topsoilMap,
    topsoilBump,
    concreteWallMap,
    concreteWallBump,
    concreteCleanMap,
    parkingFloorMap,
    parkingFloorBump,
    rampSlopeMap,
    rampSlopeBump,
    rampApronMap,
    sidewalkTileMap,
    hazardChevronMap,
    brushedSteelMap,
    exitSignMap,
    liftDisplayMap,
  ];

  return {
    soilStrataMap,
    soilStrataBump,
    topsoilMap,
    topsoilBump,
    concreteWallMap,
    concreteWallBump,
    concreteCleanMap,
    parkingFloorMap,
    parkingFloorBump,
    rampSlopeMap,
    rampSlopeBump,
    rampApronMap,
    sidewalkTileMap,
    hazardChevronMap,
    brushedSteelMap,
    exitSignMap,
    liftDisplayMap,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
