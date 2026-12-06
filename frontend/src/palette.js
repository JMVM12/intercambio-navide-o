// Única fuente de los colores: la usan Tailwind (tailwind.config.js) y la esfera 3D (SnowGlobe.tsx).
export const palette = {
  frost: '#F3F6F2', // fondo
  snow: '#FFFFFF', // superficies
  cranberry: { DEFAULT: '#9E1B32', dark: '#7C1427', soft: '#F6E3E6' }, // una acción principal por pantalla
  pine: { DEFAULT: '#16432F', dark: '#0F3122', soft: '#DDE9E1' }, // estructura, foco
  foil: { DEFAULT: '#B8892B', dark: '#8A6516', soft: '#FBF4E4' }, // solo momentos tuyos
  ink: { DEFAULT: '#1C2420', soft: '#55605A' },
  line: '#D5DDD6', // divisores decorativos
  edge: '#86918A', // bordes de campos: 3.3:1 sobre blanco
};
