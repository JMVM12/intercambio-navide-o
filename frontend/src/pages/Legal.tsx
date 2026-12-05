import type { ReactNode } from 'react';
import { BackLink } from '../components/ui';

const UPDATED = '5 de diciembre de 2026';
const CONTACT = 'https://github.com/JMVM12/intercambio-navide-o/issues';

function Doc({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="pt-4">
      <BackLink to="/">Inicio</BackLink>
      <h1 className="text-4xl font-extrabold">{title}</h1>
      <p className="mt-2 text-sm text-ink-soft">Última actualización: {UPDATED}</p>
      <div className="mt-8 space-y-6 text-[17px] leading-relaxed [&_h2]:mb-2 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-pine [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
        {children}
      </div>
    </article>
  );
}

const Contact = () => (
  <a className="btn-link" href={CONTACT} target="_blank" rel="noreferrer">la página del proyecto en GitHub</a>
);

export function Privacy() {
  return (
    <Doc title="Aviso de privacidad">
      <p>
        Intercambio es una app personal y sin fines de lucro para organizar intercambios de regalos entre amigos.
        Aquí explicamos qué datos guarda y para qué.
      </p>
      <section>
        <h2>Qué datos guardamos</h2>
        <ul>
          <li>Tu nombre, correo y foto de perfil (si entras con Google, los da Google).</li>
          <li>Los intercambios que creas o a los que te unes: nombre, fecha, lugar y rango de precio.</li>
          <li>Los gustos y tallas que tú escribes.</li>
          <li>El resultado del sorteo: a quién le regalas tú.</li>
        </ul>
      </section>
      <section>
        <h2>Para qué los usamos</h2>
        <p>
          Solo para que la app funcione: mostrarte tus intercambios, hacer el sorteo y enseñarte los gustos de
          la persona que te tocó. No vendemos ni compartimos tus datos, no mostramos anuncios y no usamos
          herramientas de rastreo.
        </p>
      </section>
      <section>
        <h2>Quién puede ver qué</h2>
        <ul>
          <li>Las personas de tu intercambio ven tu nombre y tu foto.</li>
          <li>Tus gustos y tallas solo los ves tú y la persona a quien le toca regalarte.</li>
          <li>Nadie, ni quien organiza el intercambio, puede ver quién le tocó a quién.</li>
        </ul>
      </section>
      <section>
        <h2>Dónde se guardan</h2>
        <p>
          En Supabase (base de datos e inicio de sesión) y Render (servidor de la app), servicios que almacenan
          la información en servidores de Estados Unidos.
        </p>
      </section>
      <section>
        <h2>Borrar tus datos</h2>
        <p>
          Puedes salirte de un intercambio antes del sorteo. Si quieres que borremos tu cuenta y todos tus
          datos, pídelo en <Contact />.
        </p>
      </section>
    </Doc>
  );
}

export function Terms() {
  return (
    <Doc title="Condiciones de uso">
      <p>Al usar Intercambio aceptas lo siguiente:</p>
      <ul>
        <li>La app es gratuita, se ofrece tal como está y puede cambiar o dejar de estar disponible.</li>
        <li>Quien organiza un intercambio es responsable de invitar a las personas y de cumplir la fecha y el rango de precio.</li>
        <li>No uses la app para publicar contenido ofensivo ni datos de otras personas sin su permiso.</li>
        <li>La app no compra ni entrega regalos; solo ayuda a organizar el intercambio.</li>
      </ul>
      <p>Dudas o problemas: <Contact />.</p>
    </Doc>
  );
}
