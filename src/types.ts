import * as THREE from 'three';

export interface ContourParams {
  edgeThreshold: number;
  contrast: number;
  blur: number;
  minContourPoints: number;
  maxContours: number;
}

export interface FormingParams {
  material: 'PVC' | 'ABS' | 'PS';
  thickness: number;
  draftAngle: number;
}

export type DisplayMode = 'solid' | 'wireframe' | 'solid+wire' | 'texture';
export type ColorMode = 'gradient' | 'heightmap' | 'draft-angle' | 'flat';

export interface ExportSettings {
  format: 'stl-binary' | 'stl-ascii' | 'obj' | 'ply';
  scale: number;
  unit: 'mm' | 'cm' | 'inch';
}

export interface ContourPoint {
  x: number;
  y: number;
}

export interface FormingCheckResult {
  draftAnglePass: boolean;
  undercutDetected: boolean;
  thicknessPass: boolean;
  score: number;
  details: {
    minDraftAngle: number;
    undercutCount: number;
    minThickness: number;
    maxThickness: number;
  };
}

export interface CrossSectionParams {
  axis: 'x' | 'y' | 'z';
  position: number;
  enabled: boolean;
}

export interface AppState {
  step: number;
  imageFile: File | null;
  imageUrl: string | null;
  contours: ContourPoint[][];
  contourParams: ContourParams;
  formingParams: FormingParams;
  mesh: THREE.BufferGeometry | null;
  displayMode: DisplayMode;
  colorMode: ColorMode;
  crossSection: CrossSectionParams;
  checkResult: FormingCheckResult | null;
}
