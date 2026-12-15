/**
 * Architectural specifications and deterministic geometry calculations for
 * Basement B1 (23.0 m × 29.1 m, Floor Elevation Y = -4.00 m, Ceiling = 3.60 m).
 */

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface Rect2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ParkingStallSpec {
  id: string;
  label: string;
  side: 'west' | 'east';
  centerX: number;
  centerZ: number;
  widthZ: number;
  depthX: number;
  wheelStopX: number;
  numberX: number;
}

export interface ColumnSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
}

export interface StairStepSpec {
  index: number;
  flight: 'lower' | 'upper';
  x: number;
  y: number;
  z: number;
  widthX: number;
  treadZ: number;
  riserY: number;
}

export interface CameraPreset {
  id: string;
  label: string;
  shortLabel: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export interface AnnotationSpec {
  id: string;
  title: string;
  subtitle: string;
  anchor: [number, number, number];
  align: 'left' | 'right' | 'center';
}

export const BASEMENT_DIMS = {
  /** Total structural width along Sumbu X (meters) */
  widthX: 23.0,
  /** Total structural length along Sumbu Z (meters) */
  lengthZ: 29.1,
  halfX: 11.5,
  halfZ: 14.55,
  wallThickness: 0.4,
  /** Local floor top elevation (represents Y = -4.00 m below grade) */
  floorY: 0.0,
  /** Clear ceiling / MEP plafon height */
  ceilingY: 3.6,
  /** Ground grade elevation above basement floor */
  groundY: 4.0,
  /** Foundation raft slab thickness */
  slabThickness: 0.65,
  /** Stratified soil diorama base depth */
  soilBottomY: -1.7,
  /** Interior clear floor bounds */
  interiorMinX: -11.1,
  interiorMaxX: 11.1,
  interiorMinZ: -14.15,
  interiorMaxZ: 14.15,
} as const;

export const RAMP_SPEC = {
  /** Clear vehicle roadway width (meters) */
  widthX: 5.0,
  /** Sloped section horizontal run (~15.0 m as specified in mockup) */
  slopeLengthZ: 15.0,
  innerWallX: -11.5,
  roadMinX: -16.5,
  roadMaxX: -11.5,
  outerWallMinX: -16.9,
  outerWallMaxX: -16.5,
  sidewalkMinX: -18.3,
  sidewalkMaxX: -16.5,
  /** Lower turning landing at basement level (y = 0) */
  lowerLandingMinZ: -14.15,
  lowerLandingMaxZ: -8.55,
  /** Sloped ramp start (-Z, y=0) to end (+Z, y=4.0) */
  slopeStartZ: -8.55,
  slopeEndZ: 6.45,
  /** Upper asphalt entry/exit apron at grade level (y=4.0) */
  apronStartZ: 6.45,
  apronEndZ: 14.55,
  /** Portal cutout in west retaining wall */
  portalMinZ: -13.65,
  portalMaxZ: -8.65,
  portalHeightY: 2.75,
  portalLintelHeightY: 0.42,
} as const;

export const LIFT_SHAFT_SPEC = {
  /** Exact dimensions from mockup: 2.7 m × 2.9 m */
  widthX: 2.7,
  depthZ: 2.9,
  wallThickness: 0.24,
  heightY: 4.45,
  centerX: 1.55,
  centerZ: -11.45,
  minX: 1.55 - 1.35,
  maxX: 1.55 + 1.35,
  minZ: -11.45 - 1.45,
  maxZ: -11.45 + 1.45,
  doorWidth: 1.24,
  doorHeight: 2.22,
} as const;

export const STAIRWELL_SPEC = {
  /** Exact dimensions from mockup: 3.7 m × 6.7 m */
  widthX: 3.7,
  depthZ: 6.7,
  wallThickness: 0.24,
  heightY: 4.25,
  minX: 7.4,
  maxX: 11.1,
  minZ: -14.15,
  maxZ: -7.45,
  doorCenterX: 8.65,
  doorWidth: 1.15,
  doorHeight: 2.15,
  landingY: 2.0,
  stepsPerFlight: 11,
} as const;

export const TERRAIN_BOUNDS = {
  minX: -20.1,
  maxX: 12.65,
  minZ: -17.1,
  maxZ: 14.55,
  /** East earth flank ends behind the stairwell cutaway so interior stairs are fully exposed */
  eastFlankCutZ: -10.8,
} as const;

export const EMERGENCY_ZONE_SPEC: Rect2D = {
  minX: 6.5,
  maxX: 11.1,
  minZ: -7.45,
  maxZ: -4.85,
};

export const CROSSWALK_SPEC: Rect2D = {
  minX: 3.65,
  maxX: 6.85,
  minZ: -11.7,
  maxZ: -8.6,
};

export const SPEED_BUMP_SPEC = {
  z: -3.6,
  leftMinX: -4.45,
  leftMaxX: -0.45,
  rightMinX: 0.45,
  rightMaxX: 4.45,
  widthZ: 0.48,
  heightY: 0.11,
} as const;

export const STRUCTURAL_COLUMNS: readonly ColumnSpec[] = [
  { id: 'col-sw', x: -5.4, z: 5.55, width: 0.68, depth: 0.68, height: 3.6 },
  { id: 'col-nw', x: -5.4, z: -3.6, width: 0.68, depth: 0.68, height: 3.6 },
  { id: 'col-se', x: 5.4, z: 5.55, width: 0.68, depth: 0.68, height: 3.6 },
  { id: 'col-ne', x: 5.4, z: -3.6, width: 0.68, depth: 0.68, height: 3.6 },
] as const;

/**
 * Smooth architectural ramp elevation profile along Z.
 * - For z <= slopeStartZ (-8.55): flat lower landing at y = 0.0
 * - For z >= slopeEndZ (+6.45): flat upper asphalt apron at y = 4.0
 * - In between (15.0 m run): linear climb with gentle 1.2 m vertical transition fillets
 */
export function getRampHeightAtZ(z: number): number {
  const { slopeStartZ, slopeEndZ } = RAMP_SPEC;
  const maxY = BASEMENT_DIMS.groundY;

  if (z <= slopeStartZ) return 0;
  if (z >= slopeEndZ) return maxY;

  const t = (z - slopeStartZ) / (slopeEndZ - slopeStartZ);
  // Subtle quintic/cubic blend at very ends (10% transition) while keeping middle 80% true constant grade
  const edge = 0.1;
  if (t < edge) {
    const u = t / edge;
    const slopeMid = 1 / (1 - edge);
    return maxY * (0.5 * slopeMid * edge * u * u);
  }
  if (t > 1 - edge) {
    const u = (1 - t) / edge;
    const slopeMid = 1 / (1 - edge);
    return maxY * (1 - 0.5 * slopeMid * edge * u * u);
  }
  const slopeMid = 1 / (1 - edge);
  const yStart = 0.5 * slopeMid * edge;
  return maxY * (yStart + slopeMid * (t - edge));
}

/**
 * Generates the exact west and east parking stalls matching the mockup layout,
 * avoiding overlap with structural columns and the emergency stairwell clearance zone.
 */
export function generateParkingStalls(): ParkingStallSpec[] {
  const stalls: ParkingStallSpec[] = [];
  const stallDepthX = 5.3;

  // West row: 3 front stalls (+13.6..+5.95), 3 mid stalls (+4.9..-3.05), 2 rear stalls (-4.15..-9.35)
  const westSlots: Array<{ z: number; width: number; label: string }> = [
    { z: 12.32, width: 2.55, label: '12' },
    { z: 9.77, width: 2.55, label: '13' },
    { z: 7.22, width: 2.55, label: '14' },
    { z: 3.6, width: 2.65, label: '11' },
    { z: 0.95, width: 2.65, label: '12' },
    { z: -1.7, width: 2.65, label: '13' },
    { z: -5.35, width: 2.55, label: '14' },
    { z: -7.9, width: 2.55, label: '15' },
  ];

  westSlots.forEach((slot, idx) => {
    stalls.push({
      id: `west-${idx + 1}`,
      label: slot.label,
      side: 'west',
      centerX: BASEMENT_DIMS.interiorMinX + stallDepthX / 2,
      centerZ: slot.z,
      widthZ: slot.width,
      depthX: stallDepthX,
      wheelStopX: BASEMENT_DIMS.interiorMinX + 0.92,
      numberX: BASEMENT_DIMS.interiorMinX + stallDepthX - 0.52,
    });
  });

  // East row: 3 front stalls, 3 mid stalls before the yellow emergency zone (-4.85)
  const eastSlots: Array<{ z: number; width: number; label: string }> = [
    { z: 12.32, width: 2.55, label: '16' },
    { z: 9.77, width: 2.55, label: '17' },
    { z: 7.22, width: 2.55, label: '18' },
    { z: 3.6, width: 2.65, label: '15' },
    { z: 0.95, width: 2.65, label: '14' },
    { z: -1.7, width: 2.65, label: '13' },
  ];

  eastSlots.forEach((slot, idx) => {
    stalls.push({
      id: `east-${idx + 1}`,
      label: slot.label,
      side: 'east',
      centerX: BASEMENT_DIMS.interiorMaxX - stallDepthX / 2,
      centerZ: slot.z,
      widthZ: slot.width,
      depthX: stallDepthX,
      wheelStopX: BASEMENT_DIMS.interiorMaxX - 0.92,
      numberX: BASEMENT_DIMS.interiorMaxX - stallDepthX + 0.52,
    });
  });

  return stalls;
}

/**
 * Computes every concrete step for the two-flight dog-leg emergency staircase
 * inside the 3.7 m × 6.7 m stairwell (climbing from Y=0.0 to mid-landing Y=2.0,
 * then returning from Y=2.0 up to ground level Y=4.0).
 */
export function computeStairSteps(): StairStepSpec[] {
  const steps: StairStepSpec[] = [];
  const { minX, maxX, minZ, maxZ, wallThickness, landingY, stepsPerFlight } = STAIRWELL_SPEC;
  const innerMinX = minX + wallThickness;
  const innerMaxX = maxX - wallThickness;
  const innerMinZ = minZ + wallThickness;
  const innerMaxZ = maxZ - wallThickness;

  const clearWidthX = innerMaxX - innerMinX; // ~3.22 m
  const flightWidthX = (clearWidthX - 0.22) / 2; // 0.22 m central open well between flights
  const landingDepthZ = 1.55;
  const entryBufferZ = 1.15;

  const flightRunZ = innerMaxZ - innerMinZ - landingDepthZ - entryBufferZ;
  const treadZ = flightRunZ / stepsPerFlight;
  const riserY = landingY / stepsPerFlight;

  // Lower flight (west half of stairwell): climbs from front (+Z) toward back landing (-Z)
  const lowerX = innerMinX + flightWidthX / 2;
  const lowerStartZ = innerMaxZ - entryBufferZ;

  for (let i = 0; i < stepsPerFlight; i++) {
    steps.push({
      index: i,
      flight: 'lower',
      x: lowerX,
      y: (i + 1) * riserY,
      z: lowerStartZ - (i + 0.5) * treadZ,
      widthX: flightWidthX,
      treadZ,
      riserY,
    });
  }

  // Upper flight (east half of stairwell): climbs from back landing (-Z) forward toward +Z (Y=2.0 -> 4.0)
  const upperX = innerMaxX - flightWidthX / 2;
  const upperStartZ = innerMinZ + landingDepthZ;
  const upperRiserY = (BASEMENT_DIMS.groundY - landingY) / stepsPerFlight;

  for (let i = 0; i < stepsPerFlight; i++) {
    steps.push({
      index: stepsPerFlight + i,
      flight: 'upper',
      x: upperX,
      y: landingY + (i + 1) * upperRiserY,
      z: upperStartZ + (i + 0.5) * treadZ,
      widthX: flightWidthX,
      treadZ,
      riserY: upperRiserY,
    });
  }

  return steps;
}

/**
 * Checks whether two 2D floor rectangles strictly overlap (touching edges do not count).
 */
export function rectsOverlap(a: Rect2D, b: Rect2D, epsilon = 0.001): boolean {
  return (
    a.minX < b.maxX - epsilon &&
    a.maxX > b.minX + epsilon &&
    a.minZ < b.maxZ - epsilon &&
    a.maxZ > b.minZ + epsilon
  );
}

/**
 * Camera presets tailored to inspect the mockup angle and every individual side/feature in detail.
 */
export const CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'mockup',
    label: 'Sudut Mockup',
    shortLabel: 'Mockup',
    position: [32.5, 27.5, 35.5],
    target: [-2.2, -0.5, -0.5],
    fov: 31,
  },
  {
    id: 'ramp',
    label: 'Ramp Barat',
    shortLabel: 'Ramp',
    position: [-26.0, 14.5, 22.0],
    target: [-13.5, 1.8, -1.5],
    fov: 38,
  },
  {
    id: 'lift',
    label: 'Shaft Lift & MEP',
    shortLabel: 'Lift & MEP',
    position: [5.5, 5.2, 4.5],
    target: [0.5, 2.0, -11.0],
    fov: 44,
  },
  {
    id: 'stairwell',
    label: 'Tangga Darurat',
    shortLabel: 'Tangga',
    position: [20.5, 9.5, -1.2],
    target: [9.0, 2.0, -10.5],
    fov: 38,
  },
  {
    id: 'interior',
    label: 'Interior Parkir',
    shortLabel: 'Interior',
    position: [1.5, 2.8, 13.0],
    target: [-1.5, 1.8, -8.5],
    fov: 48,
  },
  {
    id: 'rear',
    label: 'Sisi Belakang',
    shortLabel: 'Belakang',
    position: [-24.0, 21.0, -28.0],
    target: [-1.5, 1.0, -1.0],
    fov: 36,
  },
  {
    id: 'top',
    label: 'Tampak Atas',
    shortLabel: 'Denah',
    position: [-2.0, 46.0, 0.1],
    target: [-2.0, 0.0, -0.5],
    fov: 34,
  },
] as const;

export const ARCHITECTURAL_ANNOTATIONS: readonly AnnotationSpec[] = [
  {
    id: 'ann-ramp',
    title: 'Ramp Kendaraan (Sisi Barat)',
    subtitle: '~15 m × 5 m · Tanjakan Keluar',
    anchor: [-14.0, 2.3, 1.0],
    align: 'left',
  },
  {
    id: 'ann-portal',
    title: 'Akses Ramp (Keluar)',
    subtitle: 'Portal 5,0 m × 2,75 m',
    anchor: [-11.5, 3.1, -11.0],
    align: 'left',
  },
  {
    id: 'ann-lift',
    title: 'Shaft Lift',
    subtitle: '2,7 m × 2,9 m',
    anchor: [1.55, 4.7, -11.45],
    align: 'center',
  },
  {
    id: 'ann-stair',
    title: 'Tangga Darurat',
    subtitle: '3,7 m × 6,7 m',
    anchor: [9.25, 4.45, -10.8],
    align: 'right',
  },
  {
    id: 'ann-elev',
    title: 'Elevasi Lantai',
    subtitle: 'Y = -4,00 m (Plafon 3,60 m)',
    anchor: [12.3, 2.0, -12.5],
    align: 'right',
  },
  {
    id: 'ann-width',
    title: 'Lebar: 23,0 m',
    subtitle: 'Sumbu X',
    anchor: [0.0, -0.6, 15.1],
    align: 'center',
  },
  {
    id: 'ann-length',
    title: 'Panjang: 29,1 m',
    subtitle: 'Sumbu Z',
    anchor: [12.2, -0.6, 1.5],
    align: 'right',
  },
] as const;
