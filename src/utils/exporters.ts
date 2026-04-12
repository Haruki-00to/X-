import * as THREE from 'three';
import type { ExportSettings } from '../types';

function getScaleFactor(settings: ExportSettings): number {
  let unitScale = 1;
  switch (settings.unit) {
    case 'mm': unitScale = 100; break;  // Internal units ~= 10cm, scale to mm
    case 'cm': unitScale = 10; break;
    case 'inch': unitScale = 100 / 25.4; break;
  }
  return settings.scale * unitScale;
}

/**
 * Export geometry to STL (Binary)
 */
export function exportSTLBinary(geometry: THREE.BufferGeometry, settings: ExportSettings): Blob {
  const scale = getScaleFactor(settings);
  const index = geometry.getIndex();
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');

  let triangleCount: number;
  if (index) {
    triangleCount = index.count / 3;
  } else {
    triangleCount = positions.count / 3;
  }

  const bufferLength = 80 + 4 + triangleCount * 50;
  const buffer = new ArrayBuffer(bufferLength);
  const view = new DataView(buffer);

  // Header (80 bytes)
  const header = 'Kawo Mask Export';
  for (let i = 0; i < 80; i++) {
    view.setUint8(i, i < header.length ? header.charCodeAt(i) : 0);
  }

  // Triangle count
  view.setUint32(80, triangleCount, true);

  let offset = 84;
  for (let i = 0; i < triangleCount; i++) {
    let ia: number, ib: number, ic: number;
    if (index) {
      ia = index.getX(i * 3);
      ib = index.getX(i * 3 + 1);
      ic = index.getX(i * 3 + 2);
    } else {
      ia = i * 3;
      ib = i * 3 + 1;
      ic = i * 3 + 2;
    }

    // Normal (average of vertex normals)
    const nx = (normals.getX(ia) + normals.getX(ib) + normals.getX(ic)) / 3;
    const ny = (normals.getY(ia) + normals.getY(ib) + normals.getY(ic)) / 3;
    const nz = (normals.getZ(ia) + normals.getZ(ib) + normals.getZ(ic)) / 3;
    view.setFloat32(offset, nx, true); offset += 4;
    view.setFloat32(offset, ny, true); offset += 4;
    view.setFloat32(offset, nz, true); offset += 4;

    // Vertices
    for (const vi of [ia, ib, ic]) {
      view.setFloat32(offset, positions.getX(vi) * scale, true); offset += 4;
      view.setFloat32(offset, positions.getY(vi) * scale, true); offset += 4;
      view.setFloat32(offset, positions.getZ(vi) * scale, true); offset += 4;
    }

    // Attribute byte count
    view.setUint16(offset, 0, true); offset += 2;
  }

  return new Blob([buffer], { type: 'application/octet-stream' });
}

/**
 * Export geometry to STL (ASCII)
 */
export function exportSTLAscii(geometry: THREE.BufferGeometry, settings: ExportSettings): Blob {
  const scale = getScaleFactor(settings);
  const index = geometry.getIndex();
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');

  const triangleCount = index ? index.count / 3 : positions.count / 3;
  const lines: string[] = ['solid kawo_mask'];

  for (let i = 0; i < triangleCount; i++) {
    let ia: number, ib: number, ic: number;
    if (index) {
      ia = index.getX(i * 3);
      ib = index.getX(i * 3 + 1);
      ic = index.getX(i * 3 + 2);
    } else {
      ia = i * 3; ib = i * 3 + 1; ic = i * 3 + 2;
    }

    const nx = (normals.getX(ia) + normals.getX(ib) + normals.getX(ic)) / 3;
    const ny = (normals.getY(ia) + normals.getY(ib) + normals.getY(ic)) / 3;
    const nz = (normals.getZ(ia) + normals.getZ(ib) + normals.getZ(ic)) / 3;

    lines.push(`  facet normal ${nx} ${ny} ${nz}`);
    lines.push('    outer loop');
    for (const vi of [ia, ib, ic]) {
      const x = positions.getX(vi) * scale;
      const y = positions.getY(vi) * scale;
      const z = positions.getZ(vi) * scale;
      lines.push(`      vertex ${x} ${y} ${z}`);
    }
    lines.push('    endloop');
    lines.push('  endfacet');
  }

  lines.push('endsolid kawo_mask');
  return new Blob([lines.join('\n')], { type: 'text/plain' });
}

/**
 * Export geometry to OBJ
 */
export function exportOBJ(geometry: THREE.BufferGeometry, settings: ExportSettings): Blob {
  const scale = getScaleFactor(settings);
  const index = geometry.getIndex();
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const uvs = geometry.getAttribute('uv');

  const lines: string[] = ['# Kawo Mask Export', `# Vertices: ${positions.count}`, ''];

  // Vertices
  for (let i = 0; i < positions.count; i++) {
    lines.push(`v ${positions.getX(i) * scale} ${positions.getY(i) * scale} ${positions.getZ(i) * scale}`);
  }

  // Normals
  if (normals) {
    for (let i = 0; i < normals.count; i++) {
      lines.push(`vn ${normals.getX(i)} ${normals.getY(i)} ${normals.getZ(i)}`);
    }
  }

  // UVs
  if (uvs) {
    for (let i = 0; i < uvs.count; i++) {
      lines.push(`vt ${uvs.getX(i)} ${uvs.getY(i)}`);
    }
  }

  // Faces (OBJ is 1-indexed)
  const triCount = index ? index.count / 3 : positions.count / 3;
  for (let i = 0; i < triCount; i++) {
    let a: number, b: number, c: number;
    if (index) {
      a = index.getX(i * 3) + 1;
      b = index.getX(i * 3 + 1) + 1;
      c = index.getX(i * 3 + 2) + 1;
    } else {
      a = i * 3 + 1; b = i * 3 + 2; c = i * 3 + 3;
    }

    if (normals && uvs) {
      lines.push(`f ${a}/${a}/${a} ${b}/${b}/${b} ${c}/${c}/${c}`);
    } else if (normals) {
      lines.push(`f ${a}//${a} ${b}//${b} ${c}//${c}`);
    } else {
      lines.push(`f ${a} ${b} ${c}`);
    }
  }

  return new Blob([lines.join('\n')], { type: 'text/plain' });
}

/**
 * Export geometry to PLY
 */
export function exportPLY(geometry: THREE.BufferGeometry, settings: ExportSettings): Blob {
  const scale = getScaleFactor(settings);
  const index = geometry.getIndex();
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');

  const vertexCount = positions.count;
  const faceCount = index ? index.count / 3 : positions.count / 3;

  const lines: string[] = [
    'ply',
    'format ascii 1.0',
    'comment Kawo Mask Export',
    `element vertex ${vertexCount}`,
    'property float x',
    'property float y',
    'property float z',
    'property float nx',
    'property float ny',
    'property float nz',
    `element face ${faceCount}`,
    'property list uchar int vertex_indices',
    'end_header',
  ];

  for (let i = 0; i < vertexCount; i++) {
    const x = positions.getX(i) * scale;
    const y = positions.getY(i) * scale;
    const z = positions.getZ(i) * scale;
    const nx = normals ? normals.getX(i) : 0;
    const ny = normals ? normals.getY(i) : 0;
    const nz = normals ? normals.getZ(i) : 1;
    lines.push(`${x} ${y} ${z} ${nx} ${ny} ${nz}`);
  }

  for (let i = 0; i < faceCount; i++) {
    let a: number, b: number, c: number;
    if (index) {
      a = index.getX(i * 3);
      b = index.getX(i * 3 + 1);
      c = index.getX(i * 3 + 2);
    } else {
      a = i * 3; b = i * 3 + 1; c = i * 3 + 2;
    }
    lines.push(`3 ${a} ${b} ${c}`);
  }

  return new Blob([lines.join('\n')], { type: 'text/plain' });
}

/**
 * Estimate file size for each format
 */
export function estimateFileSize(geometry: THREE.BufferGeometry): Record<string, string> {
  const index = geometry.getIndex();
  const positions = geometry.getAttribute('position');
  const triCount = index ? index.count / 3 : positions.count / 3;
  const vertCount = positions.count;

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return {
    'stl-binary': formatSize(84 + triCount * 50),
    'stl-ascii': formatSize(triCount * 250),
    'obj': formatSize(vertCount * 40 + triCount * 30),
    'ply': formatSize(200 + vertCount * 60 + triCount * 20),
  };
}

/**
 * Download blob as file
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
