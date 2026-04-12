import React from 'react';

interface StepperProps {
  currentStep: number;
  onStepClick: (step: number) => void;
  maxReachedStep: number;
}

const steps = [
  { label: '2D CADインポート', icon: '1' },
  { label: '3D化', icon: '2' },
  { label: '成形チェック', icon: '3' },
  { label: 'データ出力', icon: '4' },
];

export const Stepper: React.FC<StepperProps> = ({ currentStep, onStepClick, maxReachedStep }) => {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px 0',
      gap: '0',
    }}>
      {steps.map((step, i) => (
        <React.Fragment key={i}>
          <div
            onClick={() => i <= maxReachedStep ? onStepClick(i) : undefined}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              cursor: i <= maxReachedStep ? 'pointer' : 'default',
              opacity: i <= maxReachedStep ? 1 : 0.4,
              minWidth: '120px',
            }}
          >
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              fontSize: '16px',
              backgroundColor: i === currentStep ? '#2563eb' : i < currentStep ? '#16a34a' : '#94a3b8',
              color: 'white',
              transition: 'background-color 0.2s',
            }}>
              {i < currentStep ? '\u2713' : step.icon}
            </div>
            <span style={{
              marginTop: '6px',
              fontSize: '13px',
              fontWeight: i === currentStep ? 600 : 400,
              color: i === currentStep ? '#2563eb' : '#64748b',
            }}>
              {step.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div style={{
              flex: '1',
              height: '2px',
              backgroundColor: i < currentStep ? '#16a34a' : '#cbd5e1',
              minWidth: '40px',
              maxWidth: '100px',
              marginTop: '-18px',
            }} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};
