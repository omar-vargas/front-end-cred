import React, { useState } from 'react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { useEstimaciones } from '../../hooks/useEstimaciones';
import '../../styles/tables.css';
import './ListPage.css';

function prioVariant(p) {
  return p === 'Alta' ? 'hi' : p === 'Media' ? 'med' : 'lo';
}
function estadoVariant(e) {
  return e === 'Completado' ? 'done' : e === 'Detenido' ? 'stop' : 'info';
}

export default function ListPage({ onNewEstimacion }) {
  const { data } = useEstimaciones();
  const [preview, setPreview] = useState(null);

  return (
    <div id="s-list">
      <div className="page-header">
        <div>
          <div className="page-title">Estimaciones</div>
          <div className="page-sub">Historial de propuestas técnicas generadas por la plataforma</div>
        </div>
        <Button variant="primary" onClick={onNewEstimacion}>+ Nueva estimación</Button>
      </div>

      <div className="tbl-container">
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 115 }}>ID</th>
                <th style={{ width: 130 }}>Cliente</th>
                <th>Objetivo</th>
                <th style={{ width: 72 }}>Prioridad</th>
                <th style={{ width: 82 }}>Estado</th>
                <th style={{ width: 50 }}>Días</th>
                <th style={{ width: 92 }}>Fecha</th>
                <th style={{ width: 120 }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 700 }}>{r.id}</td>
                  <td>{r.cliente}</td>
                  <td style={{ color: 'var(--gris-500)', fontWeight: 300 }}>{r.objetivo}</td>
                  <td><Badge variant={prioVariant(r.prioridad)}>{r.prioridad}</Badge></td>
                  <td><Badge variant={estadoVariant(r.estado)}>{r.estado}</Badge></td>
                  <td>{r.dias}</td>
                  <td style={{ color: 'var(--gris-500)', fontWeight: 300 }}>{r.fecha}</td>
                  <td>
                    {r.estado === 'Completado' ? (
                      <button className="act-btn" onClick={() => setPreview(r)}>
                        Ver resultados
                      </button>
                    ) : (
                      <span style={{ color: 'var(--gris-300)', fontSize: 11 }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal preview */}
      <Modal
        open={!!preview}
        onClose={() => setPreview(null)}
        title={`Resultados — ${preview?.id}`}
        width="480px"
      >
        {preview && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
              {[
                { label: 'Días PERT',      val: preview.dias },
                { label: 'Servicios Azure', val: preview.svcs },
                { label: 'Nivel de riesgo', val: preview.riesgo },
              ].map((m) => (
                <div key={m.label} className="mc" style={{ padding: '12px 14px', border: '1.5px solid var(--gris-100)', borderRadius: 'var(--r-md)', boxShadow: 'var(--shadow-sm)' }}>
                  <div style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--azul-dark-100)', marginBottom: 4 }}>{m.label}</div>
                  <div style={{ fontSize: 24, fontWeight: 700 }}>{m.val}</div>
                </div>
              ))}
            </div>
            <div className="modal-summary">
              {[
                { k: 'Cliente',   v: preview.cliente },
                { k: 'Objetivo',  v: preview.objetivo },
                { k: 'Prioridad', v: preview.prioridad },
                { k: 'Fecha',     v: preview.fecha },
              ].map((row) => (
                <div key={row.k} className="modal-row">
                  <span className="modal-key">{row.k}</span>
                  <span className="modal-val" style={{ fontSize: row.k === 'Objetivo' ? 10 : undefined }}>{row.v}</span>
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <Button variant="ghost" onClick={() => setPreview(null)}>Cerrar</Button>
              <Button variant="primary" size="sm">↓ Exportar Excel</Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
