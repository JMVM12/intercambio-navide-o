import { devMode, type DevMode } from './devData';

const OPTIONS: [DevMode, string][] = [['reales', 'Reales'], ['peor', 'Peor caso'], ['vacio', 'Vacío'], ['uno', 'Uno'], ['muchos', '200']];

/** Solo en desarrollo: cambia los datos de prueba. Recarga para que todo lea los nuevos datos. */
export function DevDataToggle() {
  const current = devMode();
  function pick(m: DevMode) {
    const url = new URL(window.location.href);
    url.searchParams.set('datos', m);
    window.location.href = url.toString();
  }
  return (
    <div style={{ position: 'fixed', bottom: 8, left: '50%', transform: 'translateX(-50%)', zIndex: 50, display: 'flex', gap: 2, padding: 3, borderRadius: 999, background: '#e5e5e5', font: '12px system-ui', boxShadow: '0 1px 3px rgba(0,0,0,.2)' }}>
      {OPTIONS.map(([m, label]) => (
        <button key={m} onClick={() => pick(m)} style={{ padding: '4px 10px', whiteSpace: 'nowrap', borderRadius: 999, border: 0, background: m === current ? '#fff' : 'transparent', fontWeight: m === current ? 600 : 400, cursor: 'pointer' }}>
          {label}
        </button>
      ))}
    </div>
  );
}
