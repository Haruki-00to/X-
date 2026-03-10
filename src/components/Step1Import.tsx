import React, { useCallback, useRef, useState } from 'react';

interface Step1ImportProps {
  onFileLoaded: (file: File, url: string) => void;
  imageUrl: string | null;
}

export const Step1Import: React.FC<Step1ImportProps> = ({ onFileLoaded, imageUrl }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp|pdf)$/i)) {
      alert('対応形式: PDF, JPG, PNG');
      return;
    }
    const url = URL.createObjectURL(file);
    onFileLoaded(file, url);
  }, [onFileLoaded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setIsDragging(false), []);

  return (
    <div style={{ padding: '20px' }}>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px', color: '#1e293b' }}>
        Step 1: 2D CAD図面をインポート
      </h2>
      <p style={{ color: '#64748b', marginBottom: '24px' }}>
        お面のデザイン画像（PDF / JPG / PNG）をアップロードしてください。
      </p>

      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        style={{
          border: `2px dashed ${isDragging ? '#2563eb' : '#cbd5e1'}`,
          borderRadius: '12px',
          padding: '48px',
          textAlign: 'center',
          cursor: 'pointer',
          backgroundColor: isDragging ? '#eff6ff' : '#f8fafc',
          transition: 'all 0.2s',
        }}
      >
        <div style={{ fontSize: '48px', marginBottom: '12px' }}>
          {imageUrl ? '\u2705' : '\u{1F4C1}'}
        </div>
        <p style={{ fontSize: '16px', fontWeight: 500, color: '#475569' }}>
          {isDragging ? 'ここにドロップ' : 'クリックまたはドラッグ＆ドロップでファイルを選択'}
        </p>
        <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '8px' }}>
          対応形式: PDF, JPG, PNG (最大20MB)
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp"
          style={{ display: 'none' }}
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
      </div>

      {imageUrl && (
        <div style={{ marginTop: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 500, marginBottom: '12px', color: '#334155' }}>
            プレビュー
          </h3>
          <div style={{
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            overflow: 'hidden',
            maxWidth: '512px',
            backgroundColor: '#fff',
          }}>
            <img
              src={imageUrl}
              alt="アップロード画像"
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
