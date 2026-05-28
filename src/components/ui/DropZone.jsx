import React, { useState, useRef } from 'react';
import '../../styles/forms.css';

export default function DropZone({ onFiles }) {
  const [active, setActive] = useState(false);
  const [files, setFiles] = useState([]);
  const inputRef = useRef();

  function handleDrop(e) {
    e.preventDefault();
    setActive(false);
    const dropped = Array.from(e.dataTransfer.files);
    setFiles(dropped);
    onFiles?.(dropped);
  }

  function handleChange(e) {
    const selected = Array.from(e.target.files);
    setFiles(selected);
    onFiles?.(selected);
  }

  return (
    <div
      className={`drop-zone${active ? ' active' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setActive(true); }}
      onDragLeave={() => setActive(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="M10 3v10M7 6l3-3 3 3M3 15h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {files.length > 0 ? (
        <span style={{ fontWeight: 600 }}>{files.length} archivo{files.length > 1 ? 's' : ''} seleccionado{files.length > 1 ? 's' : ''}</span>
      ) : (
        <>
          <span style={{ fontWeight: 600 }}>Arrastra archivos aquí</span>
          <span style={{ fontSize: 9, color: 'var(--gris-500)' }}>PDF, DOCX, TXT, XLSX · máx 200 MB</span>
        </>
      )}
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.docx,.txt,.xlsx"
        style={{ display: 'none' }}
        onChange={handleChange}
      />
    </div>
  );
}
