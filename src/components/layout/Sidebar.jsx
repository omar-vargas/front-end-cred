import React from 'react';
import { useWizard } from '../../hooks/useWizard';
import './Sidebar.css';

const STEPS = [
  { label: 'Contexto y requerimiento', hint: 'Datos del proyecto' },
  { label: 'Ejecución',                hint: '6 agentes · 2–4 min' },
  { label: 'Resultados',               hint: 'Workbook completo' },
];

export default function Sidebar() {
  const { step, maxVisited, goStep } = useWizard();

  return (
    <aside className="sidebar">
      <div className="s-logo">
        Nueva estimación
        <span>Global MVM · v2</span>
      </div>
      <ul className="s-list">
        {STEPS.map((s, i) => {
          const state = i < step ? 'done' : i === step ? 'active' : 'pending';
          const canClick = i <= maxVisited;
          return (
            <li
              key={i}
              className={`si ${state}`}
              onClick={() => canClick && goStep(i)}
              style={{ cursor: canClick ? 'pointer' : 'not-allowed' }}
              aria-current={i === step ? 'step' : undefined}
            >
              <div className="sdot">{i < step ? '✓' : i + 1}</div>
              <div>
                <div className="s-label">{s.label}</div>
                <div className="s-hint">{s.hint}</div>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
