import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASEMENT_DIMS,
  RAMP_SPEC,
  LIFT_SHAFT_SPEC,
  STAIRWELL_SPEC,
  STRUCTURAL_COLUMNS,
  EMERGENCY_ZONE_SPEC,
  CAMERA_PRESETS,
  getRampHeightAtZ,
  generateParkingStalls,
  computeStairSteps,
  rectsOverlap,
} from './basementSpecs';

test('basement dimensions match mockup blueprint exactly', () => {
  assert.equal(BASEMENT_DIMS.widthX, 23.0);
  assert.equal(BASEMENT_DIMS.lengthZ, 29.1);
  assert.equal(BASEMENT_DIMS.groundY, 4.0);
  assert.equal(BASEMENT_DIMS.ceilingY, 3.6);
  assert.equal(RAMP_SPEC.widthX, 5.0);
  assert.equal(RAMP_SPEC.slopeLengthZ, 15.0);
  assert.equal(LIFT_SHAFT_SPEC.widthX, 2.7);
  assert.equal(LIFT_SHAFT_SPEC.depthZ, 2.9);
  assert.equal(STAIRWELL_SPEC.widthX, 3.7);
  assert.equal(STAIRWELL_SPEC.depthZ, 6.7);
});

test('west vehicle ramp elevation transitions monotonically from 0.0 m to 4.0 m', () => {
  assert.equal(getRampHeightAtZ(RAMP_SPEC.lowerLandingMinZ), 0);
  assert.equal(getRampHeightAtZ(RAMP_SPEC.slopeStartZ), 0);
  assert.equal(getRampHeightAtZ(RAMP_SPEC.slopeEndZ), BASEMENT_DIMS.groundY);
  assert.equal(getRampHeightAtZ(RAMP_SPEC.apronEndZ), BASEMENT_DIMS.groundY);

  let prev = -1;
  for (let i = 0; i <= 30; i++) {
    const z = RAMP_SPEC.slopeStartZ + (i / 30) * RAMP_SPEC.slopeLengthZ;
    const h = getRampHeightAtZ(z);
    assert.ok(h >= prev - 1e-9, `Ramp height decreased at z=${z}`);
    assert.ok(h >= 0 && h <= BASEMENT_DIMS.groundY + 1e-9);
    prev = h;
  }

  const midZ = (RAMP_SPEC.slopeStartZ + RAMP_SPEC.slopeEndZ) / 2;
  assert.ok(Math.abs(getRampHeightAtZ(midZ) - 2.0) < 0.05);
});

test('emergency stairwell two-flight steps reach exact 4.0 m ground elevation', () => {
  const steps = computeStairSteps();
  assert.equal(steps.length, STAIRWELL_SPEC.stepsPerFlight * 2);

  const lowerSteps = steps.filter((s) => s.flight === 'lower');
  const upperSteps = steps.filter((s) => s.flight === 'upper');
  assert.equal(lowerSteps.length, STAIRWELL_SPEC.stepsPerFlight);
  assert.equal(upperSteps.length, STAIRWELL_SPEC.stepsPerFlight);

  assert.ok(Math.abs(lowerSteps[lowerSteps.length - 1].y - STAIRWELL_SPEC.landingY) < 1e-6);
  assert.ok(Math.abs(upperSteps[upperSteps.length - 1].y - BASEMENT_DIMS.groundY) < 1e-6);

  // Every step fits strictly inside stairwell walls
  for (const step of steps) {
    assert.ok(step.x - step.widthX / 2 >= STAIRWELL_SPEC.minX);
    assert.ok(step.x + step.widthX / 2 <= STAIRWELL_SPEC.maxX);
    assert.ok(step.z >= STAIRWELL_SPEC.minZ && step.z <= STAIRWELL_SPEC.maxZ);
  }
});

test('parking stalls fit inside basement interior and do not overlap columns or emergency zone', () => {
  const stalls = generateParkingStalls();
  assert.ok(stalls.length >= 14);

  for (const stall of stalls) {
    const stallRect = {
      minX: stall.centerX - stall.depthX / 2,
      maxX: stall.centerX + stall.depthX / 2,
      minZ: stall.centerZ - stall.widthZ / 2,
      maxZ: stall.centerZ + stall.widthZ / 2,
    };

    assert.ok(stallRect.minX >= BASEMENT_DIMS.interiorMinX - 0.01);
    assert.ok(stallRect.maxX <= BASEMENT_DIMS.interiorMaxX + 0.01);
    assert.ok(stallRect.minZ >= BASEMENT_DIMS.interiorMinZ - 0.01);
    assert.ok(stallRect.maxZ <= BASEMENT_DIMS.interiorMaxZ + 0.01);

    assert.equal(
      rectsOverlap(stallRect, EMERGENCY_ZONE_SPEC),
      false,
      `Stall ${stall.id} overlaps emergency clearance zone`
    );

    for (const col of STRUCTURAL_COLUMNS) {
      const colRect = {
        minX: col.x - col.width / 2,
        maxX: col.x + col.width / 2,
        minZ: col.z - col.depth / 2,
        maxZ: col.z + col.depth / 2,
      };
      assert.equal(
        rectsOverlap(stallRect, colRect),
        false,
        `Stall ${stall.id} overlaps structural column ${col.id}`
      );
    }
  }
});

test('lift shaft and emergency stairwell have clean non-overlapping separation', () => {
  const liftRect = {
    minX: LIFT_SHAFT_SPEC.minX,
    maxX: LIFT_SHAFT_SPEC.maxX,
    minZ: LIFT_SHAFT_SPEC.minZ,
    maxZ: LIFT_SHAFT_SPEC.maxZ,
  };
  const stairRect = {
    minX: STAIRWELL_SPEC.minX,
    maxX: STAIRWELL_SPEC.maxX,
    minZ: STAIRWELL_SPEC.minZ,
    maxZ: STAIRWELL_SPEC.maxZ,
  };
  assert.equal(rectsOverlap(liftRect, stairRect), false);
  // Generous pedestrian crosswalk corridor between lift shaft and stairwell
  assert.ok(stairRect.minX - liftRect.maxX >= 4.0);
});

test('camera presets are well-formed and include mockup isometric view', () => {
  assert.ok(CAMERA_PRESETS.length >= 6);
  const mockup = CAMERA_PRESETS.find((c) => c.id === 'mockup');
  assert.ok(mockup);
  assert.ok(mockup.position[0] > 0 && mockup.position[1] > 15 && mockup.position[2] > 0);
});
