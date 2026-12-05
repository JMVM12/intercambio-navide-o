import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import type { Exchange } from '../lib/types';
import { ExchangeForm } from '../components/ExchangeForm';
import { BackLink } from '../components/ui';

export function CreateExchange() {
  const navigate = useNavigate();
  return (
    <div>
      <BackLink to="/">Mis intercambios</BackLink>
      <h1 className="mb-2 text-4xl font-extrabold">Nuevo intercambio</h1>
      <p className="mb-8 text-ink-soft">Tú lo organizas y también participas. Después te damos un código para invitar.</p>
      <ExchangeForm
        submitLabel="Crear intercambio"
        onSubmit={async (v) => {
          const ex = await api<Exchange>('/exchanges', { method: 'POST', body: JSON.stringify(v) });
          navigate(`/i/${ex.id}/gustos?nuevo=1`);
        }}
      />
    </div>
  );
}
