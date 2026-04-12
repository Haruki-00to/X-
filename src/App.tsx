import { useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { Stepper } from './components/Stepper';
import { Step1Import } from './components/Step1Import';
import { Step2Contour } from './components/Step2Contour';
import { Step3Check } from './components/Step3Check';
import { Step4Export } from './components/Step4Export';
import { generateMaskMesh } from './utils/meshGeneration';
import type {
  ContourParams,
  ContourPoint,
  FormingParams,
  DisplayMode,
  ColorMode,
  CrossSectionParams,
  FormingCheckResult,
} from './types';
import './App.css';

const defaultContourParams: ContourParams = {
  edgeThreshold: 50,
  contrast: 50,
  blur: 2,
  minContourPoints: 20,
  maxContours: 10,
};

const defaultFormingParams: FormingParams = {
  material: 'PVC',
  thickness: 0.5,
  draftAngle: 3,
};

function App() {
  const [step, setStep] = useState(0);
  const [maxReachedStep, setMaxReachedStep] = useState(0);

  // Step 1
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  // Step 2
  const [contourParams, setContourParams] = useState<ContourParams>(defaultContourParams);
  const [contours, setContours] = useState<ContourPoint[][]>([]);

  // Step 3
  const [formingParams, setFormingParams] = useState<FormingParams>(defaultFormingParams);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('solid');
  const [colorMode, setColorMode] = useState<ColorMode>('gradient');
  const [crossSection, setCrossSection] = useState<CrossSectionParams>({
    axis: 'x',
    position: 0,
    enabled: false,
  });
  const [checkResult, setCheckResult] = useState<FormingCheckResult | null>(null);

  // Generate mesh from contours
  const mesh = useMemo<THREE.BufferGeometry | null>(() => {
    if (contours.length === 0) return null;
    const allPoints = contours.flat();
    if (allPoints.length < 3) return null;
    return generateMaskMesh(allPoints, formingParams);
  }, [contours, formingParams]);

  const handleFileLoaded = useCallback((file: File, url: string) => {
    setImageFile(file);
    setImageUrl(url);
  }, []);

  const goToStep = (s: number) => {
    setStep(s);
    if (s > maxReachedStep) setMaxReachedStep(s);
  };

  const canProceed = (): boolean => {
    switch (step) {
      case 0: return imageUrl !== null;
      case 1: return contours.length > 0;
      case 2: return mesh !== null;
      default: return false;
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#f1f5f9',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    }}>
      {/* Header */}
      <header style={{
        backgroundColor: '#fff',
        borderBottom: '1px solid #e2e8f0',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#1e293b', margin: 0 }}>
            Kawo
          </h1>
          <span style={{ fontSize: '13px', color: '#94a3b8' }}>
            お面3D成形支援ツール
          </span>
        </div>
        {imageFile && (
          <span style={{ fontSize: '13px', color: '#64748b' }}>
            {imageFile.name}
          </span>
        )}
      </header>

      {/* Stepper */}
      <div style={{
        backgroundColor: '#fff',
        borderBottom: '1px solid #e2e8f0',
      }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <Stepper
            currentStep={step}
            onStepClick={goToStep}
            maxReachedStep={maxReachedStep}
          />
        </div>
      </div>

      {/* Content */}
      <main style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '16px',
      }}>
        <div style={{
          backgroundColor: '#fff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          minHeight: '400px',
        }}>
          {step === 0 && (
            <Step1Import onFileLoaded={handleFileLoaded} imageUrl={imageUrl} />
          )}
          {step === 1 && imageUrl && (
            <Step2Contour
              imageUrl={imageUrl}
              contourParams={contourParams}
              onParamsChange={setContourParams}
              onContoursExtracted={setContours}
              contours={contours}
            />
          )}
          {step === 2 && imageUrl && mesh && (
            <Step3Check
              imageUrl={imageUrl}
              contours={contours}
              geometry={mesh}
              displayMode={displayMode}
              colorMode={colorMode}
              crossSection={crossSection}
              formingParams={formingParams}
              checkResult={checkResult}
              onDisplayModeChange={setDisplayMode}
              onColorModeChange={setColorMode}
              onCrossSectionChange={setCrossSection}
              onFormingParamsChange={setFormingParams}
              onCheckResultChange={setCheckResult}
            />
          )}
          {step === 3 && mesh && (
            <Step4Export geometry={mesh} />
          )}
        </div>

        {/* Navigation buttons */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: '16px',
          padding: '0 4px',
        }}>
          <button
            onClick={() => goToStep(step - 1)}
            disabled={step === 0}
            style={{
              padding: '10px 24px',
              backgroundColor: step === 0 ? '#e2e8f0' : '#fff',
              color: step === 0 ? '#94a3b8' : '#475569',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              fontSize: '14px',
              cursor: step === 0 ? 'default' : 'pointer',
            }}
          >
            戻る
          </button>

          {step < 3 && (
            <button
              onClick={() => goToStep(step + 1)}
              disabled={!canProceed()}
              style={{
                padding: '10px 24px',
                backgroundColor: canProceed() ? '#2563eb' : '#94a3b8',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 500,
                cursor: canProceed() ? 'pointer' : 'default',
              }}
            >
              次へ
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
