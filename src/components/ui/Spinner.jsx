import React from 'react';
import './Spinner.css';

export default function Spinner({ size = 28 }) {
  return (
    <div
      className="spinner"
      style={{ width: size, height: size }}
      aria-label="Cargando"
    />
  );
}
