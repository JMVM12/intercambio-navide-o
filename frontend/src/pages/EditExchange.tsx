import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useExchange } from '../lib/useExchange';
import { ExchangeForm } from '../components/ExchangeForm';
import { BackLink, ErrorNote, Loading } from '../components/ui';

export function EditExchange() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data, error } = useExchange(id);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;

  return (
    <div>
      <BackLink to={`/i/${id}`}>Volver al intercambio</BackLink>
      <h1 className="mb-8 text-4xl font-extrabold">Editar intercambio</h1>
      <ExchangeForm
        initial={data.exchange}
        submitLabel="Guardar cambios"
        onSubmit={async (v) => {
          await api(`/exchanges/${id}`, { method: 'PATCH', body: JSON.stringify(v) });
          navigate(`/i/${id}`);
        }}
      />
    </div>
  );
}
