import { apiFetch } from './client';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

// ─── Catálogos (mismo que backend) ───────────────────────────────────────────
export const PRIORITIES     = ['ALTA', 'MEDIA', 'BAJA'];
export const NEED_TYPES     = ['EFICIENCIA', 'CRECIMIENTO', 'INNOVACIÓN', 'CUMPLIMIENTO'];
export const INITIATIVE_TYPES = [
  'TRANSFORMACIÓN DIGITAL', 'AUTOMATIZACIÓN', 'ANALÍTICA', 'INTEGRACIÓN IA',
  'DESARROLLO WEB', 'DESARROLLO TRANSACCIONAL', 'DESARROLLO MÓVIL', 'PRODUCTO', 'OTRO',
];
export const IMPACTED_AREAS = [
  'OPERACIONES', 'FINANCIERO', 'COMERCIAL', 'TALENTO HUMANO', 'LEGAL',
  'GENERACIÓN DE ENERGÍA', 'TRANSPORTE DE ENERGÍA', 'COMERCIALIZACIÓN DE ENERGÍA',
  'DISTRIBUCIÓN DE ENERGÍA', 'FACTURACIÓN', 'UTILITIES',
];
export const HORIZONS = [
  'DEFENDER EL NEGOCIO', 'RENTABILIZAR EL NEGOCIO', 'REINVENTAR EL NEGOCIO',
];

// Mapeo UI → backend canónico
const PRIORITY_CANONICAL = { ALTA: 'Alta', MEDIA: 'Media', BAJA: 'Baja' };
const HORIZON_CANONICAL  = {
  'DEFENDER EL NEGOCIO':    'Defender El negocio',
  'RENTABILIZAR EL NEGOCIO': 'Rentabilizar el negocio',
  'REINVENTAR EL NEGOCIO':  'Reinventar el negocio',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Construye el objeto general_info con valores canónicos */
export function buildGeneralInfo(form) {
  return {
    client_name:      form.clientName   || '',
    business_area:    form.businessArea || '',
    strategic_manager: form.strategicManager || '',
    impacted_area:    form.impactedArea || '',
    project_objective: form.projectObjective || '',
    initiative_type:  form.initiativeType || '',
    need_type:        form.needType || '',
    priority:         PRIORITY_CANONICAL[form.priority] || form.priority || '',
    horizon:          HORIZON_CANONICAL[form.horizon]   || form.horizon  || '',
  };
}

/** Body para modo texto plano (Fase 0) — sin archivos */
export function buildRawTextBody(form) {
  return {
    estimation_id:    form.estimationId || 'EST-2026',
    raw_text:         form.rawText || '',
    client_name:      buildGeneralInfo(form).client_name,
    general_info:     buildGeneralInfo(form),
    fast_mode:        form.fastMode !== false,
    llm_model_profile: form.llmModel || 'gpt-5.2-chat',
  };
}

// ─── Extracción de hojas ──────────────────────────────────────────────────────

const STRATEGY_ALIASES = [
  '5. estrategia de implementacion',
  '5. estrategia de implementación',
  '5. estrategía de implementación',
  'estrategia de implementacion',
  'estrategia de implementación',
];

function normalizeSheetName(name) {
  return (name || '').trim().toLowerCase()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function canonicalSheetName(name) {
  const norm = normalizeSheetName(name);
  if (STRATEGY_ALIASES.some((a) => normalizeSheetName(a) === norm)) {
    return 'ESTRATEGIA DE IMPLEMENTACION';
  }
  return (name || '').trim();
}

function stripEnumeration(name) {
  return (name || '').trim().replace(/^\s*\d+\s*[.\-:]\s*/, '') || name;
}

/**
 * Extrae el diccionario de hojas desde la respuesta del backend.
 * Acepta workbook_json.sheets[], workbook_json.estimacion_pert, excel.sheets, sheets.
 */
export function extractSheets(responseData) {
  if (!responseData) return null;

  if (responseData.workbook_json && typeof responseData.workbook_json === 'object') {
    const wb = responseData.workbook_json;
    const sheetsList = wb.sheets;
    if (Array.isArray(sheetsList) && sheetsList.length > 0) {
      const dict = {};
      for (const sheet of sheetsList) {
        if (sheet && sheet.name != null && sheet.rows != null) {
          const canonical = canonicalSheetName(String(sheet.name));
          if (!dict[canonical]) dict[canonical] = sheet.rows;
        }
      }
      // PERT directo si no vino en sheets[]
      if (Array.isArray(wb.estimacion_pert) && !dict['ESTIMACION PERT']) {
        dict['ESTIMACION PERT'] = wb.estimacion_pert;
      }
      if (Object.keys(dict).length > 0) return dict;
    }
  }

  if (responseData.excel && typeof responseData.excel.sheets === 'object') {
    return responseData.excel.sheets;
  }
  if (responseData.sheets && typeof responseData.sheets === 'object') {
    return responseData.sheets;
  }
  return null;
}

/** Nombre limpio para mostrar en tabs (sin numeración) */
export function displaySheetName(name) {
  return stripEnumeration(name).toUpperCase();
}

// ─── API calls ────────────────────────────────────────────────────────────────

/** POST /poc/estimate (síncrono, JSON) */
export async function runEstimation(body) {
  return apiFetch('/poc/estimate', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST /poc/estimate (síncrono, multipart con archivos) */
export async function runEstimationWithFiles(body, files) {
  const token = localStorage.getItem('token');
  const formData = new FormData();
  formData.append('payload', JSON.stringify(body));
  for (const file of files) {
    formData.append('files', file, file.name);
  }
  const res = await fetch(`${BASE}/poc/estimate`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

/** POST /poc/estimate/async → { job_id, status_url } */
export async function startAsyncEstimation(body, files) {
  if (files && files.length > 0) {
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('payload', JSON.stringify(body));
    for (const file of files) {
      formData.append('files', file, file.name);
    }
    const res = await fetch(`${BASE}/poc/estimate/async`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  return apiFetch('/poc/estimate/async', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** Polling del estado del job */
export async function pollJob(statusUrl, { onProgress, signal } = {}) {
  const normalizedUrl = statusUrl.startsWith('http')
    ? statusUrl
    : `${BASE}${statusUrl.startsWith('/api') ? statusUrl.slice(4) : statusUrl}`;

  const token = localStorage.getItem('token');
  const INTERVAL = 5000;

  return new Promise((resolve, reject) => {
    async function tick() {
      if (signal?.aborted) return reject(new Error('Cancelado'));
      try {
        const res = await fetch(normalizedUrl, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) return reject(new Error(`HTTP ${res.status} consultando job`));
        const job = await res.json();
        const status = job.status || 'unknown';
        onProgress?.(status, job);
        if (status === 'succeeded') return resolve(job.result);
        if (status === 'failed') {
          const msg = job.error?.message || JSON.stringify(job.error) || 'Job fallido';
          return reject(new Error(msg));
        }
        setTimeout(tick, INTERVAL);
      } catch (e) {
        reject(e);
      }
    }
    tick();
  });
}

/** GET /poc/health */
export async function checkHealth() {
  return apiFetch('/poc/health');
}

// ─── Mock CRUD (lista local) ──────────────────────────────────────────────────
export const MOCK_CRUD = [
  { id: 'EST-ML-2026', cliente: 'Cliente Ejemplo', objetivo: 'Despliegue productivo de modelo ML para predicción de fallas', prioridad: 'Alta', estado: 'Completado', dias: 36, svcs: 7, riesgo: 'Medio', fecha: '2026-04-20' },
  { id: 'EST-2025-047', cliente: 'Globex S.A.', objetivo: 'Automatización de pipeline de datos financieros', prioridad: 'Media', estado: 'Completado', dias: 28, svcs: 4, riesgo: 'Bajo', fecha: '2025-12-03' },
  { id: 'EST-2025-031', cliente: 'Initech Ltda.', objetivo: 'Plataforma de analítica en tiempo real', prioridad: 'Baja', estado: 'Detenido', dias: '—', svcs: '—', riesgo: '—', fecha: '2025-09-18' },
];

export async function getEstimaciones() {
  return apiFetch('/estimaciones');
}
