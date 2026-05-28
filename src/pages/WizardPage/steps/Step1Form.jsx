import React, { useState } from 'react';
import Button from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';
import DropZone from '../../../components/ui/DropZone';
import { useWizard } from '../../../hooks/useWizard';
import {
  PRIORITIES, NEED_TYPES, INITIATIVE_TYPES, IMPACTED_AREAS, HORIZONS,
} from '../../../api/estimaciones';
import '../../../styles/forms.css';
import '../WizardPage.css';

export default function Step1Form({ onCancel }) {
  const { formData, updateForm, setExecData, advanceStep } = useWizard();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const charCount = (formData.rawText || '').trim().length;
  const hasFiles  = formData.archivos?.length > 0;
  const canSubmit = charCount >= 50 || hasFiles;

  function openConfirm() {
    if (!canSubmit) return;
    setExecData({
      cliente:      formData.clientName,
      prioridad:    formData.priority,
      requerimiento: formData.rawText.trim() || '(sin requerimiento ingresado)',
    });
    setConfirmOpen(true);
  }

  function startExec() {
    setConfirmOpen(false);
    advanceStep(1);
  }

  return (
    <>
      <div className="wh">Contexto y requerimiento</div>
      <div className="ws">Completa los datos del proyecto. El requerimiento se estructurará automáticamente vía IA (Fase 0).</div>

      {/* ── Contexto de negocio ── */}
      <div className="section-deco">
        <div className="section-deco-line" /><div className="section-deco-label">Contexto de negocio</div>
      </div>

      <div className="g2">
        <div className="fl">
          <label>Cliente *</label>
          <input className="fi" value={formData.clientName} onChange={(e) => updateForm({ clientName: e.target.value })} placeholder="Nombre del cliente" />
        </div>
        <div className="fl">
          <label>Unidad / Área solicitante</label>
          <input className="fi" value={formData.businessArea} onChange={(e) => updateForm({ businessArea: e.target.value })} placeholder="Ej. Unidad de Analítica" />
        </div>
        <div className="fl">
          <label>Patrocinador estratégico</label>
          <input className="fi" value={formData.strategicManager} onChange={(e) => updateForm({ strategicManager: e.target.value })} placeholder="Nombre del patrocinador" />
        </div>
        <div className="fl">
          <label>Área impactada</label>
          <select className="fi" value={formData.impactedArea} onChange={(e) => updateForm({ impactedArea: e.target.value })}>
            {IMPACTED_AREAS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
      </div>

      <div className="fl">
        <label>Objetivo del proyecto</label>
        <input className="fi" value={formData.projectObjective} onChange={(e) => updateForm({ projectObjective: e.target.value })} placeholder="Reducir costos, mejorar tiempos…" />
      </div>

      {/* ── Clasificación ── */}
      <div className="section-deco" style={{ marginTop: '.25rem' }}>
        <div className="section-deco-line" /><div className="section-deco-label">Clasificación del proyecto</div>
      </div>

      <div className="g3">
        <div className="fl">
          <label>Tipo de iniciativa</label>
          <select className="fi" value={formData.initiativeType} onChange={(e) => updateForm({ initiativeType: e.target.value })}>
            {INITIATIVE_TYPES.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div className="fl">
          <label>Tipo de necesidad</label>
          <select className="fi" value={formData.needType} onChange={(e) => updateForm({ needType: e.target.value })}>
            {NEED_TYPES.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div className="fl">
          <label>Prioridad</label>
          <select
            className="fi"
            value={formData.priority}
            onChange={(e) => updateForm({ priority: e.target.value })}
            style={{ fontWeight: 700, color: formData.priority === 'ALTA' ? '#901037' : formData.priority === 'MEDIA' ? '#3a7d1e' : '#07009c' }}
          >
            {PRIORITIES.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div className="fl">
          <label>Horizonte</label>
          <select className="fi" value={formData.horizon} onChange={(e) => updateForm({ horizon: e.target.value })}>
            {HORIZONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div className="fl">
          <label>ID de estimación</label>
          <input className="fi" value={formData.estimationId} onChange={(e) => updateForm({ estimationId: e.target.value })} />
        </div>
        <div className="fl">
          <label>Modelo LLM</label>
          <select className="fi" value={formData.llmModel} onChange={(e) => updateForm({ llmModel: e.target.value })}>
            <option value="gpt-5.2-chat">gpt-5.2-chat (rápido)</option>
            <option value="gpt-5.2-alt">GPT-5.2-alt (Azure sandbox)</option>
            <option value="gpt-5-pro">gpt-5-pro</option>
            <option value="claude-sonnet-4">Claude Sonnet 4</option>
          </select>
        </div>
      </div>

      <div className="g2" style={{ marginBottom: '.5rem', alignItems: 'center' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontWeight: 600, color: 'var(--azul-dark-100)', cursor: 'pointer' }}>
          <input type="checkbox" checked={formData.fastMode} onChange={(e) => updateForm({ fastMode: e.target.checked })} />
          Modo rápido (omite agentes de arquitectura)
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontWeight: 600, color: 'var(--azul-dark-100)', cursor: 'pointer' }}>
          <input type="checkbox" checked={formData.asyncMode} onChange={(e) => updateForm({ asyncMode: e.target.checked })} />
          Ejecución asíncrona (recomendada)
        </label>
      </div>

      <hr className="divider" />

      {/* ── Requerimiento ── */}
      <div className="section-deco">
        <div className="section-deco-line" /><div className="section-deco-label">Requerimiento (Fase 0)</div>
      </div>

      <div className="g2" style={{ marginBottom: '.75rem', alignItems: 'stretch' }}>
        <div className="fl" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column' }}>
          <label style={{ marginBottom: 4 }}>
            Requerimiento en lenguaje natural *
            <span style={{ marginLeft: 8, fontWeight: 300, color: charCount < 50 ? 'var(--rojo-300)' : 'var(--s500)' }}>
              {charCount} / mín. 50 chars
            </span>
          </label>
          <textarea
            className="fi"
            rows={5}
            style={{ flex: 1 }}
            placeholder="Describe el requerimiento en lenguaje natural. El sistema lo estructurará automáticamente…"
            value={formData.rawText}
            onChange={(e) => updateForm({ rawText: e.target.value })}
          />
        </div>
        <div className="fl" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column' }}>
          <label style={{ marginBottom: 4 }}>
            Documentos de soporte <span style={{ color: 'var(--gris-500)', fontWeight: 300 }}>(opcional)</span>
          </label>
          <DropZone onFiles={(f) => updateForm({ archivos: f })} />
          {hasFiles && (
            <div style={{ fontSize: 10, color: 'var(--s500)', marginTop: 4 }}>
              {formData.archivos.length} archivo(s) — pueden cumplir los 50 chars mínimos.
            </div>
          )}
        </div>
      </div>

      {!canSubmit && (
        <div style={{ fontSize: 11, color: 'var(--rojo-300)', marginBottom: '.5rem' }}>
          Escribe al menos 50 caracteres o sube un archivo para continuar.
        </div>
      )}

      <div className="wiz-actions">
        <Button variant="ghost" onClick={onCancel}>← Cancelar</Button>
        <Button variant="primary" onClick={openConfirm} disabled={!canSubmit}>
          Ejecutar estimación
        </Button>
      </div>

      {/* Modal confirmación */}
      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Confirmar estimación">
        <div className="modal-summary">
          <div className="modal-row"><span className="modal-key">Cliente</span><span className="modal-val">{formData.clientName}</span></div>
          <div className="modal-row"><span className="modal-key">Prioridad</span><span className="modal-val">{formData.priority}</span></div>
          <div className="modal-row"><span className="modal-key">Modo</span><span className="modal-val">{formData.asyncMode ? 'Asíncrono' : 'Síncrono'} · {formData.fastMode ? 'Fast' : 'Completo'}</span></div>
          <div className="modal-row" style={{ flexDirection: 'column', gap: 4 }}>
            <span className="modal-key">Requerimiento</span>
            <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--negro)', lineHeight: 1.5, fontStyle: 'italic' }}>
              {(formData.rawText.trim() || '(sin requerimiento)').substring(0, 200)}
            </span>
          </div>
          {hasFiles && (
            <div className="modal-row"><span className="modal-key">Archivos</span><span className="modal-val">{formData.archivos.length} adjunto(s)</span></div>
          )}
        </div>
        <div className="time-est">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="6" stroke="#0c00ff" strokeWidth="1.3"/><path d="M7 4v3.5l2 1.5" stroke="#0c00ff" strokeWidth="1.3" strokeLinecap="round"/></svg>
          Tiempo estimado: <strong style={{ marginLeft: 4 }}>2–5 minutos</strong>
        </div>
        <div className="modal-actions">
          <Button variant="ghost" onClick={() => setConfirmOpen(false)}>Cancelar</Button>
          <Button variant="primary" onClick={startExec}>Confirmar y ejecutar</Button>
        </div>
      </Modal>
    </>
  );
}
