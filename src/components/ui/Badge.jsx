import React from 'react';
import '../../styles/badges.css';

const VARIANT_MAP = {
  done: 'b-done',
  info: 'b-info',
  stop: 'b-stop',
  hi:   'b-hi',
  med:  'b-med',
  lo:   'b-lo',
  run:  'b-run',
};

export default function Badge({ variant = 'info', children }) {
  const cls = VARIANT_MAP[variant] || 'b-info';
  return <span className={`badge ${cls}`}>{children}</span>;
}
