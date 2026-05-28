import React, { createContext, useState, useCallback } from 'react';

export const WizardContext = createContext(null);

const INITIAL_FORM = {
  // Identificación
  estimationId:   'EST-2026',
  // Cliente
  clientName:     'Cliente Ejemplo',
  businessArea:   'UNIDAD DE ANALÍTICA',
  strategicManager: 'DIRECTOR DE TRANSFORMACIÓN',
  // Clasificación
  impactedArea:   'OPERACIONES',
  projectObjective: '',
  initiativeType: 'TRANSFORMACIÓN DIGITAL',
  needType:       'EFICIENCIA',
  priority:       'ALTA',
  horizon:        'RENTABILIZAR EL NEGOCIO',
  // Requerimiento
  rawText:        '',
  archivos:       [],
  // Opciones de ejecución
  fastMode:       true,
  llmModel:       'gpt-5.2-chat',
  asyncMode:      true,
};

export function WizardProvider({ children }) {
  const [step, setStep]             = useState(0);
  const [maxVisited, setMaxVisited] = useState(0);
  const [formData, setFormData]     = useState(INITIAL_FORM);
  const [execData, setExecData]     = useState(null);
  const [execStartTime, setExecStartTime] = useState(null);
  // Respuesta real del backend
  const [responseData, setResponseData] = useState(null);

  const goStep = useCallback((idx) => { setStep(idx); }, []);

  const advanceStep = useCallback((idx) => {
    setStep(idx);
    setMaxVisited((prev) => Math.max(prev, idx));
  }, []);

  const resetWizard = useCallback(() => {
    setStep(0);
    setMaxVisited(0);
    setFormData(INITIAL_FORM);
    setExecData(null);
    setExecStartTime(null);
    setResponseData(null);
  }, []);

  const updateForm = useCallback((patch) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  }, []);

  return (
    <WizardContext.Provider
      value={{
        step, maxVisited, formData, execData, execStartTime, responseData,
        goStep, advanceStep, resetWizard, updateForm,
        setExecData, setExecStartTime, setResponseData,
      }}
    >
      {children}
    </WizardContext.Provider>
  );
}
