import { Link } from 'react-router-dom';
import { RevealExperience } from './RevealExperience';

/** Demo pública (sin cuenta) para que cualquiera vea cómo se revela. */
export function DemoPage() {
  return (
    <div>
      <p className="mb-6 rounded-xl bg-pine-soft px-4 py-3 text-[15px] text-pine">
        Esto es una demostración con datos de ejemplo. <Link to="/entrar" className="font-semibold underline">Crea tu intercambio</Link>
      </p>
      <RevealExperience
        receiverName="Mariana López"
        priceLabel="Entre $450 y $500"
        wishlist={{
          likes: 'Café de especialidad, plantas, libros de misterio y todo lo de Studio Ghibli.',
          dislikes: 'Perfumes y tazas (ya tengo muchas)',
          size_shirt: 'CH',
          size_pants: '28',
          size_shoes_socks: '24 MX',
          size_other: '',
          notes: 'Me encanta el color verde.',
        }}
      />
    </div>
  );
}
