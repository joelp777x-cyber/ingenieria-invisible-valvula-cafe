// Guion del short: seis pasos, cinco segundos cada uno.
// Hecho real: la válvula de las bolsas de café es un dispositivo unidireccional.
// Los granos recién tostados liberan CO2; la válvula deja salir el gas y
// bloquea la entrada de oxígeno, que oxidaría los aceites y aromas del café.

export type Camara = {az: number; el: number; z: number; c: [number, number, number]};
export type Armado = {
  abre: number; // 1 = piezas de la válvula separadas
  infla: number; // 1 = bolsa hinchada por el CO2
  sale: number; // 1 = diafragma levantado, sale gas
  bloqueo: number; // 1 = el oxígeno entra y rebota
  tapaExtra: number; // 1 = la tapa se aparta más para ver el diafragma
};

export type Paso = {
  titulo: string;
  texto: string;
  cam: Camara;
  ex: Armado;
  hl: 'valvula' | 'diafragma' | 'gas' | 'oxigeno' | null;
  chip: string | null;
};

export const FPS = 30;
export const DURACION_PASO = 5;
export const TRANSICION = 1.4;

export const PASOS: Paso[] = [
  {
    titulo: 'Esa válvula no es para oler',
    texto: 'Es una trampa de una sola dirección: deja salir gas y no deja entrar oxígeno.',
    cam: {az: -22, el: 18, z: 2.9, c: [0, 54, 10]},
    ex: {abre: 0, infla: 0, sale: 0, bloqueo: 0, tapaExtra: 0},
    hl: 'valvula',
    chip: null,
  },
  {
    titulo: 'El café recién tostado suelta CO₂',
    texto: 'Durante días los granos liberan gas. Sin salida, la bolsa se hincha hasta reventar.',
    cam: {az: -28, el: 20, z: 1.95, c: [0, 46, 4]},
    ex: {abre: 0, infla: 1, sale: 0, bloqueo: 0, tapaExtra: 0},
    hl: null,
    chip: 'CO₂ +',
  },
  {
    titulo: 'Abrimos la válvula',
    texto: 'Tres piezas: base soldada a la bolsa, diafragma de silicona y tapa con rejilla.',
    cam: {az: 66, el: 15, z: 2.5, c: [8, 52, 42]},
    ex: {abre: 1, infla: 0, sale: 0, bloqueo: 0, tapaExtra: 0},
    hl: 'diafragma',
    chip: null,
  },
  {
    titulo: 'El gas empuja y escapa',
    texto: 'El CO₂ acumulado levanta el diafragma y sale por la rejilla. La bolsa no se infla.',
    cam: {az: 60, el: 20, z: 2.45, c: [8, 52, 42]},
    ex: {abre: 1, infla: 0.35, sale: 1, bloqueo: 0, tapaExtra: 0},
    hl: 'gas',
    chip: 'CO₂ ↑',
  },
  {
    titulo: 'El oxígeno no puede entrar',
    texto: 'Cuando la presión se iguala, el diafragma vuelve a cerrar y el oxígeno rebota afuera.',
    cam: {az: 66, el: 18, z: 2.55, c: [8, 52, 42]},
    ex: {abre: 1, infla: 0.2, sale: 0, bloqueo: 1, tapaExtra: 1},
    hl: 'oxigeno',
    chip: 'O₂ ⛔',
  },
  {
    titulo: 'Por eso sigue fresco',
    texto: 'Una pieza de plástico que cuesta céntimos protege el café durante semanas.',
    cam: {az: -22, el: 18, z: 2.9, c: [0, 54, 10]},
    ex: {abre: 0, infla: 0, sale: 0, bloqueo: 0, tapaExtra: 0},
    hl: null,
    chip: null,
  },
];

export const TOTAL_SEG = PASOS.length * DURACION_PASO;

export const pasoEn = (t: number) =>
  Math.max(0, Math.min(PASOS.length - 1, Math.floor(t / DURACION_PASO)));
