import React from 'react';
import '../../styles/buttons.css';

/**
 * variant: 'primary' | 'ghost' | 'danger'
 * size: 'normal' | 'sm'
 */
export default function Button({ variant = 'primary', size = 'normal', onClick, disabled, children, type = 'button', style }) {
  const classes = [
    `btn-${variant}`,
    size === 'sm' ? 'btn-sm' : '',
  ].filter(Boolean).join(' ');

  return (
    <button className={classes} onClick={onClick} disabled={disabled} type={type} style={style}>
      {children}
    </button>
  );
}
