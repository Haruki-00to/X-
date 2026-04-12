import * as THREE from 'three';
import type { ContourPoint, FormingParams } from '../types';

/**
 * Generate a 3D mask mesh from contours.
 * Creates a heightmap-based surface with mask-like features (nose bump, cheek curves, eye hollows).
 */
export function generateMaskMesh(
  contours: ContourPoint[],
  _formingParams: FormingParams,
  imageWidth = 512,
  imageHeight = 512
): THREE.BufferGeometry {
  const resolution = 80;
  const width = 1;
  const height = (imageHeight / imageWidth);

  // Create a heightmap based on contour density and mask features
  const heightmap = new Float32Array((resolution + 1) * (resolution + 1));

  // Build a distance field from contour points for organic shape
  const contourSet = new Set<string>();
  const gridPoints: { gx: number; gy: number }[] = [];

  for (const p of contours) {
    const gx = Math.floor(p.x * resolution);
    const gy = Math.floor(p.y * resolution);
    const key = `${gx},${gy}`;
    if (!contourSet.has(key)) {
      contourSet.add(key);
      gridPoints.push({ gx, gy });
    }
  }

  // Compute distance field
  for (let iy = 0; iy <= resolution; iy++) {
    for (let ix = 0; ix <= resolution; ix++) {
      let minDist = Infinity;
      for (const p of gridPoints) {
        const dx = ix - p.gx;
        const dy = iy - p.gy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < minDist) minDist = d;
      }
      const idx = iy * (resolution + 1) + ix;
      // Normalize distance and invert (closer = higher)
      const normalizedDist = Math.min(minDist / (resolution * 0.3), 1);
      heightmap[idx] = (1 - normalizedDist) * 0.15;
    }
  }

  // Add mask-like features
  const cx = resolution / 2;
  const cy = resolution / 2;

  for (let iy = 0; iy <= resolution; iy++) {
    for (let ix = 0; ix <= resolution; ix++) {
      const idx = iy * (resolution + 1) + ix;
      const nx = (ix - cx) / (resolution * 0.5); // -1 to 1
      const ny = (iy - cy) / (resolution * 0.5); // -1 to 1

      // Base dome shape (face curvature)
      const r = Math.sqrt(nx * nx + ny * ny);
      const dome = Math.max(0, 1 - r * r) * 0.12;

      // Nose bump (center, slightly above middle)
      const noseDx = nx;
      const noseDy = ny + 0.1;
      const noseR = Math.sqrt(noseDx * noseDx * 4 + noseDy * noseDy * 16);
      const nose = Math.max(0, 1 - noseR) * 0.1;

      // Cheek bumps
      const cheekL = Math.exp(-((nx + 0.4) ** 2 + (ny - 0.1) ** 2) * 8) * 0.05;
      const cheekR = Math.exp(-((nx - 0.4) ** 2 + (ny - 0.1) ** 2) * 8) * 0.05;

      // Eye hollows
      const eyeL = Math.exp(-((nx + 0.25) ** 2 + (ny + 0.2) ** 2) * 20) * 0.04;
      const eyeR = Math.exp(-((nx - 0.25) ** 2 + (ny + 0.2) ** 2) * 20) * 0.04;

      // Forehead curve
      const forehead = Math.exp(-((ny + 0.5) ** 2) * 4) * Math.exp(-nx * nx * 2) * 0.04;

      // Chin
      const chin = Math.exp(-((ny - 0.6) ** 2) * 8) * Math.exp(-nx * nx * 4) * 0.03;

      heightmap[idx] += dome + nose + cheekL + cheekR - eyeL - eyeR + forehead + chin;

      // Taper edges to zero
      const edgeFade = Math.max(0, 1 - r * 1.1);
      heightmap[idx] *= edgeFade * edgeFade;
    }
  }

  // Build geometry
  const vertices: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const normals: number[] = [];

  for (let iy = 0; iy <= resolution; iy++) {
    for (let ix = 0; ix <= resolution; ix++) {
      const u = ix / resolution;
      const v = iy / resolution;
      const x = (u - 0.5) * width;
      const y = (0.5 - v) * height;
      const z = heightmap[iy * (resolution + 1) + ix];

      vertices.push(x, y, z);
      uvs.push(u, 1 - v);
    }
  }

  for (let iy = 0; iy < resolution; iy++) {
    for (let ix = 0; ix < resolution; ix++) {
      const a = iy * (resolution + 1) + ix;
      const b = a + 1;
      const c = a + (resolution + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Compute normals
  const posArray = new Float32Array(vertices);
  const idxArray = new Uint32Array(indices);
  const normArray = new Float32Array(vertices.length);

  for (let i = 0; i < idxArray.length; i += 3) {
    const ia = idxArray[i] * 3;
    const ib = idxArray[i + 1] * 3;
    const ic = idxArray[i + 2] * 3;

    const ax = posArray[ib] - posArray[ia];
    const ay = posArray[ib + 1] - posArray[ia + 1];
    const az = posArray[ib + 2] - posArray[ia + 2];
    const bx = posArray[ic] - posArray[ia];
    const by = posArray[ic + 1] - posArray[ia + 1];
    const bz = posArray[ic + 2] - posArray[ia + 2];

    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;

    normArray[ia] += nx; normArray[ia + 1] += ny; normArray[ia + 2] += nz;
    normArray[ib] += nx; normArray[ib + 1] += ny; normArray[ib + 2] += nz;
    normArray[ic] += nx; normArray[ic + 1] += ny; normArray[ic + 2] += nz;
  }

  // Normalize
  for (let i = 0; i < normArray.length; i += 3) {
    const len = Math.sqrt(normArray[i] ** 2 + normArray[i + 1] ** 2 + normArray[i + 2] ** 2);
    if (len > 0) {
      normArray[i] /= len;
      normArray[i + 1] /= len;
      normArray[i + 2] /= len;
    }
  }

  normals.push(...normArray);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(posArray, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normArray, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(new THREE.BufferAttribute(idxArray, 1));

  return geometry;
}
