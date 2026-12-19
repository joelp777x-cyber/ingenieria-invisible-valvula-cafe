import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {DURACION_PASO, FPS, PASOS, TOTAL_SEG, TRANSICION, pasoEn} from './guion';
import {Armado} from './guion';
import {dibujo} from './modelo';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const lerpAngulo = (a: number, b: number, p: number) => {
  const d = (((b - a) % 360) + 540) % 360 - 180;
  return a + d * p;
};

const armar = (a: Armado, b: Armado, p: number): Armado => ({
  abre: lerp(a.abre, b.abre, p),
  infla: lerp(a.infla, b.infla, p),
  sale: lerp(a.sale, b.sale, p),
  bloqueo: lerp(a.bloqueo, b.bloqueo, p),
  tapaExtra: lerp(a.tapaExtra, b.tapaExtra, p),
});

const chipColor = (chip: string | null) =>
  chip && chip.startsWith('O₂') ? {bg: '#68aae2', fg: '#08131e'} : {bg: '#f0a83e', fg: '#1e1204'};

export const Valvula: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const i = pasoEn(t);
  const local = t - i * DURACION_PASO;
  const p = easeInOutCubic(clamp01(local / TRANSICION));
  const desde = i === 0 ? PASOS[0] : PASOS[i - 1];
  const hasta = PASOS[i];

  // La cámara nunca está quieta: deriva lenta a lo largo del video.
  const deriva = 0.06 * Math.sin((2 * Math.PI * t) / TOTAL_SEG);
  const cam = {
    az: ((lerpAngulo(desde.cam.az, hasta.cam.az, p) + deriva) * Math.PI) / 180,
    el: (lerp(desde.cam.el, hasta.cam.el, p) * Math.PI) / 180 + 0.02 * Math.sin((Math.PI * t) / (TOTAL_SEG / 2)),
    z: lerp(desde.cam.z, hasta.cam.z, p),
    c: [
      lerp(desde.cam.c[0], hasta.cam.c[0], p),
      lerp(desde.cam.c[1], hasta.cam.c[1], p),
      lerp(desde.cam.c[2], hasta.cam.c[2], p),
    ] as [number, number, number],
  };

  const cuerpo = dibujo(cam, armar(desde.ex, hasta.ex, p), hasta.hl, t);

  const aparece = clamp01(local / 0.45);
  const entra = easeOutCubic(clamp01(local / 0.6));
  const chip = chipColor(hasta.chip);
  const segundos = Math.floor(t);
  const mm = String(Math.floor(segundos / 60) % 100).padStart(2, '0');
  const ss = String(segundos % 60).padStart(2, '0');
  const progreso = ((t % TOTAL_SEG) / TOTAL_SEG) * 100;

  return (
    <AbsoluteFill style={{backgroundColor: '#120e0c', fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'}}>
      <AbsoluteFill style={{background: 'radial-gradient(120% 80% at 50% 38%, #2a201a 0%, #140f0c 70%)'}} />

      {/* voz en español + ambiente + golpe en cada paso */}
      <Audio src={staticFile('audio/voz.mp3')} />
      <Audio src={staticFile('audio/ambiente.mp3')} volume={0.16} />
      {PASOS.map((_, k) => (
        <Sequence key={k} from={Math.round(k * DURACION_PASO * FPS)} durationInFrames={24} layout="none">
          <Audio src={staticFile('audio/sfx/golpe.mp3')} volume={0.4} />
        </Sequence>
      ))}

      {/* cabecera */}
      <div style={{position: 'absolute', top: 76, left: 64, right: 64, display: 'flex', alignItems: 'center', gap: 18}}>
        <div style={{fontSize: 26, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', color: '#140f0c', background: '#f0a83e', borderRadius: 6, padding: '8px 12px'}}>
          Fig. 1
        </div>
        <div style={{fontSize: 30, color: '#b9a594', letterSpacing: 0.5}}>
          Válvula de bolsa de café · unidireccional
        </div>
      </div>

      {/* contador de gas */}
      <div style={{position: 'absolute', top: 140, left: 64, right: 64, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between'}}>
        <div>
          <div style={{fontSize: 22, letterSpacing: 4, textTransform: 'uppercase', color: '#8d7a6a'}}>
            {hasta.hl === 'oxigeno' ? 'Oxígeno bloqueado' : hasta.hl === 'gas' ? 'CO₂ saliendo' : 'Paso'}
          </div>
          <div style={{fontSize: 92, fontWeight: 800, lineHeight: 1, color: '#f6ede1', fontVariantNumeric: 'tabular-nums'}}>
            {`0${i + 1}/0${PASOS.length}`}
          </div>
        </div>
        <div style={{fontSize: 28, color: '#b9a594', textAlign: 'right', fontVariantNumeric: 'tabular-nums'}}>
          {`${mm}:${ss}`}
        </div>
      </div>

      {/* barra de progreso con marcas por paso */}
      <div style={{position: 'absolute', top: 268, left: 64, right: 64, height: 8, background: '#33261e', borderRadius: 4, overflow: 'hidden'}}>
        <div style={{height: '100%', width: `${progreso}%`, background: 'linear-gradient(90deg, #c8742c, #f0c26a)'}} />
      </div>

      {/* la bolsa y la válvula */}
      <div style={{position: 'absolute', top: 300, left: 0, width: 1080, height: 810, background: 'radial-gradient(46% 40% at 50% 54%, rgba(240,168,62,0.13) 0%, rgba(240,168,62,0) 70%)'}} />
      <svg viewBox="0 0 640 480" style={{position: 'absolute', top: 300, left: 0, width: 1080, height: 810}}>
        <g
          stroke="#0c0705"
          strokeOpacity={0.5}
          strokeWidth={0.6}
          strokeLinejoin="round"
          dangerouslySetInnerHTML={{__html: cuerpo}}
        />
      </svg>

      {/* etiqueta del gas */}
      {hasta.chip ? (
        <div
          style={{
            position: 'absolute',
            top: 336,
            right: 56,
            opacity: clamp01(local / 0.35),
            transform: `translateY(${(1 - entra) * -18}px)`,
            fontSize: 44,
            fontWeight: 800,
            letterSpacing: 1,
            color: chip.fg,
            background: chip.bg,
            borderRadius: 14,
            padding: '10px 20px',
          }}
        >
          {hasta.chip}
        </div>
      ) : null}

      {/* tarjeta de la explicación */}
      <div
        style={{
          position: 'absolute',
          top: 1150,
          left: 64,
          right: 64,
          padding: '30px 34px 34px 44px',
          borderRadius: 24,
          background: 'linear-gradient(180deg, rgba(42,32,26,0.92) 0%, rgba(20,15,12,0.94) 100%)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
          opacity: aparece,
          transform: `translateY(${(1 - aparece) * 24}px)`,
        }}
      >
        <div style={{position: 'absolute', left: 0, top: 30, bottom: 34, width: 6, borderRadius: 3, background: '#f0a83e'}} />
        <div style={{fontSize: 54, fontWeight: 800, color: '#f0c26a', marginBottom: 18, letterSpacing: -0.5}}>
          {hasta.titulo}
        </div>
        <div style={{fontSize: 38, lineHeight: 1.42, color: '#f2ece3'}}>{hasta.texto}</div>
      </div>

      {/* leyenda */}
      <div style={{position: 'absolute', bottom: 64, left: 64, right: 64, display: 'flex', justifyContent: 'space-between', fontSize: 26, color: '#8d7a6a'}}>
        <span>Ingeniería Invisible</span>
        <span>Modelo simplificado para entender el mecanismo</span>
      </div>
    </AbsoluteFill>
  );
};
