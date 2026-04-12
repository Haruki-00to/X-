import * as THREE from 'three';
import type { FormingParams, FormingCheckResult } from '../types';

/**
 * Perform vacuum forming feasibility checks on the mesh
 */
export function performFormingCheck(
  geometry: THREE.BufferGeometry,
  params: FormingParams
): FormingCheckResult {
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');

  if (!positions || !normals) {
    return {
      draftAnglePass: false,
      undercutDetected: true,
      thicknessPass: false,
      score: 0,
      details: { minDraftAngle: 0, undercutCount: 0, minThickness: 0, maxThickness: 0 },
    };
  }

  const pullDir = new THREE.Vector3(0, 0, 1); // Pull direction = Z-up
  const draftAngleRad = (params.draftAngle * Math.PI) / 180;

  let minAngle = Infinity;
  let undercutCount = 0;
  let totalVertices = 0;
  let passCount = 0;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < positions.count; i++) {
    const nx = normals.getX(i);
    const ny = normals.getY(i);
    const nz = normals.getZ(i);
    const z = positions.getZ(i);

    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);

    const normal = new THREE.Vector3(nx, ny, nz).normalize();
    const dot = normal.dot(pullDir);
    const angle = Math.acos(Math.abs(dot));

    if (angle < minAngle) minAngle = angle;

    // Check if the surface faces away from pull direction (undercut)
    if (dot < -0.05) {
      undercutCount++;
    }

    // Check draft angle compliance
    const surfaceAngle = Math.PI / 2 - angle;
    if (surfaceAngle >= draftAngleRad || Math.abs(dot) > 0.99) {
      passCount++;
    }

    totalVertices++;
  }

  const draftAnglePass = passCount / totalVertices > 0.85;
  const undercutDetected = undercutCount > totalVertices * 0.05;

  // Thickness estimation (simplified: based on stretch ratio from height)
  const meshHeight = maxZ - minZ;
  const nominalThickness = params.thickness;
  const maxStretch = 1 + meshHeight * 3; // Simplified stretch model
  const estimatedMinThickness = nominalThickness / maxStretch;
  const thicknessPass = estimatedMinThickness > nominalThickness * 0.3;

  // Compute overall score
  let score = 100;

  // Draft angle penalty
  const draftRatio = passCount / totalVertices;
  score -= (1 - draftRatio) * 40;

  // Undercut penalty
  if (undercutDetected) {
    const undercutRatio = undercutCount / totalVertices;
    score -= undercutRatio * 30;
  }

  // Thickness penalty
  if (!thicknessPass) {
    score -= 20;
  }

  // Height penalty (extreme depth)
  if (meshHeight > 0.3) {
    score -= Math.min(10, (meshHeight - 0.3) * 50);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    draftAnglePass,
    undercutDetected,
    thicknessPass,
    score,
    details: {
      minDraftAngle: (minAngle * 180) / Math.PI,
      undercutCount,
      minThickness: estimatedMinThickness,
      maxThickness: nominalThickness,
    },
  };
}

/**
 * Get per-vertex draft angle compliance for coloring
 */
export function getDraftAngleColors(
  geometry: THREE.BufferGeometry,
  draftAngle: number
): Float32Array {
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(normals.count * 3);
  const pullDir = new THREE.Vector3(0, 0, 1);
  const draftRad = (draftAngle * Math.PI) / 180;

  for (let i = 0; i < normals.count; i++) {
    const normal = new THREE.Vector3(
      normals.getX(i), normals.getY(i), normals.getZ(i)
    ).normalize();
    const dot = normal.dot(pullDir);
    const angle = Math.acos(Math.abs(dot));
    const surfaceAngle = Math.PI / 2 - angle;

    const ci = i * 3;
    if (surfaceAngle >= draftRad) {
      // Pass - green
      colors[ci] = 0.2; colors[ci + 1] = 0.8; colors[ci + 2] = 0.2;
    } else if (surfaceAngle >= draftRad * 0.5) {
      // Warning - yellow
      colors[ci] = 0.9; colors[ci + 1] = 0.8; colors[ci + 2] = 0.1;
    } else {
      // Fail - red
      colors[ci] = 0.9; colors[ci + 1] = 0.15; colors[ci + 2] = 0.15;
    }
  }

  return colors;
}

/**
 * Get height-based colors for the mesh
 */
export function getHeightmapColors(geometry: THREE.BufferGeometry): Float32Array {
  const positions = geometry.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);

  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.count; i++) {
    const z = positions.getZ(i);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }

  const range = maxZ - minZ || 1;
  for (let i = 0; i < positions.count; i++) {
    const t = (positions.getZ(i) - minZ) / range;
    const ci = i * 3;
    // Blue -> Cyan -> Green -> Yellow -> Red
    if (t < 0.25) {
      const s = t / 0.25;
      colors[ci] = 0; colors[ci + 1] = s; colors[ci + 2] = 1;
    } else if (t < 0.5) {
      const s = (t - 0.25) / 0.25;
      colors[ci] = 0; colors[ci + 1] = 1; colors[ci + 2] = 1 - s;
    } else if (t < 0.75) {
      const s = (t - 0.5) / 0.25;
      colors[ci] = s; colors[ci + 1] = 1; colors[ci + 2] = 0;
    } else {
      const s = (t - 0.75) / 0.25;
      colors[ci] = 1; colors[ci + 1] = 1 - s; colors[ci + 2] = 0;
    }
  }

  return colors;
}
