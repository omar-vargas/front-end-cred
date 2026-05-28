import React from 'react';
import Sidebar from '../../components/layout/Sidebar';
import Step1Form from './steps/Step1Form';
import Step2Execution from './steps/Step2Execution';
import Step3Results from './steps/Step3Results';
import { WizardProvider } from '../../contexts/WizardContext';
import { useWizard } from '../../hooks/useWizard';
import './WizardPage.css';
import './steps/Step2Execution.css';
import './steps/Step3Results.css';

function WizardContent({ onCancel, onFinish }) {
  const { step, advanceStep } = useWizard();

  return (
    <div id="s-wizard">
      <div className="wiz-shell">
        <Sidebar />
        <div className="wiz-body">
          {step === 0 && <Step1Form onCancel={onCancel} />}
          {step === 1 && (
            <Step2Execution
              onGoResults={() => advanceStep(2)}
            />
          )}
          {step === 2 && <Step3Results onBack={onFinish} />}
        </div>
      </div>
    </div>
  );
}

export default function WizardPage({ onCancel, onFinish }) {
  return (
    <WizardProvider>
      <WizardContent onCancel={onCancel} onFinish={onFinish} />
    </WizardProvider>
  );
}
