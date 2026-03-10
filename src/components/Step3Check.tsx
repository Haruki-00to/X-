import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { DisplayMode, ColorMode, CrossSectionParams, FormingParams, FormingCheckResult, ContourPoint } from '../types';
import { Viewer3D } from './Viewer3D';
import { performFormingCheck } from '../utils/formingCheck';
import { drawContourOverlay } from '../utils/contourExtraction';

interface Step3CheckProps {
  imageUrl: string;
  contours: ContourPoint[][];
  geometry: THREE.BufferGeometry;
  displayMode: DisplayMode;
  colorMode: ColorMode;
  crossSection: CrossSectionParams;
  formingParams: FormingParams;
  checkResult: FormingCheckResult | null;
  onDisplayModeChange: (mode: DisplayMode) => void;
  onColorModeChange: (mode: ColorMode) => void;
  onCrossSectionChange: (cs: CrossSectionParams) => void;
  onFormingParamsChange: (params: FormingParams) => void;
  onCheckResultChange: (result: FormingCheckResult) => void;
}

const displayModes: { value: DisplayMode; label: string }[] = [
  { value: 'solid', label: 'ソリッド' },
  { value: 'wireframe', label: 'ワイヤーフレーム' },
  { value: 'solid+wire', label: 'ソリッド+ワイヤー' },
  { value: 'texture', label: 'テクスチャ' },
];

const colorModes: { value: ColorMode; label: string }[] = [
  { value: 'gradient', label: 'グラデーション' },
  { value: 'heightmap', label: '高さマップ' },
  { value: 'draft-angle', label: '抜き勾配' },
  { value: 'flat', label: 'フラット（肌色）' },
];

export const Step3Check: React.FC<Step3CheckProps> = ({
  imageUrl,
  contours,
  geometry,
  displayMode,
  colorMode,
  crossSection,
  formingParams,
  checkResult,
  onDisplayModeChange,
  onColorModeChange,
  onCrossSectionChange,
  onFormingParamsChange,
  onCheckResultChange,
}) => {
  const contourCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const result = performFormingCheck(geometry, formingParams);
    onCheckResultChange(result);
  }, [geometry, formingParams, onCheckResultChange]);

  useEffect(() => {
    if (contourCanvasRef.current) {
      drawContourOverlay(contourCanvasRef.current, imageUrl, contours);
    }
  }, [imageUrl, contours]);

  const scoreColor = checkResult
    ? checkResult.score >= 80 ? '#16a34a'
      : checkResult.score >= 60 ? '#ca8a04'
      : '#dc2626'
    : '#94a3b8';

  return (
    <div style={{ padding: '20px' }}>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px', color: '#1e293b' }}>
        Step 3: 真空成形チェック
      </h2>

      {/* 2D Contour comparison */}
      <div style={{ marginBottom: '24px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 500, marginBottom: '12px', color: '#334155' }}>
          2D輪郭プレビュー
        </h3>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1', minWidth: '200px' }}>
            <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>元画像</p>
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
              <img src={imageUrl} alt="元画像" style={{ width: '100%', height: 'auto', display: 'block' }} />
            </div>
          </div>
          <div style={{ flex: '1', minWidth: '200px' }}>
            <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>輪郭検出結果</p>
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden', backgroundColor: '#000' }}>
              <canvas ref={contourCanvasRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
            </div>
          </div>
        </div>
      </div>

      {/* 3D Viewer with controls */}
      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
        {/* Viewer */}
        <div style={{ flex: '2', minWidth: '350px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 500, marginBottom: '12px', color: '#334155' }}>
            3Dプレビュー
          </h3>
          <Viewer3D
            geometry={geometry}
            displayMode={displayMode}
            colorMode={colorMode}
            draftAngle={formingParams.draftAngle}
            crossSection={crossSection}
            imageUrl={imageUrl}
          />

          {/* Display controls */}
          <div style={{ marginTop: '12px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <div>
              <label style={{ fontSize: '12px', color: '#64748b', display: 'block', marginBottom: '4px' }}>表示モード</label>
              <div style={{ display: 'flex', gap: '4px' }}>
                {displayModes.map(m => (
                  <button
                    key={m.value}
                    onClick={() => onDisplayModeChange(m.value)}
                    style={{
                      padding: '4px 10px',
                      fontSize: '12px',
                      border: '1px solid',
                      borderColor: displayMode === m.value ? '#2563eb' : '#cbd5e1',
                      backgroundColor: displayMode === m.value ? '#eff6ff' : '#fff',
                      color: displayMode === m.value ? '#2563eb' : '#64748b',
                      borderRadius: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ fontSize: '12px', color: '#64748b', display: 'block', marginBottom: '4px' }}>カラーモード</label>
              <div style={{ display: 'flex', gap: '4px' }}>
                {colorModes.map(m => (
                  <button
                    key={m.value}
                    onClick={() => onColorModeChange(m.value)}
                    style={{
                      padding: '4px 10px',
                      fontSize: '12px',
                      border: '1px solid',
                      borderColor: colorMode === m.value ? '#2563eb' : '#cbd5e1',
                      backgroundColor: colorMode === m.value ? '#eff6ff' : '#fff',
                      color: colorMode === m.value ? '#2563eb' : '#64748b',
                      borderRadius: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Cross-section controls */}
          <div style={{ marginTop: '12px', padding: '12px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 500, color: '#334155' }}>断面表示</label>
              <input
                type="checkbox"
                checked={crossSection.enabled}
                onChange={(e) => onCrossSectionChange({ ...crossSection, enabled: e.target.checked })}
              />
              {crossSection.enabled && (
                <div style={{ display: 'flex', gap: '4px' }}>
                  {(['x', 'y', 'z'] as const).map(axis => (
                    <button
                      key={axis}
                      onClick={() => onCrossSectionChange({ ...crossSection, axis })}
                      style={{
                        padding: '2px 10px',
                        fontSize: '12px',
                        border: '1px solid',
                        borderColor: crossSection.axis === axis ? '#2563eb' : '#cbd5e1',
                        backgroundColor: crossSection.axis === axis ? '#eff6ff' : '#fff',
                        color: crossSection.axis === axis ? '#2563eb' : '#64748b',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        textTransform: 'uppercase',
                      }}
                    >
                      {axis}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {crossSection.enabled && (
              <input
                type="range"
                min={-0.5}
                max={0.5}
                step={0.01}
                value={crossSection.position}
                onChange={(e) => onCrossSectionChange({ ...crossSection, position: Number(e.target.value) })}
                style={{ width: '100%' }}
              />
            )}
          </div>
        </div>

        {/* Right: Forming params & results */}
        <div style={{ flex: '1', minWidth: '260px' }}>
          {/* Forming Parameters */}
          <h3 style={{ fontSize: '15px', fontWeight: 500, marginBottom: '12px', color: '#334155' }}>
            成形パラメータ
          </h3>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '13px', color: '#475569', display: 'block', marginBottom: '4px' }}>材料</label>
            <select
              value={formingParams.material}
              onChange={(e) => onFormingParamsChange({ ...formingParams, material: e.target.value as 'PVC' | 'ABS' | 'PS' })}
              style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
            >
              <option value="PVC">PVC</option>
              <option value="ABS">ABS</option>
              <option value="PS">PS</option>
            </select>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <label style={{ fontSize: '13px', color: '#475569' }}>板厚</label>
              <span style={{ fontSize: '13px', color: '#2563eb' }}>{formingParams.thickness} mm</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={3.0}
              step={0.1}
              value={formingParams.thickness}
              onChange={(e) => onFormingParamsChange({ ...formingParams, thickness: Number(e.target.value) })}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <label style={{ fontSize: '13px', color: '#475569' }}>抜き勾配</label>
              <span style={{ fontSize: '13px', color: '#2563eb' }}>{formingParams.draftAngle}\u00b0</span>
            </div>
            <input
              type="range"
              min={1}
              max={15}
              step={0.5}
              value={formingParams.draftAngle}
              onChange={(e) => onFormingParamsChange({ ...formingParams, draftAngle: Number(e.target.value) })}
              style={{ width: '100%' }}
            />
          </div>

          {/* Check Results */}
          {checkResult && (
            <>
              <h3 style={{ fontSize: '15px', fontWeight: 500, marginBottom: '12px', color: '#334155' }}>
                成形性チェック結果
              </h3>

              {/* Score */}
              <div style={{
                textAlign: 'center',
                padding: '16px',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                marginBottom: '16px',
              }}>
                <div style={{ fontSize: '48px', fontWeight: 700, color: scoreColor }}>
                  {checkResult.score}
                </div>
                <div style={{ fontSize: '13px', color: '#64748b' }}>総合スコア / 100</div>
              </div>

              {/* Individual checks */}
              {[
                { label: '抜き勾配', pass: checkResult.draftAnglePass, detail: `最小角度: ${checkResult.details.minDraftAngle.toFixed(1)}\u00b0` },
                { label: 'アンダーカット', pass: !checkResult.undercutDetected, detail: `検出数: ${checkResult.details.undercutCount}` },
                { label: '板厚検証', pass: checkResult.thicknessPass, detail: `最薄部: ${checkResult.details.minThickness.toFixed(2)}mm` },
              ].map((item, i) => (
                <div key={i} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  backgroundColor: item.pass ? '#f0fdf4' : '#fef2f2',
                  borderRadius: '6px',
                  marginBottom: '8px',
                  border: `1px solid ${item.pass ? '#bbf7d0' : '#fecaca'}`,
                }}>
                  <span style={{ fontSize: '16px' }}>{item.pass ? '\u2705' : '\u274c'}</span>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500, color: '#1e293b' }}>{item.label}</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>{item.detail}</div>
                  </div>
                </div>
              ))}

              <div style={{
                marginTop: '12px',
                padding: '8px 12px',
                backgroundColor: '#f0f9ff',
                borderRadius: '6px',
                fontSize: '12px',
                color: '#475569',
                border: '1px solid #bfdbfe',
              }}>
                成形法: 真空成形 / 型: オス型 / 抜き方向: Z軸
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
