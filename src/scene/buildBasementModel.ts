import * as THREE from 'three';
import {
  BASEMENT_DIMS,
  LIFT_SHAFT_SPEC,
  RAMP_SPEC,
  SPEED_BUMP_SPEC,
  STAIRWELL_SPEC,
  STRUCTURAL_COLUMNS,
  TERRAIN_BOUNDS,
  computeStairSteps,
  generateParkingStalls,
  getRampHeightAtZ,
} from './basementSpecs';
import { BasementTextureBundle, createBasementTextures } from './textures';

export interface BasementLayerMap {
  terrain: THREE.Group;
  structure: THREE.Group;
  ramp: THREE.Group;
  lift: THREE.Group;
  stairwell: THREE.Group;
  columns: THREE.Group;
  mep: THREE.Group;
  lighting: THREE.Group;
  props: THREE.Group;
}

export interface BasementModelStats {
  meshCount: number;
  triangleCount: number;
  stallCount: number;
}

export interface BuiltBasementModel {
  rootGroup: THREE.Group;
  layers: BasementLayerMap;
  stats: BasementModelStats;
  dispose: () => void;
}

interface MaterialPalette {
  soilStrata: THREE.MeshStandardMaterial;
  topsoil: THREE.MeshStandardMaterial;
  concreteWall: THREE.MeshStandardMaterial;
  concreteSlab: THREE.MeshStandardMaterial;
  concreteDado: THREE.MeshStandardMaterial;
  concreteColumn: THREE.MeshStandardMaterial;
  concretePlinth: THREE.MeshStandardMaterial;
  concreteStair: THREE.MeshStandardMaterial;
  stairNosing: THREE.MeshStandardMaterial;
  parkingFloor: THREE.MeshStandardMaterial;
  rampSlope: THREE.MeshStandardMaterial;
  rampApron: THREE.MeshStandardMaterial;
  sidewalkTile: THREE.MeshStandardMaterial;
  hazardChevron: THREE.MeshStandardMaterial;
  blackRubber: THREE.MeshStandardMaterial;
  safetyYellow: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  galvanizedDuct: THREE.MeshStandardMaterial;
  ductFlange: THREE.MeshStandardMaterial;
  ductGrille: THREE.MeshStandardMaterial;
  fireRedPipe: THREE.MeshStandardMaterial;
  conduitGrey: THREE.MeshStandardMaterial;
  ledHousing: THREE.MeshStandardMaterial;
  ledDiffuser: THREE.MeshStandardMaterial;
  fireDoorLeaf: THREE.MeshStandardMaterial;
  exitSign: THREE.MeshStandardMaterial;
  liftDisplay: THREE.MeshStandardMaterial;
  mirrorGlass: THREE.MeshStandardMaterial;
  darkVoid: THREE.MeshStandardMaterial;
}

function createMaterials(textures: BasementTextureBundle): MaterialPalette {
  return {
    soilStrata: new THREE.MeshStandardMaterial({
      name: 'Soil_Strata',
      color: 0xffffff,
      map: textures.soilStrataMap,
      bumpMap: textures.soilStrataBump,
      bumpScale: 0.14,
      roughness: 0.94,
      metalness: 0.0,
    }),
    topsoil: new THREE.MeshStandardMaterial({
      name: 'Topsoil_Ground',
      color: 0xffffff,
      map: textures.topsoilMap,
      bumpMap: textures.topsoilBump,
      bumpScale: 0.1,
      roughness: 0.95,
      metalness: 0.0,
    }),
    concreteWall: new THREE.MeshStandardMaterial({
      name: 'Concrete_BoardFormed',
      color: 0xffffff,
      map: textures.concreteWallMap,
      bumpMap: textures.concreteWallBump,
      bumpScale: 0.04,
      roughness: 0.84,
      metalness: 0.02,
    }),
    concreteSlab: new THREE.MeshStandardMaterial({
      name: 'Concrete_CutawaySlab',
      color: 0xffffff,
      map: textures.concreteCleanMap,
      roughness: 0.82,
      metalness: 0.02,
    }),
    concreteDado: new THREE.MeshStandardMaterial({
      name: 'Concrete_InteriorDado',
      color: 0xdce0e4,
      roughness: 0.76,
      metalness: 0.02,
    }),
    concreteColumn: new THREE.MeshStandardMaterial({
      name: 'Concrete_ColumnPaint',
      color: 0xe6eaee,
      roughness: 0.68,
      metalness: 0.02,
    }),
    concretePlinth: new THREE.MeshStandardMaterial({
      name: 'Concrete_PlinthBase',
      color: 0x5c6268,
      roughness: 0.82,
      metalness: 0.04,
    }),
    concreteStair: new THREE.MeshStandardMaterial({
      name: 'Concrete_Staircase',
      color: 0xc2c7cc,
      roughness: 0.8,
      metalness: 0.02,
    }),
    stairNosing: new THREE.MeshStandardMaterial({
      name: 'Stair_AntiSlipNosing',
      color: 0x3b4046,
      roughness: 0.65,
      metalness: 0.15,
    }),
    parkingFloor: new THREE.MeshStandardMaterial({
      name: 'Basement_ParkingFloor',
      color: 0xffffff,
      map: textures.parkingFloorMap,
      bumpMap: textures.parkingFloorBump,
      bumpScale: 0.018,
      roughness: 0.56,
      metalness: 0.04,
    }),
    rampSlope: new THREE.MeshStandardMaterial({
      name: 'Ramp_GroovedConcrete',
      color: 0xffffff,
      map: textures.rampSlopeMap,
      bumpMap: textures.rampSlopeBump,
      bumpScale: 0.055,
      roughness: 0.82,
      metalness: 0.02,
    }),
    rampApron: new THREE.MeshStandardMaterial({
      name: 'Ramp_AsphaltApron',
      color: 0xffffff,
      map: textures.rampApronMap,
      roughness: 0.88,
      metalness: 0.02,
    }),
    sidewalkTile: new THREE.MeshStandardMaterial({
      name: 'Sidewalk_ConcreteTiles',
      color: 0xffffff,
      map: textures.sidewalkTileMap,
      roughness: 0.84,
      metalness: 0.02,
    }),
    hazardChevron: new THREE.MeshStandardMaterial({
      name: 'Safety_HazardChevron',
      color: 0xffffff,
      map: textures.hazardChevronMap,
      roughness: 0.48,
      metalness: 0.05,
    }),
    blackRubber: new THREE.MeshStandardMaterial({
      name: 'Rubber_Black',
      color: 0x22252a,
      roughness: 0.78,
      metalness: 0.04,
    }),
    safetyYellow: new THREE.MeshStandardMaterial({
      name: 'Safety_Yellow',
      color: 0xf4c41c,
      roughness: 0.42,
      metalness: 0.05,
    }),
    brushedSteel: new THREE.MeshStandardMaterial({
      name: 'Lift_BrushedSteel',
      color: 0xffffff,
      map: textures.brushedSteelMap,
      roughness: 0.28,
      metalness: 0.82,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      name: 'Metal_DarkSteel',
      color: 0x3b4047,
      roughness: 0.36,
      metalness: 0.78,
    }),
    galvanizedDuct: new THREE.MeshStandardMaterial({
      name: 'MEP_GalvanizedDuct',
      color: 0xc2c8cf,
      roughness: 0.36,
      metalness: 0.72,
    }),
    ductFlange: new THREE.MeshStandardMaterial({
      name: 'MEP_DuctFlange',
      color: 0x8f969e,
      roughness: 0.42,
      metalness: 0.76,
    }),
    ductGrille: new THREE.MeshStandardMaterial({
      name: 'MEP_DuctGrille',
      color: 0x2d3238,
      roughness: 0.62,
      metalness: 0.45,
    }),
    fireRedPipe: new THREE.MeshStandardMaterial({
      name: 'MEP_FireSprinklerRed',
      color: 0xc92a2a,
      roughness: 0.32,
      metalness: 0.48,
    }),
    conduitGrey: new THREE.MeshStandardMaterial({
      name: 'MEP_ElectricalConduit',
      color: 0x6f7780,
      roughness: 0.42,
      metalness: 0.66,
    }),
    ledHousing: new THREE.MeshStandardMaterial({
      name: 'Lighting_AluminumHousing',
      color: 0xd6dce2,
      roughness: 0.32,
      metalness: 0.68,
    }),
    ledDiffuser: new THREE.MeshStandardMaterial({
      name: 'Lighting_LED_Diffuser',
      color: 0xfffdf5,
      emissive: 0xfff5db,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.0,
    }),
    fireDoorLeaf: new THREE.MeshStandardMaterial({
      name: 'Stairwell_FireDoor',
      color: 0xd0d5da,
      roughness: 0.48,
      metalness: 0.24,
    }),
    exitSign: new THREE.MeshStandardMaterial({
      name: 'Sign_EmergencyExit',
      color: 0xffffff,
      map: textures.exitSignMap,
      emissive: 0x16a34a,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    }),
    liftDisplay: new THREE.MeshStandardMaterial({
      name: 'Lift_FloorDisplay',
      color: 0xffffff,
      map: textures.liftDisplayMap,
      emissive: 0x3b2c0a,
      emissiveIntensity: 0.5,
      roughness: 0.28,
    }),
    mirrorGlass: new THREE.MeshStandardMaterial({
      name: 'Safety_ConvexMirror',
      color: 0xe2e8f0,
      roughness: 0.08,
      metalness: 0.96,
    }),
    darkVoid: new THREE.MeshStandardMaterial({
      name: 'Shaft_InteriorDark',
      color: 0x2a2d32,
      roughness: 0.92,
      metalness: 0.05,
    }),
  };
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material | THREE.Material[],
  name: string,
  shadow = true
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Creates a sculpted rectangular terrain prism whose top face has subtle organic earth relief
 * while its 4 vertical cutaway flanks map cleanly to the stratified soil texture.
 */
function createSculptedSoilBlock(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  bottomY: number,
  topY: number,
  mat: MaterialPalette,
  name: string,
  reliefAmplitude = 0.16,
  flattenEdges: { west?: boolean; east?: boolean; north?: boolean; south?: boolean } = {}
): THREE.Group {
  const group = new THREE.Group();
  group.name = name;

  const w = maxX - minX;
  const d = maxZ - minZ;
  const h = topY - bottomY;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  const segX = Math.max(4, Math.round(w / 1.2));
  const segZ = Math.max(4, Math.round(d / 1.2));

  // Relief helper returning Y height at any world (x, z)
  const heightAt = (wx: number, wz: number): number => {
    if (reliefAmplitude <= 0) return topY;
    const u = (wx - minX) / w;
    const v = (wz - minZ) / d;
    let fade = 1.0;
    if (flattenEdges.west) fade *= Math.min(1, u / 0.25);
    if (flattenEdges.east) fade *= Math.min(1, (1 - u) / 0.25);
    if (flattenEdges.north) fade *= Math.min(1, v / 0.25);
    if (flattenEdges.south) fade *= Math.min(1, (1 - v) / 0.25);

    const wave =
      Math.sin(wx * 0.42 + 0.7) * Math.cos(wz * 0.35 - 0.4) * 0.55 +
      Math.sin(wx * 0.85 - wz * 0.6) * 0.28 +
      Math.cos(wz * 0.9 + 1.2) * 0.17;
    return topY + (wave * 0.5 + 0.35) * reliefAmplitude * fade;
  };

  // Top soil surface mesh
  const topGeo = new THREE.PlaneGeometry(w, d, segX, segZ);
  topGeo.rotateX(-Math.PI / 2);
  const pos = topGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    pos.setY(i, heightAt(cx + lx, cz + lz));
  }
  topGeo.computeVertexNormals();
  const topMesh = new THREE.Mesh(topGeo, mat.topsoil);
  topMesh.name = `${name}_Topsoil`;
  topMesh.position.set(cx, 0, cz);
  topMesh.receiveShadow = true;
  topMesh.castShadow = true;
  group.add(topMesh);

  // Build 4 vertical stratified soil side skirts that meet the undulating top edge seamlessly
  const buildSideWall = (
    p0: [number, number],
    p1: [number, number],
    segments: number,
    wallName: string
  ) => {
    const verts: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const wx = p0[0] + (p1[0] - p0[0]) * t;
      const wz = p0[1] + (p1[1] - p0[1]) * t;
      const ty = heightAt(wx, wz);

      // Top vertex
      verts.push(wx, ty, wz);
      uvs.push((t * len) / 8.0, 1.0);
      // Bottom vertex
      verts.push(wx, bottomY, wz);
      uvs.push((t * len) / 8.0, 0.0);

      if (i < segments) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const dIdx = a + 3;
        indices.push(a, b, c, c, b, dIdx);
      }
    }

    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    wallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    wallGeo.setIndex(indices);
    wallGeo.computeVertexNormals();

    const wallMesh = new THREE.Mesh(wallGeo, mat.soilStrata);
    wallMesh.name = wallName;
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    group.add(wallMesh);
  };

  // Counter-clockwise outer winding (normals point outward)
  buildSideWall([minX, maxZ], [maxX, maxZ], segX, `${name}_SouthFace`);
  buildSideWall([maxX, maxZ], [maxX, minZ], segZ, `${name}_EastFace`);
  buildSideWall([maxX, minZ], [minX, minZ], segX, `${name}_NorthFace`);
  buildSideWall([minX, minZ], [minX, maxZ], segZ, `${name}_WestFace`);

  // Solid bottom cap so GLB is watertight from underneath
  const botGeo = new THREE.PlaneGeometry(w, d);
  botGeo.rotateX(Math.PI / 2);
  const botMesh = new THREE.Mesh(botGeo, mat.soilStrata);
  botMesh.name = `${name}_Bottom`;
  botMesh.position.set(cx, bottomY, cz);
  group.add(botMesh);

  // Guard against zero-height warning
  void h;
  return group;
}

/**
 * 1. Stratified geological cutaway earth block surrounding the basement & beneath the foundation slab.
 */
function buildTerrainCutaway(mat: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Terrain_Cutaway';

  const { soilBottomY, slabThickness, groundY, halfX, halfZ } = BASEMENT_DIMS;
  const { minX, maxX, minZ, maxZ, eastFlankCutZ } = TERRAIN_BOUNDS;
  const subSlabTopY = -slabThickness;

  // A. Sub-foundation earth layer directly beneath the main parking slab (exposed on +Z and +X cutaway)
  group.add(
    createSculptedSoilBlock(
      -halfX,
      halfX,
      -halfZ,
      halfZ,
      soilBottomY,
      subSlabTopY,
      mat,
      'Soil_SubFoundation',
      0
    )
  );

  // B. West earth flank (outside the west ramp & sidewalk)
  group.add(
    createSculptedSoilBlock(
      minX,
      RAMP_SPEC.outerWallMinX,
      minZ,
      maxZ,
      soilBottomY,
      groundY,
      mat,
      'Soil_WestFlank',
      0.24,
      { east: true }
    )
  );

  // C. Solid earth fill directly underneath the sloped ramp and upper asphalt apron (so front-left cutaway shows rich soil strata under the ramp!)
  const rampSubGroup = new THREE.Group();
  rampSubGroup.name = 'Soil_UnderRamp';
  const rMinX = RAMP_SPEC.outerWallMinX;
  const rMaxX = -halfX;
  const slices = 28;
  const z0 = RAMP_SPEC.slopeStartZ;
  const z1 = RAMP_SPEC.apronEndZ;

  // Build watertight soil wedge under ramp from z0 to z1
  const buildRampSoilSide = (xPos: number, flip: boolean, sideName: string) => {
    const verts: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= slices; i++) {
      const t = i / slices;
      const wz = z0 + (z1 - z0) * t;
      const topY = Math.max(soilBottomY + 0.2, getRampHeightAtZ(wz) - 0.36);
      verts.push(xPos, topY, wz);
      uvs.push((t * (z1 - z0)) / 8, (topY - soilBottomY) / 5.7);
      verts.push(xPos, soilBottomY, wz);
      uvs.push((t * (z1 - z0)) / 8, 0);
      if (i < slices) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        if (flip) indices.push(a, c, b, c, d, b);
        else indices.push(a, b, c, c, b, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat.soilStrata);
    m.name = sideName;
    m.receiveShadow = true;
    m.castShadow = true;
    rampSubGroup.add(m);
  };
  buildRampSoilSide(rMinX, true, 'Soil_UnderRamp_West');
  buildRampSoilSide(rMaxX, false, 'Soil_UnderRamp_East');

  // Front (+Z) cutaway cliff face directly under the upper asphalt ramp apron!
  const apronFaceH = groundY - 0.32 - soilBottomY;
  addBox(
    rampSubGroup,
    rMaxX - rMinX,
    apronFaceH,
    RAMP_SPEC.apronEndZ - RAMP_SPEC.apronStartZ + 0.3,
    (rMinX + rMaxX) / 2,
    soilBottomY + apronFaceH / 2,
    (RAMP_SPEC.apronStartZ + RAMP_SPEC.apronEndZ) / 2 - 0.15,
    mat.soilStrata,
    'Soil_UnderApron_Block'
  );

  // Earth sub-base under the lower ramp tunnel landing (-14.55..-8.55)
  group.add(
    createSculptedSoilBlock(
      rMinX,
      rMaxX,
      -halfZ,
      RAMP_SPEC.slopeStartZ,
      soilBottomY,
      subSlabTopY,
      mat,
      'Soil_UnderTunnel',
      0
    )
  );
  group.add(rampSubGroup);

  // D. North / Back earth block behind the basement, ramp tunnel, lift shaft, and stairwell
  group.add(
    createSculptedSoilBlock(
      RAMP_SPEC.outerWallMinX,
      maxX,
      minZ,
      -halfZ,
      soilBottomY,
      groundY,
      mat,
      'Soil_NorthBackFlank',
      0.22,
      { south: true }
    )
  );

  // E. Earth roof cover tucked over the very back of the ramp tunnel bay (-14.55..-11.35) so the tunnel portal & hazard lintel stay clearly visible!
  group.add(
    createSculptedSoilBlock(
      RAMP_SPEC.outerWallMinX,
      -halfX,
      -halfZ,
      -11.35,
      3.55,
      groundY,
      mat,
      'Soil_TunnelOverburden',
      0.12,
      { south: true, east: true }
    )
  );

  // F. East-rear earth flank framing the right side of the emergency stairwell (cut cleanly at z = eastFlankCutZ)
  group.add(
    createSculptedSoilBlock(
      halfX,
      maxX,
      -halfZ,
      eastFlankCutZ,
      soilBottomY,
      groundY,
      mat,
      'Soil_EastRearFlank',
      0.2,
      { west: true, south: true }
    )
  );

  return group;
}

/**
 * 2. Main Basement Reinforced Concrete Shell (raft slab, cutaway curbs, retaining walls, soffit beams).
 */
function buildConcreteStructure(mat: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Structure_Shell';

  const {
    widthX,
    lengthZ,
    halfX,
    halfZ,
    wallThickness,
    slabThickness,
    groundY,
    ceilingY,
    interiorMinX,
    interiorMaxX,
    interiorMinZ,
    interiorMaxZ,
  } = BASEMENT_DIMS;

  // Main structural concrete raft foundation slab (23.0 m × 0.65 m × 29.1 m)
  addBox(
    group,
    widthX,
    slabThickness,
    lengthZ,
    0,
    -slabThickness / 2,
    0,
    mat.concreteSlab,
    'Foundation_Raft_Slab'
  );

  // Crisp cutaway perimeter curb lip along the exposed front (+Z) and east (+X) slab edges
  addBox(
    group,
    widthX,
    0.24,
    wallThickness,
    0,
    0.12,
    halfZ - wallThickness / 2,
    mat.concreteSlab,
    'Cutaway_SouthCurb'
  );
  addBox(
    group,
    wallThickness,
    0.24,
    lengthZ - 7.1,
    halfX - wallThickness / 2,
    0.12,
    halfZ - (lengthZ - 7.1) / 2,
    mat.concreteSlab,
    'Cutaway_EastCurb'
  );

  // High-resolution painted basement parking floor plane (offset +0.015 on Y to prevent Z-fighting)
  const floorW = interiorMaxX - interiorMinX;
  const floorD = interiorMaxZ - interiorMinZ;
  const floorGeo = new THREE.PlaneGeometry(floorW, floorD);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, mat.parkingFloor);
  floorMesh.name = 'Parking_Floor_Surface';
  floorMesh.position.set(0, 0.015, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // --- WEST RETAINING WALL (Separating basement hall from West Ramp) ---
  const westWallX = -halfX + wallThickness / 2;
  // Section 1: Main wall south of ramp portal (z = -8.65 to +14.55)
  const westMainLen = halfZ - RAMP_SPEC.portalMaxZ;
  const westMainCenterZ = (RAMP_SPEC.portalMaxZ + halfZ) / 2;
  addBox(
    group,
    wallThickness,
    groundY,
    westMainLen,
    westWallX,
    groundY / 2,
    westMainCenterZ,
    mat.concreteWall,
    'Wall_WestRetaining_Main'
  );

  // Bright painted lower interior concrete dado along the west wall (visible under MEP rack in mockup)
  addBox(
    group,
    0.04,
    2.1,
    westMainLen - 0.1,
    interiorMinX + 0.02,
    1.05,
    westMainCenterZ,
    mat.concreteDado,
    'Wall_WestInterior_Dado',
    false
  );

  // Top cutaway concrete coping cap along the west wall
  addBox(
    group,
    wallThickness + 0.06,
    0.12,
    westMainLen,
    westWallX,
    groundY + 0.04,
    westMainCenterZ,
    mat.concreteSlab,
    'Wall_WestRetaining_Cap'
  );

  // Section 2: North pier beside ramp portal (-14.55 to -13.65)
  const northPierLen = RAMP_SPEC.portalMinZ - -halfZ;
  addBox(
    group,
    wallThickness,
    groundY,
    northPierLen,
    westWallX,
    groundY / 2,
    -halfZ + northPierLen / 2,
    mat.concreteWall,
    'Wall_WestRetaining_NorthPier'
  );

  // Section 3: Lintel wall above ramp portal opening (y = 2.75 to 4.0)
  const portalSpanZ = RAMP_SPEC.portalMaxZ - RAMP_SPEC.portalMinZ;
  const portalCenterZ = (RAMP_SPEC.portalMinZ + RAMP_SPEC.portalMaxZ) / 2;
  const lintelH = groundY - RAMP_SPEC.portalHeightY;
  addBox(
    group,
    wallThickness,
    lintelH,
    portalSpanZ,
    westWallX,
    RAMP_SPEC.portalHeightY + lintelH / 2,
    portalCenterZ,
    mat.concreteWall,
    'Wall_WestPortal_Lintel'
  );

  // Black-and-yellow diagonal hazard clearance beam across the ramp portal lintel!
  addBox(
    group,
    wallThickness + 0.08,
    RAMP_SPEC.portalLintelHeightY,
    portalSpanZ + 0.08,
    westWallX,
    RAMP_SPEC.portalHeightY + RAMP_SPEC.portalLintelHeightY / 2,
    portalCenterZ,
    mat.hazardChevron,
    'RampPortal_HazardBeam'
  );

  // Vertical black-and-yellow hazard bumper guard on the front-south jamb of the ramp portal!
  addBox(
    group,
    wallThickness + 0.12,
    1.55,
    0.42,
    westWallX,
    0.775,
    RAMP_SPEC.portalMaxZ + 0.16,
    mat.hazardChevron,
    'RampPortal_HazardJamb'
  );

  // --- NORTH / BACK RETAINING WALL (z = -14.55 to -14.15) ---
  addBox(
    group,
    widthX,
    groundY,
    wallThickness,
    0,
    groundY / 2,
    -halfZ + wallThickness / 2,
    mat.concreteWall,
    'Wall_NorthRetaining'
  );
  addBox(
    group,
    widthX,
    0.12,
    wallThickness + 0.06,
    0,
    groundY + 0.04,
    -halfZ + wallThickness / 2,
    mat.concreteSlab,
    'Wall_NorthRetaining_Cap'
  );

  // Cutaway concrete perimeter beam / partial ceiling soffit along the back and west walls (3.60 m plafon)
  addBox(
    group,
    1.55,
    groundY - ceilingY,
    lengthZ,
    interiorMinX + 0.775,
    ceilingY + (groundY - ceilingY) / 2,
    0,
    mat.concreteSlab,
    'Ceiling_WestCutaway_Soffit'
  );
  addBox(
    group,
    widthX - 1.55,
    groundY - ceilingY,
    1.65,
    0.775,
    ceilingY + (groundY - ceilingY) / 2,
    interiorMinZ + 0.825,
    mat.concreteSlab,
    'Ceiling_NorthCutaway_Soffit'
  );

  return group;
}

/**
 * 3. West Vehicle Ramp (~15 m × 5 m sloped chute, dark asphalt top apron with arrows,
 * tiled sidewalk, stepped outer retaining wall, and covered lower tunnel bay).
 */
function buildWestRamp(mat: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Ramp_West';

  const {
    roadMinX,
    roadMaxX,
    outerWallMinX,
    outerWallMaxX,
    sidewalkMinX,
    sidewalkMaxX,
    lowerLandingMinZ,
    lowerLandingMaxZ,
    slopeStartZ,
    slopeEndZ,
    apronStartZ,
    apronEndZ,
    widthX,
  } = RAMP_SPEC;
  const roadCenterX = (roadMinX + roadMaxX) / 2;
  const { groundY, slabThickness } = BASEMENT_DIMS;

  // A. Lower tunnel landing floor slab & driving deck (-14.15..-8.55, y = 0)
  const lowerLen = lowerLandingMaxZ - lowerLandingMinZ;
  const lowerCz = (lowerLandingMinZ + lowerLandingMaxZ) / 2;
  addBox(
    group,
    widthX + 0.5,
    slabThickness,
    lowerLen + 0.5,
    roadCenterX - 0.1,
    -slabThickness / 2,
    lowerCz,
    mat.concreteSlab,
    'Ramp_LowerLanding_Slab'
  );
  // Tunnel ceiling deck above the very back of the lower landing
  addBox(
    group,
    widthX + 0.6,
    0.38,
    3.45,
    roadCenterX - 0.1,
    3.42,
    -12.82,
    mat.concreteWall,
    'Ramp_TunnelCeiling'
  );
  // Dark interior tunnel recessed shadow wall along back-north end
  addBox(
    group,
    widthX + 0.8,
    groundY + slabThickness,
    0.42,
    roadCenterX - 0.2,
    (groundY - slabThickness) / 2,
    -BASEMENT_DIMS.halfZ + 0.2,
    mat.concreteWall,
    'Ramp_TunnelBackWall'
  );
  // Prominent black-and-yellow diagonal hazard clearance beam across the ramp tunnel mouth (AKSES RAMP KELUAR)
  addBox(
    group,
    widthX + 0.1,
    0.42,
    0.26,
    roadCenterX,
    2.96,
    -11.2,
    mat.hazardChevron,
    'Ramp_TunnelMouth_HazardBar'
  );
  // Concrete lintel header above the tunnel mouth hazard bar
  addBox(
    group,
    widthX + 0.2,
    0.66,
    0.32,
    roadCenterX,
    3.52,
    -11.2,
    mat.concreteWall,
    'Ramp_TunnelMouth_Header'
  );
  // Vertical black-and-yellow hazard bumper pillar on the left-outer tunnel mouth corner (matching mockup!)
  addBox(
    group,
    0.42,
    1.75,
    0.42,
    roadMinX + 0.18,
    0.875,
    -11.15,
    mat.hazardChevron,
    'Ramp_TunnelMouth_HazardPillar'
  );

  // B. Smoothly curved sloped concrete ramp deck (z = -8.55 -> +6.45, y = 0 -> 4.0)
  const segments = 36;
  const deckThickness = 0.36;
  const topVerts: number[] = [];
  const topUvs: number[] = [];
  const topIdx: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = slopeStartZ + (slopeEndZ - slopeStartZ) * t;
    const y = getRampHeightAtZ(z) + 0.015;
    topVerts.push(roadMinX, y, z);
    topUvs.push(0, t);
    topVerts.push(roadMaxX, y, z);
    topUvs.push(1, t);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      topIdx.push(a, c, b, c, d, b);
    }
  }
  const slopeGeo = new THREE.BufferGeometry();
  slopeGeo.setAttribute('position', new THREE.Float32BufferAttribute(topVerts, 3));
  slopeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUvs, 2));
  slopeGeo.setIndex(topIdx);
  slopeGeo.computeVertexNormals();
  const slopeMesh = new THREE.Mesh(slopeGeo, mat.rampSlope);
  slopeMesh.name = 'Ramp_SlopedDeck_Surface';
  slopeMesh.receiveShadow = true;
  slopeMesh.castShadow = true;
  group.add(slopeMesh);

  // Structural concrete underside & edge curbs following the ramp profile
  for (const curbX of [roadMinX + 0.14, roadMaxX - 0.14]) {
    const curbVerts: number[] = [];
    const curbIdx: number[] = [];
    const cw = 0.14;
    const ch = 0.18;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const z = slopeStartZ + (slopeEndZ - slopeStartZ) * t;
      const y = getRampHeightAtZ(z);
      // 4 profile corners: bottom-left, bottom-right, top-right, top-left
      curbVerts.push(
        curbX - cw,
        y - deckThickness,
        z,
        curbX + cw,
        y - deckThickness,
        z,
        curbX + cw,
        y + ch,
        z,
        curbX - cw,
        y + ch,
        z
      );
      if (i < segments) {
        const base = i * 4;
        const next = (i + 1) * 4;
        // Top face
        curbIdx.push(base + 3, next + 3, base + 2, next + 3, next + 2, base + 2);
        // Inner/outer vertical faces
        curbIdx.push(base + 1, base + 2, next + 1, base + 2, next + 2, next + 1);
        curbIdx.push(base + 0, next + 0, base + 3, next + 0, next + 3, base + 3);
      }
    }
    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbVerts, 3));
    cGeo.setIndex(curbIdx);
    cGeo.computeVertexNormals();
    const cMesh = new THREE.Mesh(cGeo, mat.concreteSlab);
    cMesh.name = curbX < roadCenterX ? 'Ramp_OuterCurb' : 'Ramp_InnerCurb';
    cMesh.castShadow = true;
    cMesh.receiveShadow = true;
    group.add(cMesh);
  }

  // C. Upper Dark Asphalt Entry/Exit Apron (z = +6.45 -> +14.55, y = 4.0)
  const apronLen = apronEndZ - apronStartZ;
  const apronCz = (apronStartZ + apronEndZ) / 2;
  addBox(
    group,
    widthX,
    0.34,
    apronLen,
    roadCenterX,
    groundY - 0.17,
    apronCz,
    mat.concreteSlab,
    'Ramp_Apron_BaseSlab'
  );
  const apronGeo = new THREE.PlaneGeometry(widthX, apronLen);
  apronGeo.rotateX(-Math.PI / 2);
  const apronMesh = new THREE.Mesh(apronGeo, mat.rampApron);
  apronMesh.name = 'Ramp_UpperAsphalt_Apron';
  apronMesh.position.set(roadCenterX, groundY + 0.015, apronCz);
  apronMesh.receiveShadow = true;
  group.add(apronMesh);

  // Tiled concrete sidewalk strip flanking the outer west edge of the upper apron (matching mockup)
  const swW = sidewalkMaxX - sidewalkMinX;
  const swCx = (sidewalkMinX + sidewalkMaxX) / 2;
  addBox(
    group,
    swW,
    0.22,
    apronLen,
    swCx,
    groundY + 0.04,
    apronCz,
    mat.concreteSlab,
    'Ramp_Sidewalk_CurbBase'
  );
  const swGeo = new THREE.PlaneGeometry(swW, apronLen);
  swGeo.rotateX(-Math.PI / 2);
  const swMesh = new THREE.Mesh(swGeo, mat.sidewalkTile);
  swMesh.name = 'Ramp_Sidewalk_Tiles';
  swMesh.position.set(swCx, groundY + 0.16, apronCz);
  swMesh.receiveShadow = true;
  group.add(swMesh);

  // Raised concrete edge curb separating the asphalt apron from the parking cutaway edge on the east
  addBox(
    group,
    0.34,
    0.22,
    apronLen,
    roadMaxX + 0.17,
    groundY + 0.11,
    apronCz,
    mat.concreteSlab,
    'Ramp_Apron_EastCurb'
  );

  // D. Outer West Retaining Wall flanking the ramp chute (z = -14.55 -> +6.85)
  const outerWallW = outerWallMaxX - outerWallMinX;
  const outerWallCx = (outerWallMinX + outerWallMaxX) / 2;
  const outerWallMinZ = -BASEMENT_DIMS.halfZ;
  const outerWallMaxZ = apronStartZ + 0.4;
  const outerWallLen = outerWallMaxZ - outerWallMinZ;
  addBox(
    group,
    outerWallW,
    groundY + 0.18,
    outerWallLen,
    outerWallCx,
    (groundY + 0.18) / 2,
    (outerWallMinZ + outerWallMaxZ) / 2,
    mat.concreteWall,
    'Ramp_OuterRetainingWall'
  );
  // Concrete top coping cap along the outer ramp wall
  addBox(
    group,
    outerWallW + 0.1,
    0.12,
    outerWallLen,
    outerWallCx,
    groundY + 0.22,
    (outerWallMinZ + outerWallMaxZ) / 2,
    mat.concreteSlab,
    'Ramp_OuterRetainingWall_Cap'
  );

  return group;
}

/**
 * 4. Hollow Lift Shaft Core (2.7 m × 2.9 m) with brushed stainless steel double doors,
 * digital B1 display, call button panel, and interior elevator guide rails.
 */
function buildLiftShaft(mat: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Lift_Shaft';

  const {
    widthX,
    depthZ,
    wallThickness,
    heightY,
    centerX,
    centerZ,
    minX,
    maxX,
    minZ,
    maxZ,
    doorWidth,
    doorHeight,
  } = LIFT_SHAFT_SPEC;

  // Back (-Z), West (-X), and East (+X) solid shaft walls rising to y = 4.45 m
  addBox(
    group,
    widthX,
    heightY,
    wallThickness,
    centerX,
    heightY / 2,
    minZ + wallThickness / 2,
    mat.concreteWall,
    'LiftShaft_BackWall'
  );
  addBox(
    group,
    wallThickness,
    heightY,
    depthZ,
    minX + wallThickness / 2,
    heightY / 2,
    centerZ,
    mat.concreteWall,
    'LiftShaft_WestWall'
  );
  addBox(
    group,
    wallThickness,
    heightY,
    depthZ,
    maxX - wallThickness / 2,
    heightY / 2,
    centerZ,
    mat.concreteWall,
    'LiftShaft_EastWall'
  );

  // Front (+Z) shaft wall with clean doorway opening (left pier, right pier, upper header)
  const frontZ = maxZ - wallThickness / 2;
  const sidePierW = (widthX - doorWidth) / 2;
  addBox(
    group,
    sidePierW,
    heightY,
    wallThickness,
    minX + sidePierW / 2,
    heightY / 2,
    frontZ,
    mat.concreteWall,
    'LiftShaft_FrontLeftPier'
  );
  addBox(
    group,
    sidePierW,
    heightY,
    wallThickness,
    maxX - sidePierW / 2,
    heightY / 2,
    frontZ,
    mat.concreteWall,
    'LiftShaft_FrontRightPier'
  );
  const headerH = heightY - doorHeight;
  addBox(
    group,
    doorWidth,
    headerH,
    wallThickness,
    centerX,
    doorHeight + headerH / 2,
    frontZ,
    mat.concreteWall,
    'LiftShaft_FrontHeader'
  );

  // Clean cutaway concrete coping rim around top of shaft
  const capY = heightY + 0.04;
  addBox(group, widthX + 0.04, 0.08, wallThickness + 0.04, centerX, capY, minZ + wallThickness / 2, mat.concreteSlab, 'LiftShaft_CapBack');
  addBox(group, widthX + 0.04, 0.08, wallThickness + 0.04, centerX, capY, maxZ - wallThickness / 2, mat.concreteSlab, 'LiftShaft_CapFront');
  addBox(group, wallThickness + 0.04, 0.08, depthZ, minX + wallThickness / 2, capY, centerZ, mat.concreteSlab, 'LiftShaft_CapWest');
  addBox(group, wallThickness + 0.04, 0.08, depthZ, maxX - wallThickness / 2, capY, centerZ, mat.concreteSlab, 'LiftShaft_CapEast');

  // Interior hoistway dark pit floor & twin vertical steel elevator guide rails (visible from above!)
  addBox(
    group,
    widthX - wallThickness * 2,
    0.06,
    depthZ - wallThickness * 2,
    centerX,
    0.03,
    centerZ,
    mat.darkVoid,
    'LiftShaft_PitFloor',
    false
  );
  for (const railX of [minX + wallThickness + 0.08, maxX - wallThickness - 0.08]) {
    addBox(group, 0.07, heightY - 0.1, 0.12, railX, heightY / 2, centerZ, mat.darkSteel, 'LiftShaft_GuideRail', false);
  }

  // Dark steel doorway portal reveal (left jamb, right jamb, transom, stainless threshold sill)
  const frameZ = maxZ - 0.04;
  addBox(group, 0.09, doorHeight, 0.28, centerX - doorWidth / 2 + 0.045, doorHeight / 2, frameZ, mat.darkSteel, 'Lift_DoorJambLeft');
  addBox(group, 0.09, doorHeight, 0.28, centerX + doorWidth / 2 - 0.045, doorHeight / 2, frameZ, mat.darkSteel, 'Lift_DoorJambRight');
  addBox(group, doorWidth, 0.1, 0.28, centerX, doorHeight - 0.05, frameZ, mat.darkSteel, 'Lift_DoorTransom');
  addBox(group, doorWidth + 0.12, 0.03, 0.34, centerX, 0.025, maxZ - 0.05, mat.brushedSteel, 'Lift_ThresholdSill', false);

  // Center-opening brushed stainless steel double doors (recessed cleanly inside reveal)
  addBox(
    group,
    doorWidth - 0.16,
    doorHeight - 0.1,
    0.06,
    centerX,
    (doorHeight - 0.1) / 2 + 0.02,
    maxZ - 0.14,
    mat.brushedSteel,
    'Lift_StainlessDoubleDoors'
  );

  // Illuminated floor display ("B1 ▲") centered above the elevator door
  addBox(
    group,
    0.52,
    0.2,
    0.05,
    centerX,
    doorHeight + 0.28,
    maxZ + 0.025,
    mat.liftDisplay,
    'Lift_FloorIndicator'
  );

  // Stainless steel elevator call button faceplate on right jamb
  addBox(
    group,
    0.16,
    0.34,
    0.03,
    centerX + doorWidth / 2 + 0.26,
    1.15,
    maxZ + 0.015,
    mat.brushedSteel,
    'Lift_CallButtonPlate',
    false
  );
  addBox(
    group,
    0.05,
    0.05,
    0.02,
    centerX + doorWidth / 2 + 0.26,
    1.21,
    maxZ + 0.032,
    mat.ledDiffuser,
    'Lift_CallButtonUp',
    false
  );
  addBox(
    group,
    0.05,
    0.05,
    0.02,
    centerX + doorWidth / 2 + 0.26,
    1.09,
    maxZ + 0.032,
    mat.safetyYellow,
    'Lift_CallButtonDown',
    false
  );

  return group;
}

/**
 * 5. Emergency Stairwell (3.7 m × 6.7 m) in the back-right corner with architectural cutaway,
 * two-flight concrete staircase, steel handrails & balusters, fire exit door, and green EXIT sign.
 */
function buildEmergencyStairwell(mat: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Emergency_Stairwell';

  const {
    widthX,
    depthZ,
    wallThickness,
    heightY,
    minX,
    maxX,
    minZ,
    maxZ,
    doorCenterX,
    doorWidth,
    doorHeight,
    landingY,
  } = STAIRWELL_SPEC;

  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;

  // West wall of stairwell (facing Lift Lobby) — full height
  addBox(
    group,
    wallThickness,
    heightY,
    depthZ,
    minX + wallThickness / 2,
    heightY / 2,
    centerZ,
    mat.concreteWall,
    'Stairwell_WestWall'
  );

  // North back wall of stairwell — full height
  addBox(
    group,
    widthX,
    heightY,
    wallThickness,
    centerX,
    heightY / 2,
    minZ + wallThickness / 2,
    mat.concreteWall,
    'Stairwell_NorthWall'
  );

  // East outer wall — architectural cutaway: full height at rear (-14.15..-11.2), stepped corner pier at front so interior stairs are super visible!
  const eastRearLen = 3.0;
  addBox(
    group,
    wallThickness,
    heightY,
    eastRearLen,
    maxX - wallThickness / 2,
    heightY / 2,
    minZ + eastRearLen / 2,
    mat.concreteWall,
    'Stairwell_EastRearWall'
  );
  // Corner structural frame column & top lintel beam on the cutaway east-front corner (matching mockup!)
  addBox(
    group,
    0.34,
    heightY,
    0.34,
    maxX - 0.17,
    heightY / 2,
    maxZ - 0.17,
    mat.concreteSlab,
    'Stairwell_CutawayCornerColumn'
  );
  addBox(
    group,
    wallThickness,
    0.36,
    depthZ - eastRearLen,
    maxX - wallThickness / 2,
    heightY - 0.18,
    minZ + eastRearLen + (depthZ - eastRearLen) / 2,
    mat.concreteSlab,
    'Stairwell_EastTopBeam'
  );

  // Front (+Z) wall with Fire Exit Doorway opening on the west half, and cutaway viewing aperture on the east half!
  const frontZ = maxZ - wallThickness / 2;
  const doorLeftX = doorCenterX - doorWidth / 2;
  const doorRightX = doorCenterX + doorWidth / 2;

  // Left pier beside door
  const leftPierW = doorLeftX - minX;
  addBox(
    group,
    leftPierW,
    heightY,
    wallThickness,
    minX + leftPierW / 2,
    heightY / 2,
    frontZ,
    mat.concreteWall,
    'Stairwell_FrontLeftPier'
  );
  // Header wall above exit door
  addBox(
    group,
    doorWidth + 0.45,
    heightY - doorHeight,
    wallThickness,
    doorCenterX + 0.15,
    doorHeight + (heightY - doorHeight) / 2,
    frontZ,
    mat.concreteWall,
    'Stairwell_FrontDoorHeader'
  );
  // Mid mullion pier right of exit door (separating door from open stair cutaway!)
  addBox(
    group,
    0.36,
    heightY,
    wallThickness,
    doorRightX + 0.18,
    heightY / 2,
    frontZ,
    mat.concreteWall,
    'Stairwell_FrontMidPier'
  );

  // Fire-rated steel exit door assembly (3-piece hollow steel frame so light-grey door leaf is clearly visible!)
  const fThick = 0.08;
  addBox(group, fThick, doorHeight, 0.28, doorCenterX - doorWidth / 2 + fThick / 2, doorHeight / 2, frontZ, mat.darkSteel, 'Stairwell_DoorFrameLeft');
  addBox(group, fThick, doorHeight, 0.28, doorCenterX + doorWidth / 2 - fThick / 2, doorHeight / 2, frontZ, mat.darkSteel, 'Stairwell_DoorFrameRight');
  addBox(group, doorWidth + 0.08, fThick, 0.28, doorCenterX, doorHeight - fThick / 2, frontZ, mat.darkSteel, 'Stairwell_DoorFrameTop');
  addBox(group, doorWidth - fThick * 2, doorHeight - fThick, 0.07, doorCenterX, (doorHeight - fThick) / 2, maxZ - 0.1, mat.fireDoorLeaf, 'Stairwell_FireDoorLeaf');
  // Recessed vision window & stainless lever/push bar on the front face of the door leaf
  addBox(group, 0.22, 0.52, 0.03, doorCenterX + 0.22, 1.48, maxZ - 0.055, mat.darkSteel, 'Stairwell_DoorVisionWindow', false);
  addBox(group, 0.66, 0.045, 0.05, doorCenterX - 0.06, 1.02, maxZ - 0.035, mat.brushedSteel, 'Stairwell_DoorPanicBar', false);

  // Illuminated green EXIT sign above the fire door
  addBox(group, 0.54, 0.22, 0.07, doorCenterX, doorHeight + 0.28, maxZ + 0.04, mat.exitSign, 'Stairwell_ExitSign');

  // --- TWO-FLIGHT CONCRETE STAIRCASE ---
  const steps = computeStairSteps();
  for (const step of steps) {
    // Solid step tread & riser block
    addBox(
      group,
      step.widthX,
      step.riserY + 0.08,
      step.treadZ + 0.03,
      step.x,
      step.y - (step.riserY + 0.08) / 2,
      step.z,
      mat.concreteStair,
      `Stair_Step_${step.index + 1}`
    );
    // Dark anti-slip nosing strip on leading edge of each tread
    const nosingZ = step.flight === 'lower' ? step.z + step.treadZ / 2 - 0.02 : step.z - step.treadZ / 2 + 0.02;
    addBox(
      group,
      step.widthX - 0.02,
      0.018,
      0.045,
      step.x,
      step.y + 0.006,
      nosingZ,
      mat.stairNosing,
      `Stair_Nosing_${step.index + 1}`,
      false
    );
  }

  // Mid-landing concrete slab at y = 2.0 m (spanning full inner stairwell width at north end)
  const innerW = widthX - wallThickness * 2;
  const landingDepth = 1.55;
  addBox(
    group,
    innerW,
    0.22,
    landingDepth,
    centerX,
    landingY - 0.11,
    minZ + wallThickness + landingDepth / 2,
    mat.concreteStair,
    'Stairwell_MidLanding'
  );

  // Upper exit landing slab at y = 4.0 m (east front corner)
  const upperFlightW = (innerW - 0.22) / 2;
  const upperLandingZ = maxZ - wallThickness - 0.58;
  addBox(
    group,
    upperFlightW,
    0.22,
    1.15,
    maxX - wallThickness - upperFlightW / 2,
    BASEMENT_DIMS.groundY - 0.11,
    upperLandingZ,
    mat.concreteStair,
    'Stairwell_UpperLanding'
  );

  // Sloped steel handrails & vertical balusters along both flights!
  const addRailingFlight = (
    pStart: THREE.Vector3,
    pEnd: THREE.Vector3,
    balusterCount: number,
    railName: string
  ) => {
    const railGroup = new THREE.Group();
    railGroup.name = railName;
    const dir = new THREE.Vector3().subVectors(pEnd, pStart);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(pStart, pEnd).multiplyScalar(0.5);

    // Top handrail bar
    const barGeo = new THREE.CylinderGeometry(0.024, 0.024, len, 10);
    const barMesh = new THREE.Mesh(barGeo, mat.darkSteel);
    barMesh.position.copy(mid);
    barMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    barMesh.castShadow = true;
    railGroup.add(barMesh);

    // Mid knee rail
    const midBar = new THREE.Mesh(barGeo, mat.darkSteel);
    midBar.position.copy(mid).add(new THREE.Vector3(0, -0.42, 0));
    midBar.quaternion.copy(barMesh.quaternion);
    railGroup.add(midBar);

    // Vertical balusters
    for (let i = 0; i <= balusterCount; i++) {
      const t = i / balusterCount;
      const bp = new THREE.Vector3().lerpVectors(pStart, pEnd, t);
      addBox(railGroup, 0.028, 0.92, 0.028, bp.x, bp.y - 0.46, bp.z, mat.darkSteel, `${railName}_Baluster_${i}`, false);
    }

    group.add(railGroup);
  };

  const lowerSteps = steps.filter((s) => s.flight === 'lower');
  const upperSteps = steps.filter((s) => s.flight === 'upper');
  const railHeight = 0.92;

  if (lowerSteps.length > 0 && upperSteps.length > 0) {
    const lFirst = lowerSteps[0];
    const lLast = lowerSteps[lowerSteps.length - 1];
    // Inner well railing on lower flight
    const lowerRailX = lFirst.x + lFirst.widthX / 2 - 0.05;
    addRailingFlight(
      new THREE.Vector3(lowerRailX, lFirst.y + railHeight, lFirst.z + lFirst.treadZ / 2),
      new THREE.Vector3(lowerRailX, lLast.y + railHeight, lLast.z - lLast.treadZ / 2),
      9,
      'Stair_LowerInnerRail'
    );

    const uFirst = upperSteps[0];
    const uLast = upperSteps[upperSteps.length - 1];
    // Inner well railing on upper flight
    const upperInnerRailX = uFirst.x - uFirst.widthX / 2 + 0.05;
    addRailingFlight(
      new THREE.Vector3(upperInnerRailX, uFirst.y + railHeight, uFirst.z - uFirst.treadZ / 2),
      new THREE.Vector3(upperInnerRailX, uLast.y + railHeight, uLast.z + uLast.treadZ / 2),
      9,
      'Stair_UpperInnerRail'
    );
    // Outer cutaway-side railing on upper flight (prominently visible through cutaway!)
    const upperOuterRailX = uFirst.x + uFirst.widthX / 2 - 0.05;
    addRailingFlight(
      new THREE.Vector3(upperOuterRailX, uFirst.y + railHeight, uFirst.z - uFirst.treadZ / 2),
      new THREE.Vector3(upperOuterRailX, uLast.y + railHeight, uLast.z + uLast.treadZ / 2),
      10,
      'Stair_UpperOuterRail'
    );
  }

  return group;
}

/**
 * 6. Four Structural Concrete Columns (2×2 Grid) with charcoal plinths,
 * black-and-yellow hazard stripe wraps, rubber corner guards, and ceiling capitals.
 */
function buildStructuralColumns(mat: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Structural_Columns';

  for (const col of STRUCTURAL_COLUMNS) {
    const colGroup = new THREE.Group();
    colGroup.name = `Column_${col.id}`;
    colGroup.position.set(col.x, 0, col.z);

    // 1. Dark concrete plinth base
    addBox(colGroup, col.width + 0.08, 0.18, col.depth + 0.08, 0, 0.09, 0, mat.concretePlinth, 'Plinth');

    // 2. Main structural column core
    addBox(colGroup, col.width, col.height - 0.18, col.depth, 0, 0.18 + (col.height - 0.18) / 2, 0, mat.concreteColumn, 'Shaft');

    // 3. Black-and-yellow diagonal hazard warning wrap (y = 0.22..1.16 m)
    addBox(colGroup, col.width + 0.025, 0.94, col.depth + 0.025, 0, 0.69, 0, mat.hazardChevron, 'HazardBand');

    // 4. Four vertical rubber corner impact guards around the hazard zone
    const cornerOffset = col.width / 2 + 0.015;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addBox(
          colGroup,
          0.07,
          0.98,
          0.07,
          sx * cornerOffset,
          0.69,
          sz * cornerOffset,
          mat.blackRubber,
          'CornerGuard',
          false
        );
      }
    }

    // 5. Structural concrete drop-panel capital at top (y = 3.52 m)
    addBox(colGroup, col.width + 0.24, 0.16, col.depth + 0.24, 0, col.height - 0.08, 0, mat.concreteSlab, 'DropCapital');

    group.add(colGroup);
  }

  return group;
}

/**
 * 7. Overhead MEP Systems (galvanized flanged HVAC ducts with louvers & hangers,
 * safety-red fire sprinkler main & branch piping, cable trays, and wall fire hose cabinet).
 */
function buildMepSystems(mat: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.name = 'MEP_Systems';

  const { ceilingY, interiorMinX, interiorMinZ } = BASEMENT_DIMS;

  // Helper to build a flanged rectangular HVAC duct segment with trapeze hanger rods
  const addHvacRun = (
    p1: [number, number, number],
    p2: [number, number, number],
    w: number,
    h: number,
    runName: string,
    grilleSide: '+x' | '+z' | 'none'
  ) => {
    const runGroup = new THREE.Group();
    runGroup.name = runName;
    const dx = p2[0] - p1[0];
    const dz = p2[2] - p1[2];
    const len = Math.hypot(dx, dz);
    const alongZ = Math.abs(dz) > Math.abs(dx);
    const cx = (p1[0] + p2[0]) / 2;
    const cy = (p1[1] + p2[1]) / 2;
    const cz = (p1[2] + p2[2]) / 2;

    addBox(
      runGroup,
      alongZ ? w : len,
      h,
      alongZ ? len : w,
      cx,
      cy,
      cz,
      mat.galvanizedDuct,
      `${runName}_Body`
    );

    // Flanged sheet-metal collar joints & dual threaded ceiling hanger rods every ~2.4 m
    const jointCount = Math.max(2, Math.floor(len / 2.4));
    for (let i = 0; i <= jointCount; i++) {
      const t = i / jointCount;
      const jx = p1[0] + dx * t;
      const jz = p1[2] + dz * t;
      addBox(
        runGroup,
        alongZ ? w + 0.06 : 0.06,
        h + 0.06,
        alongZ ? 0.06 : w + 0.06,
        jx,
        cy,
        jz,
        mat.ductFlange,
        `${runName}_Flange_${i}`,
        false
      );

      // Trapeze hanger rods up to ceilingY
      const rodH = Math.max(0.15, ceilingY - (cy - h / 2));
      const rodY = cy - h / 2 + rodH / 2;
      for (const side of [-1, 1]) {
        const rx = alongZ ? jx + side * (w / 2 + 0.04) : jx;
        const rz = alongZ ? jz : jz + side * (w / 2 + 0.04);
        addBox(runGroup, 0.02, rodH, 0.02, rx, rodY, rz, mat.darkSteel, `${runName}_HangerRod`, false);
      }
      // Bottom C-channel trapeze crossbar
      addBox(
        runGroup,
        alongZ ? w + 0.14 : 0.05,
        0.04,
        alongZ ? 0.05 : w + 0.14,
        jx,
        cy - h / 2 - 0.025,
        jz,
        mat.darkSteel,
        `${runName}_TrapezeBar`,
        false
      );
    }

    // Air supply diffuser grilles spaced along the visible face
    if (grilleSide !== 'none') {
      const grilleCount = Math.max(1, Math.floor(len / 4.2));
      for (let i = 0; i < grilleCount; i++) {
        const t = (i + 0.5) / grilleCount;
        const gx = p1[0] + dx * t;
        const gz = p1[2] + dz * t;
        if (grilleSide === '+x') {
          addBox(runGroup, 0.03, h * 0.62, 0.88, gx + w / 2 + 0.015, cy, gz, mat.ductGrille, `${runName}_Grille`, false);
        } else {
          addBox(runGroup, 0.88, h * 0.62, 0.03, gx, cy, gz + w / 2 + 0.015, mat.ductGrille, `${runName}_Grille`, false);
        }
      }
    }

    group.add(runGroup);
  };

  // Helper for cylindrical MEP pipes (red sprinkler or grey conduit) with flange collars
  const addPipeRun = (
    p1: [number, number, number],
    p2: [number, number, number],
    radius: number,
    material: THREE.Material,
    pipeName: string
  ) => {
    const v1 = new THREE.Vector3(...p1);
    const v2 = new THREE.Vector3(...p2);
    const dir = new THREE.Vector3().subVectors(v2, v1);
    const len = dir.length();
    if (len < 0.01) return;
    const mid = new THREE.Vector3().addVectors(v1, v2).multiplyScalar(0.5);

    const geo = new THREE.CylinderGeometry(radius, radius, len, 12);
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = pipeName;
    mesh.position.copy(mid);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    mesh.castShadow = true;
    group.add(mesh);

    // Joint elbow sphere at endpoints for crisp pipe turns
    const elbowGeo = new THREE.SphereGeometry(radius * 1.18, 10, 10);
    const elbow = new THREE.Mesh(elbowGeo, material);
    elbow.name = `${pipeName}_Joint`;
    elbow.position.copy(v2);
    group.add(elbow);
  };

  // --- A. GALVANIZED RECTANGULAR HVAC DUCTS ---
  // West wall main supply duct (z = +13.6 back to -13.15)
  addHvacRun([interiorMinX + 0.48, 3.12, 13.6], [interiorMinX + 0.48, 3.12, -13.15], 0.56, 0.42, 'HVAC_WestMain', '+x');
  // North wall trunk duct from west corner to lift shaft
  addHvacRun([interiorMinX + 0.48, 3.12, interiorMinZ + 0.52], [LIFT_SHAFT_SPEC.minX - 0.12, 3.12, interiorMinZ + 0.52], 0.54, 0.4, 'HVAC_NorthWestTrunk', '+z');
  // North-East HVAC trunk continuing past Lift Shaft to Emergency Stairwell
  addHvacRun([LIFT_SHAFT_SPEC.maxX + 0.12, 3.12, interiorMinZ + 0.52], [STAIRWELL_SPEC.minX - 0.08, 3.12, interiorMinZ + 0.52], 0.52, 0.38, 'HVAC_NorthEastTrunk', '+z');
  // Short crossover branch hugging the front-top of Lift Shaft (prominent in mockup!)
  addHvacRun([LIFT_SHAFT_SPEC.minX - 0.55, 3.24, LIFT_SHAFT_SPEC.maxZ + 0.36], [STAIRWELL_SPEC.minX - 0.1, 3.24, LIFT_SHAFT_SPEC.maxZ + 0.36], 0.36, 0.28, 'HVAC_LiftFrontBranch', '+z');

  // --- B. SAFETY-RED FIRE SPRINKLER MAIN & BRANCH PIPES ---
  const pipeY = 2.86;
  const westPipeX = interiorMinX + 0.96;
  // West main fire line
  addPipeRun([westPipeX, pipeY, 13.6], [westPipeX, pipeY, -13.1], 0.06, mat.fireRedPipe, 'FirePipe_WestMain');
  // Secondary parallel return red pipe slightly above
  addPipeRun([westPipeX, pipeY + 0.22, 13.6], [westPipeX, pipeY + 0.22, -13.1], 0.042, mat.fireRedPipe, 'FirePipe_WestSecondary');
  // Turn along north wall up to Lift Shaft
  addPipeRun([westPipeX, pipeY, -13.1], [LIFT_SHAFT_SPEC.minX - 0.45, pipeY, -13.1], 0.06, mat.fireRedPipe, 'FirePipe_NorthWest');
  // Jog around the front of the Lift Shaft (classic architectural MEP detail visible in mockup!)
  addPipeRun([LIFT_SHAFT_SPEC.minX - 0.45, pipeY, -13.1], [LIFT_SHAFT_SPEC.minX - 0.45, pipeY, LIFT_SHAFT_SPEC.maxZ + 0.34], 0.055, mat.fireRedPipe, 'FirePipe_LiftWestJog');
  addPipeRun([LIFT_SHAFT_SPEC.minX - 0.45, pipeY, LIFT_SHAFT_SPEC.maxZ + 0.34], [STAIRWELL_SPEC.minX - 0.12, pipeY, LIFT_SHAFT_SPEC.maxZ + 0.34], 0.055, mat.fireRedPipe, 'FirePipe_LiftFrontHeader');
  // North-east fire line behind lift lobby toward stairwell
  addPipeRun([LIFT_SHAFT_SPEC.maxX + 0.2, pipeY + 0.16, -13.1], [STAIRWELL_SPEC.minX - 0.1, pipeY + 0.16, -13.1], 0.05, mat.fireRedPipe, 'FirePipe_NorthEast');
  // Short lateral sprinkler feeder stubs extending over the parking bays
  for (const stubZ of [9.5, 2.2, -5.2]) {
    addPipeRun([westPipeX, pipeY, stubZ], [westPipeX + 4.4, pipeY, stubZ], 0.032, mat.fireRedPipe, `FirePipe_Branch_${stubZ}`);
  }

  // Wall-mounted Red Fire Hydrant / Hose Cabinet on the west retaining wall
  addBox(group, 0.24, 0.92, 0.68, interiorMinX + 0.14, 1.38, 1.8, mat.fireRedPipe, 'FireHydrant_Cabinet');
  addBox(group, 0.03, 0.44, 0.44, interiorMinX + 0.265, 1.5, 1.8, mat.darkSteel, 'FireHydrant_Window', false);

  // --- C. GALVANIZED CABLE TRAYS & ELECTRICAL CONDUIT ---
  const trayY = 3.36;
  addBox(group, 0.32, 0.07, 26.2, interiorMinX + 1.28, trayY, 0.2, mat.conduitGrey, 'MEP_WestCableTray', false);
  addPipeRun([interiorMinX + 1.18, 3.04, 13.6], [interiorMinX + 1.18, 3.04, -12.6], 0.035, mat.conduitGrey, 'MEP_WestConduit');
  addPipeRun([interiorMinX + 1.18, 3.04, -12.6], [LIFT_SHAFT_SPEC.minX - 0.22, 3.04, -12.6], 0.035, mat.conduitGrey, 'MEP_NorthConduit');
  addPipeRun([LIFT_SHAFT_SPEC.maxX + 0.22, 3.04, -12.6], [STAIRWELL_SPEC.minX - 0.1, 3.04, -12.6], 0.035, mat.conduitGrey, 'MEP_NorthEastConduit');

  return group;
}

/**
 * 8. Suspended Linear LED Batten Light Fixtures hanging from dual rods across the parking bays.
 */
function buildLightingFixtures(mat: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Lighting_Fixtures';

  const fixtureY = 3.1;
  const rodTopY = BASEMENT_DIMS.ceilingY;
  const rodH = rodTopY - fixtureY;

  // Positions anchored cleanly under the west soffit, north soffit, lift lobby & rear corridor (no floating mid-air fixtures in front cutaway!)
  const fixtureCoords: Array<{ x: number; z: number; rotY: number }> = [
    // West soffit MEP corridor linear LEDs
    { x: -10.15, z: 9.8, rotY: 0 },
    { x: -10.15, z: 4.2, rotY: 0 },
    { x: -10.15, z: -1.4, rotY: 0 },
    { x: -10.15, z: -7.0, rotY: 0 },
    // North ceiling soffit & rear turning bay LEDs
    { x: -7.6, z: -13.15, rotY: Math.PI / 2 },
    { x: -2.8, z: -13.15, rotY: Math.PI / 2 },
    { x: 5.0, z: -13.15, rotY: Math.PI / 2 },
    // Lift lobby & ramp portal accent LEDs tucked beneath header beams
    { x: -0.9, z: -10.6, rotY: 0 },
    { x: 4.2, z: -10.6, rotY: 0 },
    // Inside lower ramp tunnel mouth ceiling
    { x: -14.0, z: -12.6, rotY: 0 },
  ];

  fixtureCoords.forEach((f, idx) => {
    const fGroup = new THREE.Group();
    fGroup.name = `LED_Fixture_${idx + 1}`;
    fGroup.position.set(f.x, fixtureY, f.z);
    fGroup.rotation.y = f.rotY;

    // Aluminum housing bar
    addBox(fGroup, 0.14, 0.06, 1.65, 0, 0.03, 0, mat.ledHousing, 'Housing', false);
    // Warm-white glowing LED diffuser lens
    addBox(fGroup, 0.11, 0.035, 1.58, 0, -0.012, 0, mat.ledDiffuser, 'Diffuser', false);
    // Dark end caps
    addBox(fGroup, 0.15, 0.07, 0.04, 0, 0.025, 0.835, mat.darkSteel, 'EndCapA', false);
    addBox(fGroup, 0.15, 0.07, 0.04, 0, 0.025, -0.835, mat.darkSteel, 'EndCapB', false);
    // Dual vertical suspension rods up to ceiling datum
    addBox(fGroup, 0.016, rodH, 0.016, 0, rodH / 2 + 0.04, 0.62, mat.darkSteel, 'RodA', false);
    addBox(fGroup, 0.016, rodH, 0.016, 0, rodH / 2 + 0.04, -0.62, mat.darkSteel, 'RodB', false);

    group.add(fGroup);
  });

  return group;
}

/**
 * 9. Parking Safety Furniture: Composite 3D Rubber Wheel Stops (every stall),
 * 2 Segmented Black-and-Yellow Speed Bumps between rear columns, and Ramp Convex Safety Mirror.
 */
function buildParkingProps(mat: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Safety_Furniture';

  // A. Composite 3D Wheel Stops in every parking stall
  const stalls = generateParkingStalls();
  for (const stall of stalls) {
    const stopGroup = new THREE.Group();
    stopGroup.name = `WheelStop_${stall.id}`;
    stopGroup.position.set(stall.wheelStopX, 0.015, stall.centerZ);

    // Lower trapezoidal base rubber block
    addBox(stopGroup, 0.17, 0.055, 1.66, 0, 0.0275, 0, mat.blackRubber, 'Base');
    // Upper narrower rubber crest
    addBox(stopGroup, 0.11, 0.055, 1.58, 0, 0.08, 0, mat.blackRubber, 'Crest');
    // Three bright safety-yellow reflective bands inset along the wheel stop
    for (const bandZ of [-0.46, 0, 0.46]) {
      addBox(stopGroup, 0.125, 0.06, 0.24, 0, 0.078, bandZ, mat.safetyYellow, 'Reflector', false);
    }

    group.add(stopGroup);
  }

  // B. Two Composite 3D Segmented Speed Bumps (Polisi Tidur) across the two driving lanes
  const buildSpeedBump = (minX: number, maxX: number, bumpName: string) => {
    const bumpGroup = new THREE.Group();
    bumpGroup.name = bumpName;
    const totalW = maxX - minX;
    const moduleCount = 8;
    const modW = totalW / moduleCount;
    const { z, widthZ, heightY } = SPEED_BUMP_SPEC;

    for (let i = 0; i < moduleCount; i++) {
      const mx = minX + (i + 0.5) * modW;
      const isYellow = i % 2 === 0;
      const mMat = isYellow ? mat.safetyYellow : mat.blackRubber;
      // Stepped arched rubber profile (wider base + crowned top)
      addBox(bumpGroup, modW - 0.015, heightY * 0.55, widthZ, mx, 0.015 + heightY * 0.275, z, mMat, `SegBase_${i}`);
      addBox(bumpGroup, modW - 0.02, heightY * 0.45, widthZ * 0.64, mx, 0.015 + heightY * 0.77, z, mMat, `SegTop_${i}`);
    }

    // Rounded end caps
    for (const endX of [minX - 0.08, maxX + 0.08]) {
      const capGeo = new THREE.CylinderGeometry(widthZ * 0.42, widthZ * 0.48, heightY * 0.85, 12);
      const cap = new THREE.Mesh(capGeo, mat.blackRubber);
      cap.name = 'EndCap';
      cap.position.set(endX, 0.015 + heightY * 0.42, z);
      cap.scale.set(0.55, 1, 1);
      bumpGroup.add(cap);
    }

    group.add(bumpGroup);
  };

  buildSpeedBump(SPEED_BUMP_SPEC.leftMinX, SPEED_BUMP_SPEC.leftMaxX, 'SpeedBump_WestLane');
  buildSpeedBump(SPEED_BUMP_SPEC.rightMinX, SPEED_BUMP_SPEC.rightMaxX, 'SpeedBump_EastLane');

  // C. Convex Traffic Safety Mirror near the Ramp Exit Portal
  const mirrorGroup = new THREE.Group();
  mirrorGroup.name = 'Ramp_ConvexSafetyMirror';
  mirrorGroup.position.set(-10.82, 2.42, -8.3);
  mirrorGroup.rotation.y = Math.PI * 0.25;

  // Steel wall mounting arm
  addBox(mirrorGroup, 0.06, 0.06, 0.35, 0, 0, -0.18, mat.darkSteel, 'MountArm', false);
  // Orange-red safety rim housing
  const rimGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.07, 20);
  rimGeo.rotateX(Math.PI / 2);
  const rimMesh = new THREE.Mesh(rimGeo, mat.fireRedPipe);
  rimMesh.name = 'SafetyRim';
  mirrorGroup.add(rimMesh);
  // Convex reflective glass dome
  const glassGeo = new THREE.SphereGeometry(0.35, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.32);
  glassGeo.rotateX(Math.PI / 2);
  const glassMesh = new THREE.Mesh(glassGeo, mat.mirrorGlass);
  glassMesh.position.z = -0.18;
  glassMesh.name = 'MirrorLens';
  mirrorGroup.add(glassMesh);

  group.add(mirrorGroup);

  return group;
}

/**
 * Builds the complete, named, GLB-export-ready 3D Basement B1 architectural diorama.
 */
export function buildBasementModel(maxAnisotropy: number): BuiltBasementModel {
  const textures = createBasementTextures(maxAnisotropy);
  const materials = createMaterials(textures);

  const rootGroup = new THREE.Group();
  rootGroup.name = 'Basement_B1_23x29m';

  const terrain = buildTerrainCutaway(materials);
  const structure = buildConcreteStructure(materials);
  const ramp = buildWestRamp(materials);
  const lift = buildLiftShaft(materials);
  const stairwell = buildEmergencyStairwell(materials);
  const columns = buildStructuralColumns(materials);
  const mep = buildMepSystems(materials);
  const lighting = buildLightingFixtures(materials);
  const props = buildParkingProps(materials);

  rootGroup.add(terrain, structure, ramp, lift, stairwell, columns, mep, lighting, props);

  // Compute real geometry statistics for the UI & GLB export feedback
  let meshCount = 0;
  let triangleCount = 0;
  rootGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshCount += 1;
      const geo = obj.geometry;
      if (geo.index) {
        triangleCount += Math.floor(geo.index.count / 3);
      } else if (geo.attributes.position) {
        triangleCount += Math.floor(geo.attributes.position.count / 3);
      }
    }
  });

  const stats: BasementModelStats = {
    meshCount,
    triangleCount,
    stallCount: generateParkingStalls().length,
  };

  const dispose = () => {
    rootGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    Object.values(materials).forEach((m) => m.dispose());
    textures.dispose();
  };

  return {
    rootGroup,
    layers: {
      terrain,
      structure,
      ramp,
      lift,
      stairwell,
      columns,
      mep,
      lighting,
      props,
    },
    stats,
    dispose,
  };
}
