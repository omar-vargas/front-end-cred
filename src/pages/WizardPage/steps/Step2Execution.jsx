import React, { useState, useEffect, useRef, useCallback } from 'react';
import Spinner from '../../../components/ui/Spinner';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { useWizard } from '../../../hooks/useWizard';
import {
  buildRawTextBody,
  runEstimation,
  runEstimationWithFiles,
  startAsyncEstimation,
  pollJob,
} from '../../../api/estimaciones';
import './Step2Execution.css';

const AGENTS = [
  'Clasificación técnica',
  'Alcance funcional',
  'Arquitectura cloud',
  'Estimación PERT',
  'Análisis de riesgos',
  'Captura de valor',
];

export default function Step2Execution({ onGoResults }) {
  const {
    formData, execData, setExecStartTime,
    advanceStep, setResponseData,
  } = useWizard();

  const [phase, setPhase]         = useState('Iniciando…');
  const [pct, setPct]             = useState(5);
  const [runningIdx, setRunningIdx] = useState(0);
  const [statusText, setStatusText] = useState('Enviando requerimiento al backend…');
  const [done, setDone]           = useState(false);
  const [totalTime, setTotalTime] = useState('—');
  const [error, setError]         = useState(null);
  const [stopOpen, setStopOpen]   = useState(false);
  const [stoppedOpen, setStoppedOpen] = useState(false);
  const abortRef = useRef(false);
  const startRef = useRef(null);

  // ─── Ejecución real ──────────────────────────────────────────────────────────
  const runEstimationFlow = useCallback(async () => {
    abortRef.current = false;
    startRef.current = Date.now();
    setExecStartTime(startRef.current);

    const body = buildRawTextBody(formData);

    try {
      let result;

      if (formData.asyncMode) {
        // ── Modo asíncrono ──────────────────────────────────────────────────
        setStatusText('Enviando estimación al backend (async)…');
        setPhase('Fase 0 · estructurando requerimiento');
        setPct(8);

        const jobData = await startAsyncEstimation(body, formData.archivos);
        if (abortRef.current) return;

        const jobId = jobData.job_id || jobData.id || '—';
        setStatusText(`Job encolado: ${jobId}. Esperando procesamiento…`);
        setPhase('Fases A → B → C · procesando');
        setPct(15);

        result = await pollJob(jobData.status_url, {
          signal: { get aborted() { return abortRef.current; } },
          onProgress: (status) => {
            if (abortRef.current) return;
            const statusMap = {
              pending:   { pct: 20, phase: 'En cola…', agent: 0 },
              running:   { pct: 50, phase: 'Ejecutando agentes…', agent: 3 },
              succeeded: { pct: 100, phase: 'Finalizado', agent: 5 },
            };
            const s = statusMap[status] || { pct: 35, phase: status, agent: 2 };
            setPct(s.pct);
            setPhase(s.phase);
            setRunningIdx(s.agent);
            setStatusText(`Estado del job: ${status.toUpperCase()}`);
          },
        });

      } else {
        // ── Modo síncrono ───────────────────────────────────────────────────
        setStatusText('Ejecutando estimación (puede tardar 2-5 min)…');
        setPhase('Fases A + B + C · procesando');
        setPct(10);

        if (formData.archivos?.length > 0) {
          result = await runEstimationWithFiles(body, formData.archivos);
        } else {
          result = await runEstimation(body);
        }
      }

      if (abortRef.current) return;

      // ── Éxito ──────────────────────────────────────────────────────────────
      setResponseData(result);
      advanceStep(2);
      const secs = Math.round((Date.now() - startRef.current) / 1000);
      setTotalTime(secs < 60 ? `${secs}s` : `${Math.floor(secs / 60)}m ${secs % 60}s`);
      setRunningIdx(6);
      setPct(100);
      setPhase('Completado');
      setStatusText('¡Estimación completada exitosamente!');
      setDone(true);

    } catch (e) {
      if (abortRef.current) return;
      setError(e.message || 'Error desconocido');
      setStatusText('Error al ejecutar la estimación');
    }
  }, [formData, advanceStep, setExecStartTime, setResponseData]);

  useEffect(() => {
    runEstimationFlow();
    return () => { abortRef.current = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleStop() {
    abortRef.current = true;
    setStopOpen(false);
    setStoppedOpen(true);
  }

  function continueAfterStop() {
    setStoppedOpen(false);
    setError(null);
    setDone(false);
    setRunningIdx(0);
    setPct(5);
    setPhase('Iniciando…');
    setStatusText('');
    abortRef.current = false;
    runEstimationFlow();
  }

  return (
    <>
      <div className="wh">Ejecutando estimación</div>
      <div className="ws">{phase}</div>

      {!done && !error && (
        <>
          {/* Resumen de la ejecución */}
          {execData && (
            <div className="exec-summary-bar">
              <div><span className="exec-sum-lbl">Cliente</span><div className="exec-sum-val">{execData.cliente}</div></div>
              <div><span className="exec-sum-lbl">Prioridad</span><div className="exec-sum-val">{execData.prioridad}</div></div>
              <div style={{ flex: 1, minWidth: 180 }}>
                <span className="exec-sum-lbl">Requerimiento</span>
                <div className="exec-sum-req">{execData.requerimiento?.substring(0, 120)}</div>
              </div>
            </div>
          )}

          <div className="exec-header">
            <div className="exec-info">
              <Spinner size={28} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{statusText}</div>
                <div style={{ fontSize: 11, fontWeight: 300, color: 'var(--gris-500)', marginTop: 1 }}>
                  {formData.asyncMode ? 'Modo asíncrono — polling cada 5s' : 'Modo síncrono'}
                </div>
              </div>
            </div>
            <Button variant="danger" size="sm" onClick={() => setStopOpen(true)}>Detener</Button>
          </div>

          {/* Grid de agentes */}
          <div className="agent-grid">
            {AGENTS.map((name, i) => {
              const cls = i < runningIdx ? 'completed' : i === runningIdx ? 'running' : '';
              return (
                <div key={name} className={`agent-card ${cls}`}>
                  <div className="agent-name">{name}</div>
                  <div className="agent-state">
                    {i < runningIdx  && <span className="dot-done2" />}
                    {i === runningIdx && <span className="dot-live"  />}
                    {i > runningIdx  && <span className="dot-wait"  />}
                    {' '}
                    {i < runningIdx ? 'Completado' : i === runningIdx ? 'Ejecutando' : 'Pendiente'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Barra de progreso */}
          <div style={{ marginBottom: '1rem' }}>
            <div className="pbar-wrap"><div className="pbar-fill" style={{ width: `${pct}%` }} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontWeight: 600, color: 'var(--azul-dark-100)', marginTop: 5 }}>
              <span>{Math.min(runningIdx + 1, 6)} de 6 agentes</span>
              <span>{pct}%</span>
            </div>
          </div>
        </>
      )}

      {/* Error */}
      {error && !done && (
        <div style={{ padding: '1.5rem', border: '1.5px solid #f47b9f', borderRadius: 'var(--r-md)', background: '#fde8ef', marginBottom: '1rem' }}>
          <div style={{ fontWeight: 700, color: 'var(--rojo-300)', marginBottom: 8 }}>Error al ejecutar la estimación</div>
          <div style={{ fontSize: 12, color: '#555', lineHeight: 1.6 }}>{error}</div>
          <div style={{ marginTop: '1rem', display: 'flex', gap: 8 }}>
            <Button variant="primary" onClick={() => { setError(null); runEstimationFlow(); }}>Reintentar</Button>
            <Button variant="ghost" onClick={() => setStoppedOpen(true)}>Cancelar</Button>
          </div>
        </div>
      )}

      {/* Pantalla de éxito */}
      {done && (
        <div className="exec-success">
          <div className="success-ring">
            <svg className="success-confetti" width="200" height="200" viewBox="0 0 200 200">
              <circle cx="100" cy="10"  r="5" fill="#0c00ff" opacity=".6"/>
              <circle cx="180" cy="60"  r="4" fill="#cd00ff" opacity=".5"/>
              <circle cx="190" cy="140" r="6" fill="#4fd3cd" opacity=".4"/>
              <circle cx="100" cy="192" r="5" fill="#0c00ff" opacity=".6"/>
              <circle cx="10"  cy="140" r="4" fill="#cd00ff" opacity=".5"/>
              <circle cx="18"  cy="60"  r="6" fill="#4fd3cd" opacity=".4"/>
            </svg>
            <svg width="100" height="100" viewBox="0 0 100 100" fill="none">
              <defs>
                <linearGradient id="ok-grad2" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%"   stopColor="#4fd3cd"/>
                  <stop offset="50%"  stopColor="#0c00ff"/>
                  <stop offset="100%" stopColor="#cd00ff"/>
                </linearGradient>
              </defs>
              <circle cx="50" cy="50" r="46" stroke="url(#ok-grad2)" strokeWidth="4" fill="none"/>
              <circle cx="50" cy="50" r="36" fill="#e7e6ff" opacity=".4"/>
              <path d="M30 51l14 14 26-28" stroke="url(#ok-grad2)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>¡Estimación completada!</div>
            <div style={{ fontSize: 13, fontWeight: 300, color: 'var(--gris-500)', maxWidth: 320, lineHeight: 1.7 }}>
              Los agentes finalizaron exitosamente. Tu workbook está listo para revisar y exportar.
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 20px', background: 'var(--p50)', border: '1.5px solid var(--p100)', borderRadius: 'var(--r-md)', fontSize: 12, fontWeight: 600, color: 'var(--p500)' }}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="6" stroke="#0c00ff" strokeWidth="1.3"/><path d="M7 4v3.5l2 1.5" stroke="#0c00ff" strokeWidth="1.3" strokeLinecap="round"/></svg>
            Tiempo total: <strong style={{ marginLeft: 4 }}>{totalTime}</strong>
          </div>
          <Button variant="primary" style={{ padding: '11px 36px', fontSize: 14 }} onClick={onGoResults}>
            Ver resultados →
          </Button>
        </div>
      )}

      {/* Modal: confirmar detención */}
      <Modal open={stopOpen} onClose={() => setStopOpen(false)} width="400px">
        <div style={{ textAlign: 'center', padding: '.5rem 0 .25rem' }}>
          <svg width="96" height="96" viewBox="0 0 96 96" fill="none">
            <defs><linearGradient id="warn-bg2" x1="0" y1="0" x2="96" y2="96" gradientUnits="userSpaceOnUse"><stop offset="0%" stopColor="#fde8ef"/><stop offset="100%" stopColor="#fae6ff"/></linearGradient></defs>
            <circle cx="48" cy="48" r="44" fill="url(#warn-bg2)"/>
            <circle cx="48" cy="48" r="44" stroke="#ec1b5a" strokeWidth="2" strokeDasharray="6 4" opacity=".4"/>
            <rect x="30" y="28" width="14" height="40" rx="4" fill="#ec1b5a"/>
            <rect x="52" y="28" width="14" height="40" rx="4" fill="#cd00ff"/>
          </svg>
        </div>
        <div className="modal-title" style={{ textAlign: 'center' }}>Detener estimación</div>
        <div style={{ fontSize: 13, color: 'var(--gris-500)', lineHeight: 1.65, textAlign: 'center' }}>
          La estimación en curso será interrumpida. Podrás reiniciarla desde el formulario.
        </div>
        <div className="modal-actions" style={{ justifyContent: 'center' }}>
          <Button variant="ghost" onClick={() => setStopOpen(false)}>Cancelar</Button>
          <Button variant="danger" onClick={handleStop}>Detener</Button>
        </div>
      </Modal>

      {/* Modal: proceso detenido */}
      <Modal open={stoppedOpen} onClose={() => {}} width="400px">
        <div style={{ textAlign: 'center' }}>
          <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
            <circle cx="40" cy="40" r="36" fill="#fde8ef" stroke="#f47b9f" strokeWidth="1.5"/>
            <rect x="24" y="22" width="12" height="36" rx="3.5" fill="#ec1b5a" opacity=".7"/>
            <rect x="44" y="22" width="12" height="36" rx="3.5" fill="#ec1b5a" opacity=".7"/>
          </svg>
        </div>
        <div className="modal-title" style={{ textAlign: 'center' }}>Estimación detenida</div>
        <div style={{ fontSize: 12, color: 'var(--gris-500)', textAlign: 'center', lineHeight: 1.6 }}>
          Puedes volver al formulario para editar los datos y reiniciar la estimación.
        </div>
        <div className="modal-actions" style={{ justifyContent: 'center' }}>
          <Button variant="primary" onClick={continueAfterStop}>Reintentar</Button>
        </div>
      </Modal>
    </>
  );
}
