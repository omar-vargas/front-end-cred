import { useState, useEffect } from 'react';
import { getEstimaciones, MOCK_CRUD } from '../api/estimaciones';

export function useEstimaciones() {
  const [data, setData]     = useState(MOCK_CRUD);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState(null); // eslint-disable-line no-unused-vars

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getEstimaciones()
      .then((res) => { if (!cancelled) setData(res); })
      .catch(() => { /* backend no disponible — usar mock silenciosamente */ })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return { data, loading, error, setData };
}
