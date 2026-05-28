import React, { useState, useMemo } from 'react';
import Button from '../../../components/ui/Button';
import { useWizard } from '../../../hooks/useWizard';
import { extractSheets, displaySheetName } from '../../../api/estimaciones';
import TabPert from './results/TabPert';
import './Step3Results.css';
import '../../../styles/tables.css';

// ─── Utilidades ───────────────────────────────────────────────────────────────

function isNameOf(name, keywords) {
  const low = (name || '').toLowerCase();
  return keywords.every((k) => low.includes(k));
}

function classify(name) {
  if (isNameOf(name, ['pert'])) return 'pert';
  if (isNameOf(name, ['generacion', 'valor']) || isNameOf(name, ['generación', 'valor'])) return 'gen';
  if (isNameOf(name, ['captura', 'valor'])) return 'cap';
  return 'other';
}

// ─── Render genérico de una hoja como tabla HTML ──────────────────────────────

function SheetTable({ rows }) {
  if (!rows || rows.length === 0) {
    return <div className="sheet-empty">Esta hoja no contiene datos.</div>;
  }
  const headers = Object.keys(rows[0] || {});
  return (
    <div className="sheet-table-wrap">
      <table className="t-full">
        <thead>
          <tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {headers.map((h) => <td key={h}>{row[h] == null ? '' : String(row[h])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Métricas derivadas del workbook ─────────────────────────────────────────

function deriveMetrics(sheets) {
  if (!sheets) return [];
  const pertRows = Object.entries(sheets).filter(([n]) => isNameOf(n, ['pert'])).flatMap(([, r]) => r);
  const azureRows = Object.entries(sheets).filter(([n]) => isNameOf(n, ['azure']) || isNameOf(n, ['servicio'])).flatMap(([, r]) => r);
  const riskRows  = Object.entries(sheets).filter(([n]) => isNameOf(n, ['riesgo'])).flatMap(([, r]) => r);

  // Total horas PERT
  let totalHours = 0;
  for (const row of pertRows) {
    const raw = row['tiempo_probable_sr'] || row['tiempo_probable'] || row['tiempo_actividad'] || '';
    const num = Number.parseFloat(String(raw).replace(',', '.'));
    if (!Number.isNaN(num)) totalHours += num;
  }

  return [
    { label: 'Actividades PERT',   val: pertRows.length  || '—',  sub: 'filas en hoja PERT' },
    { label: 'Servicios Azure',    val: azureRows.length || '—',  sub: 'servicios identificados' },
    { label: 'Riesgos',            val: riskRows.length  || '—',  sub: 'riesgos encontrados' },
    { label: 'Total horas est.',   val: totalHours > 0 ? `${totalHours.toFixed(0)}h` : '—', sub: 'suma tiempo probable' },
    { label: 'Hojas generadas',    val: Object.keys(sheets).length, sub: 'hojas en el workbook' },
  ];
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function Step3Results({ onBack }) {
  const { formData, responseData } = useWizard();
  const [activeSheet, setActiveSheet] = useState(null);

  // Extraer hojas del responseData real
  const sheets = useMemo(() => {
    if (!responseData) return null;
    return extractSheets(responseData);
  }, [responseData]);

  const metrics = useMemo(() => deriveMetrics(sheets), [sheets]);

  // Clasificar hojas en categorías
  const { otherSheets, pertEntry, genEntry, capEntry } = useMemo(() => {
    if (!sheets) return { otherSheets: [], pertEntry: null, genEntry: null, capEntry: null };
    const other = [];
    let pertEntry = null, genEntry = null, capEntry = null;
    for (const [name, rows] of Object.entries(sheets)) {
      const cls = classify(name);
      if (cls === 'pert') pertEntry = [name, rows];
      else if (cls === 'gen') genEntry = [name, rows];
      else if (cls === 'cap') capEntry = [name, rows];
      else other.push([name, rows]);
    }
    return { otherSheets: other, pertEntry, genEntry, capEntry };
  }, [sheets]);

  // Construir lista de tabs
  const tabs = useMemo(() => {
    const list = otherSheets.map(([name]) => ({ id: name, label: displaySheetName(name) }));
    if (pertEntry) list.push({ id: '__pert__', label: 'ESTIMACIÓN PERT' });
    if (genEntry || capEntry) list.push({ id: '__valor__', label: 'GENERACIÓN Y CAPTURA DE VALOR' });
    return list;
  }, [otherSheets, pertEntry, genEntry, capEntry]);

  // Tab activo por defecto
  const current = activeSheet || (tabs[0]?.id ?? null);

  // Exportar JSON como archivo (fallback sin backend de Excel)
  function handleExport() {
    if (!sheets) return;
    const dataStr = JSON.stringify(sheets, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `estimacion_${formData.estimationId || 'workbook'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Sin respuesta del backend → aviso
  if (!sheets) {
    return (
      <>
        <div className="wh">Resultados de la estimación</div>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--gris-500)', lineHeight: 1.8 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
          <div>No se recibieron hojas del backend.</div>
          <div style={{ fontSize: 11 }}>Verifica que la estimación haya finalizado correctamente.</div>
          <div style={{ marginTop: '1.5rem' }}>
            <Button variant="ghost" onClick={onBack}>← Volver</Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Header */}
      <div className="res-header">
        <div>
          <div className="wh" style={{ marginBottom: 3 }}>Estimación completada</div>
          <div style={{ fontSize: 11, fontWeight: 300, color: 'var(--gris-500)' }}>
            {formData.estimationId} · {formData.clientName}
            <span className="badge b-done" style={{ marginLeft: 8 }}>Completado</span>
          </div>
        </div>
        <Button variant="primary" size="sm" onClick={handleExport}>↓ Exportar JSON</Button>
      </div>

      {/* Métricas */}
      <div className="metrics-row" style={{ gridTemplateColumns: `repeat(${metrics.length},1fr)` }}>
        {metrics.map((m) => (
          <div key={m.label} className="mc">
            <div className="mc-label">{m.label}</div>
            <div className="mc-val">{m.val}</div>
            <div className="mc-sub">{m.sub}</div>
          </div>
        ))}
      </div>

      {/* Tabs de hojas */}
      <div className="tabs-row" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={current === t.id}
            className={`tab-btn${current === t.id ? ' active' : ''}`}
            onClick={() => setActiveSheet(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="tab-content">
        {/* Hojas normales */}
        {otherSheets.map(([name, rows]) => current === name && (
          <div key={name}>
            <div className="sheet-heading">{displaySheetName(name)}</div>
            <SheetTable rows={rows} />
          </div>
        ))}

        {/* Hoja PERT */}
        {current === '__pert__' && pertEntry && (
          <TabPert rows={pertEntry[1]} />
        )}

        {/* Generación + Captura de valor */}
        {current === '__valor__' && (
          <div>
            {genEntry && (
              <>
                <div className="sheet-heading">{displaySheetName(genEntry[0])}</div>
                <SheetTable rows={genEntry[1]} />
              </>
            )}
            {capEntry && (
              <>
                <div className="sheet-heading" style={{ marginTop: '1.5rem' }}>{displaySheetName(capEntry[0])}</div>
                <SheetTable rows={capEntry[1]} />
              </>
            )}
          </div>
        )}
      </div>

      <div className="wiz-actions" style={{ borderTop: '1px solid var(--p100)', paddingTop: '1rem' }}>
        <Button variant="ghost" onClick={onBack}>← Volver</Button>
      </div>
    </>
  );
}
