import React, { useState, useMemo } from 'react';
import './TabPert.css';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseHours(value) {
  if (value == null) return null;
  const text = String(value).trim().toLowerCase().replace(',', '.');
  const parts = text.split(/\s+/);
  const num = parseFloat(parts[0]);
  if (isNaN(num)) return null;
  if (text.includes('día') || text.includes('dia')) return num * 8;
  return num;
}

function fmtVal(v) {
  if (v == null || v === '') return <span style={{ color: '#ccc' }}>—</span>;
  return v;
}

// Columnas a mostrar (con alias flexibles)
const COL_ALIASES = {
  feature:         ['feature', 'modulo', 'módulo'],
  actividad:       ['actividad', 'tarea'],
  perfil:          ['perfil', 'rol'],
  fase:            ['fase'],
  optimista:       ['optimista', 'o'],
  pesimista:       ['pesimista', 'p'],
  tiempoProb:      ['tiempo_probable_sr', 'tiempo_probable (sin riesgo)', 'tiempo_probable'],
  tiempoActividad: ['tiempo_actividad', 'duracion', 'duración'],
  riesgo:          ['riesgo', 'nivel_riesgo'],
};

function pickCol(row, aliases) {
  if (!row) return undefined;
  const keys = Object.keys(row).map((k) => k.toLowerCase().trim());
  for (const alias of aliases) {
    const idx = keys.findIndex((k) => k === alias || k.startsWith(alias));
    if (idx !== -1) return Object.values(row)[idx];
  }
  return undefined;
}

function get(row, field) {
  return pickCol(row, COL_ALIASES[field] || [field]);
}

// ─── Vistas ───────────────────────────────────────────────────────────────────

function PertTimeline({ rows }) {
  const byFeature = useMemo(() => {
    const map = {};
    for (const row of rows) {
      const f = get(row, 'feature') || 'Sin feature';
      if (!map[f]) map[f] = [];
      map[f].push(row);
    }
    return map;
  }, [rows]);

  return (
    <div className="pert-timeline">
      {Object.entries(byFeature).map(([feat, items]) => (
        <div key={feat} className="pert-feature-group">
          <div className="pert-feat-header">{feat}</div>
          {items.map((r, i) => {
            const act = get(r, 'actividad') || '—';
            const isSubtask = String(act).toLowerCase().startsWith('tarea:');
            const tp = get(r, 'tiempoProb') || get(r, 'tiempoActividad') || '—';
            const perfil = get(r, 'perfil') || '—';
            return (
              <div key={i} className={`pert-row${isSubtask ? ' pert-subtask' : ''}`}>
                <div className="pert-dot-col">
                  <div className="pert-dot" />
                  {i < items.length - 1 && <div className="pert-line" />}
                </div>
                <div className="pert-row-body">
                  <div className="pert-act">{act}</div>
                  <div className="pert-row-meta">
                    <span className="pert-chip">{perfil}</span>
                    <span className="pert-chip pert-chip-tp">{tp}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function PertCards({ rows }) {
  return (
    <div className="pert-cards">
      {rows.map((r, i) => {
        const act = get(r, 'actividad') || '—';
        const isSubtask = String(act).toLowerCase().startsWith('tarea:');
        const tp   = get(r, 'tiempoProb') || '—';
        const ta   = get(r, 'tiempoActividad') || '—';
        const risk = get(r, 'riesgo');
        const riskLow = String(risk || '').toLowerCase();
        const riskCls = riskLow.includes('alto') ? 'risk-hi'
          : riskLow.includes('bajo') ? 'risk-lo' : 'risk-md';
        return (
          <div key={i} className={`pert-card${isSubtask ? ' pert-card-sub' : ''}`}>
            <div className="pert-card-act">{act}</div>
            <div className="pert-card-row">
              <span className="pert-card-lbl">Feature</span>
              <span>{get(r, 'feature') || '—'}</span>
            </div>
            <div className="pert-card-row">
              <span className="pert-card-lbl">Perfil</span>
              <span>{get(r, 'perfil') || '—'}</span>
            </div>
            <div className="pert-card-row">
              <span className="pert-card-lbl">Tiempo probable</span>
              <strong className="pert-tp">{tp}</strong>
            </div>
            <div className="pert-card-row">
              <span className="pert-card-lbl">Tiempo actividad</span>
              <span>{ta}</span>
            </div>
            {risk && (
              <div className={`pert-risk ${riskCls}`}>{risk}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function PertTable({ rows }) {
  if (!rows || rows.length === 0) return <div className="pert-empty">Sin datos PERT.</div>;
  const headers = Object.keys(rows[0]);
  return (
    <div className="pert-table-wrap">
      <table className="pert-table">
        <thead>
          <tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const act = get(row, 'actividad') || '';
            const isSubtask = String(act).toLowerCase().startsWith('tarea:');
            const tpKey = headers.find((h) => COL_ALIASES.tiempoProb.some((a) => h.toLowerCase().includes(a)));
            return (
              <tr key={i} className={isSubtask ? 'pert-tr-sub' : ''}>
                {headers.map((h) => (
                  <td
                    key={h}
                    className={tpKey === h ? 'pert-td-tp' : ''}
                  >
                    {fmtVal(row[h])}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── Métricas PERT ────────────────────────────────────────────────────────────

function PertMetrics({ rows }) {
  const metrics = useMemo(() => {
    const features = new Set();
    const perfiles = new Set();
    let totalHours = 0;
    let subtasks   = 0;
    for (const r of rows) {
      const f = get(r, 'feature'); if (f) features.add(f);
      const p = get(r, 'perfil');  if (p) perfiles.add(p);
      const h = parseHours(get(r, 'tiempoProb') || get(r, 'tiempoActividad'));
      if (h != null) totalHours += h;
      const act = String(get(r, 'actividad') || '').toLowerCase();
      if (act.startsWith('tarea:')) subtasks++;
    }
    return [
      { label: 'Actividades',  val: rows.length },
      { label: 'Features',     val: features.size },
      { label: 'Perfiles',     val: perfiles.size },
      { label: 'Tareas divid.',val: subtasks },
      { label: 'Total horas',  val: totalHours > 0 ? `${totalHours.toFixed(1)}h` : '—' },
    ];
  }, [rows]);

  return (
    <div className="pert-metrics">
      {metrics.map((m) => (
        <div key={m.label} className="pert-mc">
          <div className="pert-mc-val">{m.val}</div>
          <div className="pert-mc-lbl">{m.label}</div>
        </div>
      ))}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const VIEWS = ['timeline', 'cards', 'tabla'];

export default function TabPert({ rows = [] }) {
  const [view, setView]         = useState('tabla');
  const [filterFeature, setFilterFeature] = useState('');

  const features = useMemo(() => {
    const s = new Set(rows.map((r) => get(r, 'feature')).filter(Boolean));
    return ['', ...Array.from(s)];
  }, [rows]);

  const visible = useMemo(() => {
    if (!filterFeature) return rows;
    return rows.filter((r) => get(r, 'feature') === filterFeature);
  }, [rows, filterFeature]);

  if (!rows || rows.length === 0) {
    return <div className="pert-empty">No hay datos PERT disponibles.</div>;
  }

  return (
    <div className="pert-root">
      {/* Métricas */}
      <PertMetrics rows={rows} />

      {/* Controles */}
      <div className="pert-controls">
        <div className="pert-view-btns">
          {VIEWS.map((v) => (
            <button key={v} className={`pert-view-btn${view === v ? ' active' : ''}`} onClick={() => setView(v)}>
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
        <select
          className="fi"
          style={{ fontSize: 11, padding: '4px 8px', maxWidth: 220 }}
          value={filterFeature}
          onChange={(e) => setFilterFeature(e.target.value)}
        >
          {features.map((f) => (
            <option key={f} value={f}>{f || 'Todos los features'}</option>
          ))}
        </select>
      </div>

      {/* Vista seleccionada */}
      {view === 'timeline' && <PertTimeline rows={visible} />}
      {view === 'cards'    && <PertCards    rows={visible} />}
      {view === 'tabla'    && <PertTable    rows={visible} />}
    </div>
  );
}
