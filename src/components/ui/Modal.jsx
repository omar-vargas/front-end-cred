import React, { useEffect } from 'react';
import './Modal.css';

export default function Modal({ open, onClose, title, children, width }) {
  /* Cerrar con Escape */
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop on"
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div className="modal" style={width ? { width } : {}}>
        {title && <div className="modal-title">{title}</div>}
        {children}
      </div>
    </div>
  );
}
