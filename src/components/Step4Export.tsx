import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import type { ExportSettings } from '../types';
import {
  exportSTLBinary,
  exportSTLAscii,
  exportOBJ,
  exportPLY,
  estimateFileSize,
  downloadBlob,
} from '../utils/exporters';

interface Step4ExportProps {
  geometry: THREE.BufferGeometry;
}

const formats: { value: ExportSettings['format']; label: string; ext: string }[] = [
  { value: 'stl-binary', label: 'STL (Binary)', ext: '.stl' },
  { value: 'stl-ascii', label: 'STL (ASCII)', ext: '.stl' },
  { value: 'obj', label: 'OBJ', ext: '.obj' },
  { value: 'ply', label: 'PLY', ext: '.ply' },
];

export const Step4Export: React.FC<Step4ExportProps> = ({ geometry }) => {
  const [settings, setSettings] = useState<ExportSettings>({
    format: 'stl-binary',
    scale: 1,
    unit: 'mm',
  });

  const fileSizes = useMemo(() => estimateFileSize(geometry), [geometry]);

  const handleExport = (format: ExportSettings['format']) => {
    const s = { ...settings, format };
    let blob: Blob;
    let ext: string;

    switch (format) {
      case 'stl-binary':
        blob = exportSTLBinary(geometry, s);
        ext = '.stl';
        break;
      case 'stl-ascii':
        blob = exportSTLAscii(geometry, s);
        ext = '.stl';
        break;
      case 'obj':
        blob = exportOBJ(geometry, s);
        ext = '.obj';
        break;
      case 'ply':
        blob = exportPLY(geometry, s);
        ext = '.ply';
        break;
    }

    downloadBlob(blob, `kawo_mask${ext}`);
  };

  const handleExportAll = () => {
    for (const f of formats) {
      handleExport(f.value);
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px', color: '#1e293b' }}>
        Step 4: データ出力
      </h2>

      {/* Export settings */}
      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', marginBottom: '24px' }}>
        <div style={{ flex: '1', minWidth: '260px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 500, marginBottom: '12px', color: '#334155' }}>
            エクスポート設定
          </h3>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <label style={{ fontSize: '13px', color: '#475569' }}>スケール倍率</label>
              <span style={{ fontSize: '13px', color: '#2563eb', fontWeight: 500 }}>{settings.scale}x</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={10}
              step={0.1}
              value={settings.scale}
              onChange={(e) => setSettings({ ...settings, scale: Number(e.target.value) })}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '13px', color: '#475569', display: 'block', marginBottom: '4px' }}>座標系単位</label>
            <div style={{ display: 'flex', gap: '4px' }}>
              {(['mm', 'cm', 'inch'] as const).map(unit => (
                <button
                  key={unit}
                  onClick={() => setSettings({ ...settings, unit })}
                  style={{
                    flex: 1,
                    padding: '8px',
                    fontSize: '13px',
                    border: '1px solid',
                    borderColor: settings.unit === unit ? '#2563eb' : '#cbd5e1',
                    backgroundColor: settings.unit === unit ? '#eff6ff' : '#fff',
                    color: settings.unit === unit ? '#2563eb' : '#64748b',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontWeight: settings.unit === unit ? 600 : 400,
                  }}
                >
                  {unit}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* File format cards */}
        <div style={{ flex: '2', minWidth: '350px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 500, marginBottom: '12px', color: '#334155' }}>
            出力形式
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px' }}>
            {formats.map(f => (
              <div
                key={f.value}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '16px',
                  backgroundColor: '#fff',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '15px', fontWeight: 600, color: '#1e293b', marginBottom: '4px' }}>
                  {f.label}
                </div>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '12px' }}>
                  推定サイズ: {fileSizes[f.value]}
                </div>
                <button
                  onClick={() => handleExport(f.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    backgroundColor: '#2563eb',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  ダウンロード
                </button>
              </div>
            ))}
          </div>

          <button
            onClick={handleExportAll}
            style={{
              marginTop: '16px',
              width: '100%',
              padding: '12px',
              backgroundColor: '#16a34a',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            全フォーマット一括ダウンロード
          </button>
        </div>
      </div>
    </div>
  );
};
