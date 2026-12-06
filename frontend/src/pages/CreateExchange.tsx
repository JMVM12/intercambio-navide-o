import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import type { Exchange } from '../lib/types';
import { ExchangeForm } from '../components/ExchangeForm';
import { BackLink } from '../components/ui';

export function CreateExchange() {
  const navigate = useNavigate();
  const created = useRef('');
  return (
    <div>
      <BackLink to="/">Mis intercambios</BackLink>
      <h1 className="text-4xl">Nuevo intercambio</h1>
      <ExchangeForm
        submitLabel="Crear intercambio"
        doneTitle="¡Intercambio creado!"
        onSubmit={async (v) => {
          created.current = (await api<Exchange>('/exchanges', { method: 'POST', body: JSON.stringify(v) })).id;
        }}
        onDone={() => navigate(`/i/${created.current}/gustos?nuevo=1`)}
      />
    </div>
  );
}
