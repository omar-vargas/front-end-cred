import { useContext } from 'react';
import { WizardContext } from '../contexts/WizardContext';

export function useWizard() {
  const ctx = useContext(WizardContext);
  if (!ctx) throw new Error('useWizard debe usarse dentro de <WizardProvider>');
  return ctx;
}
