import React, { useEffect, useRef, useState } from 'react';
import type { ContourParams, ContourPoint } from '../types';
import { extractContours, drawContourOverlay } from '../utils/contourExtraction';

interface Step2ContourProps {
  imageUrl: string;
  contourParams: ContourParams;
  onParamsChange: (params: ContourParams) => void;
  onContoursExtracted: (contours: ContourPoint[][]) => void;
  contours: ContourPoint[][];
}

export const Step2Contour: React.FC<Step2ContourProps> = ({
  imageUrl,
  contourParams,
  onParamsChange,
  onContoursExtracted,
  contours,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const runExtraction = async () => {
    setIsProcessing(true);
    try {
      const result = await extractContours(imageUrl, contourParams);
      onContoursExtracted(result);
    } catch (err) {
      console.error('Contour extraction failed:', err);
    }
    setIsProcessing(false);
  };

  useEffect(() => {
    runExtraction();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (canvasRef.current && contours.length > 0) {
      drawContourOverlay(canvasRef.current, imageUrl, contours);
    }
  }, [contours, imageUrl]);

  const updateParam = (key: keyof ContourParams, value: number) => {
    onParamsChange({ ...contourParams, [key]: value });
  };

  const sliders: { key: keyof ContourParams; label: string; min: number; max: number; step: number }[] = [
    { key: 'edgeThreshold', label: 'エッジ閾値', min: 10, max: 200, step: 5 },
    { key: 'contrast', label: 'コントラスト', min: -100, max: 200, step: 10 },
    { key: 'blur', label: 'ぼかし強度', min: 0, max: 10, step: 0.5 },
    { key: 'minContourPoints', label: '最小輪郭ポイント数', min: 5, max: 100, step: 5 },
    { key: 'maxContours', label: '最大輪郭数', min: 1, max: 30, step: 1 },
  ];

  return (
    <div style={{ padding: '20px' }}>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px', color: '#1e293b' }}>
        Step 2: 輪郭抽出と3D化
      </h2>

      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
        {/* Left: Controls */}
        <div style={{ flex: '1', minWidth: '280px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 500, marginBottom: '16px', color: '#334155' }}>
            輪郭検出パラメータ
          </h3>

          {sliders.map(({ key, label, min, max, step }) => (
            <div key={key} style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label style={{ fontSize: '13px', color: '#475569' }}>{label}</label>
                <span style={{ fontSize: '13px', color: '#2563eb', fontWeight: 500 }}>
                  {contourParams[key]}
                </span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={contourParams[key]}
                onChange={(e) => updateParam(key, Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>
          ))}

          <button
            onClick={runExtraction}
            disabled={isProcessing}
            style={{
              width: '100%',
              padding: '10px',
              backgroundColor: isProcessing ? '#94a3b8' : '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              marginTop: '8px',
            }}
          >
            {isProcessing ? '処理中...' : '輪郭を再検出'}
          </button>

          <div style={{
            marginTop: '16px',
            padding: '12px',
            backgroundColor: '#f0f9ff',
            borderRadius: '8px',
            fontSize: '13px',
            color: '#475569',
          }}>
            検出された輪郭: <strong>{contours.length}</strong> 個
            {contours.length > 0 && (
              <span> （合計 {contours.reduce((s, c) => s + c.length, 0)} ポイント）</span>
            )}
          </div>
        </div>

        {/* Right: Preview */}
        <div style={{ flex: '1', minWidth: '300px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 500, marginBottom: '12px', color: '#334155' }}>
            輪郭デバッグ表示
          </h3>
          <div style={{
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            overflow: 'hidden',
            backgroundColor: '#000',
          }}>
            <canvas
              ref={canvasRef}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
          </div>
          <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '8px' }}>
            色付きの線が検出された輪郭です。パラメータを調整して最適な結果を得てください。
          </p>
        </div>
      </div>
    </div>
  );
};
