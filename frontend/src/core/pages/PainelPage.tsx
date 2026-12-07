// MODO PAINEL (/painel): tela cheia para exibir em TV. Mostra, um de cada vez e girando sozinho,
// o dashboard de cada módulo. Teclado: setas trocam de slide, espaço pausa (veja o código do onKey).
// Dá para mudar o tempo de cada slide pela URL, ex.:  /painel?tempo=45  (segundos; padrão 30).
//
import { ComponentType, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { refreshSession } from '@/core/api/auth';
import KitsDashboard from '@/modules/kit-monitoramento/pages/DashboardPage';
import GremioDashboard from '@/modules/gremio-estudantil/pages/DashboardPage';
import PreEnemDashboard from '@/modules/pre-enem/pages/DashboardPage';
import LabRedacaoDashboard from '@/modules/laboratorio-redacao/pages/DashboardPage';
import UpesDashboard from '@/modules/upes/pages/DashboardPage';
import CaceDashboard from '@/modules/cace/pages/DashboardPage';
import UabDashboard from '@/modules/uab-suprimento/pages/DashboardPage';
import CalendarioPreEnemDashboard from '@/modules/calendario-pre-enem/pages/DashboardPage';
import UpesMapaSlide from '@/modules/upes/components/MapaSlide';

// Cada slide é o próprio Dashboard do módulo: o painel nunca fica defasado em relação às telas normais.
// Sem rolagem: dashboards mais altos que a tela são reduzidos (zoom automático) até caberem, sem passar de um mínimo legível. `fill` = o slide ocupa a tela toda, sem zoom (mapa).
// LISTA DE SLIDES, na ordem de exibição. Para incluir/remover/reordenar um módulo no painel, mexa aqui.
const SLIDES: { id: string; label: string; Component: ComponentType; fill?: boolean }[] = [
  { id: 'kits', label: 'Monitoramento de Kits', Component: KitsDashboard },
  { id: 'gremio', label: 'Grêmio Estudantil', Component: GremioDashboard },
  { id: 'pre-enem', label: 'Pré-Enem', Component: PreEnemDashboard },
  { id: 'lab-redacao', label: 'Laboratório de Redação', Component: LabRedacaoDashboard },
  { id: 'upes', label: 'UPES', Component: UpesDashboard },
  { id: 'cace', label: 'CACE — Conselhos Escolares', Component: CaceDashboard },
  { id: 'uab-suprimento', label: 'Suprimento de Fundos UAB', Component: UabDashboard },
  { id: 'calendario-pre-enem', label: 'Calendário Pré-Enem', Component: CalendarioPreEnemDashboard },
  { id: 'upes-mapa', label: 'UPES — Mapa dos Polos', Component: UpesMapaSlide, fill: true },
];

// Intervalo de atualização da barra de progresso (milissegundos).
const TICK_MS = 250;
const ZOOM_MINIMO = 0.75; // abaixo disso o texto fica ilegível na TV: o que passar da tela fica de fora (sem rolagem)
const REFRESH_SESSION_MS = 20 * 60 * 1000; // o token dura 2h: renova enquanto o painel estiver aberto

export default function PainelPage() {
  const [params] = useSearchParams();
  // Quanto tempo cada slide fica na tela (parâmetro ?tempo= da URL, mínimo 5 s).
  const durationMs = Math.max(5, Number(params.get('tempo')) || 30) * 1000;

  // index = slide atual | elapsed = tempo já passado | paused = pausado | zoom = ampliação | now = hora do relógio
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [zoom, setZoom] = useState(1.25);
  const [now, setNow] = useState(new Date());
  // zoom que faz o slide caber na tela; vale só para o slide e o zoom em que foi calculado (ao trocar, recomeça)
  const [fit, setFit] = useState({ key: '', z: 1 });
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Vai para o slide seguinte (+1) ou anterior (-1), voltando ao início ao chegar no fim.
  const go = useCallback((delta: number) => {
    setIndex((i) => (i + delta + SLIDES.length) % SLIDES.length);
    setElapsed(0);
  }, []);

  // Avanço automático dos slides
  // Quando o tempo do slide acaba, passa para o próximo.
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
      if (paused) return;
      setElapsed((e) => e + TICK_MS);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [paused]);

  // Atalhos de teclado.
  useEffect(() => {
    if (elapsed >= durationMs) go(1);
  }, [elapsed, durationMs, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === ' ') { e.preventDefault(); setPaused((p) => !p); }
      else if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)));
      else if (e.key === '-') setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)));
      else if (e.key.toLowerCase() === 'f') {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  // Ajuste automático: se o dashboard fica mais alto que a tela, reduz o zoom até caber (nunca rola).
  // O ResizeObserver refaz a conta quando os dados terminam de carregar.
  const slideKey = `${index}:${zoom}`;
  useEffect(() => {
    const view = viewportRef.current;
    const content = contentRef.current;
    if (!view || !content || SLIDES[index].fill) return;
    const ajustar = () => {
      const altura = content.getBoundingClientRect().height;
      const livre = view.clientHeight;
      setFit((f) => {
        const atual = f.key === slideKey ? f.z : zoom;
        if (altura <= livre + 1) return f.key === slideKey ? f : { key: slideKey, z: atual };
        const z = Math.max(ZOOM_MINIMO, +(atual * (livre / altura) * 0.985).toFixed(3));
        return Math.abs(z - atual) < 0.005 ? f : { key: slideKey, z };
      });
    };
    ajustar();
    const ro = new ResizeObserver(ajustar);
    ro.observe(content);
    return () => ro.disconnect();
  }, [index, zoom, slideKey]);

  // Mantém a sessão viva: sem isso o painel voltaria para o login depois de 2h
  useEffect(() => {
    const timer = setInterval(() => {
      refreshSession()
        .then((res) => {
          localStorage.setItem('token', res.data.token);
          localStorage.setItem('user', JSON.stringify(res.data.user));
        })
        .catch(() => { /* 401 já redireciona para o login pelo interceptor */ });
    }, REFRESH_SESSION_MS);
    return () => clearInterval(timer);
  }, []);

  const zoomAplicado = fit.key === slideKey ? Math.min(zoom, fit.z) : zoom;
  const slide = SLIDES[index];
  const Slide = slide.Component;

  return (
    <div className="fixed inset-0 z-50 bg-gray-50 flex flex-col">
      <header className="bg-blue-900 text-white shrink-0">
        <div className="px-6 h-16 flex items-center gap-6">
          <span className="w-10 h-10 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
            <img src="/logo-demo.svg" alt="Logotipo genérico da demonstração" className="w-full h-full object-contain" />
          </span>
          <div className="leading-tight">
            <p className="font-heading text-lg font-extrabold tracking-wide">SUGED</p>
            <p className="text-xs text-blue-100/60">Demonstração · Painel</p>
          </div>

          <h1 className="flex-1 text-center font-heading text-2xl font-bold truncate">{slide.label}</h1>

          <nav className="hidden lg:flex items-center gap-1.5">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                onClick={() => { setIndex(i); setElapsed(0); }}
                title={s.label}
                className={`h-2.5 rounded-full transition-all ${i === index ? 'w-8 bg-amber-400' : 'w-2.5 bg-white/30 hover:bg-white/50'}`}
              />
            ))}
          </nav>

          <div className="text-right leading-tight tabular-nums shrink-0">
            <p className="text-lg font-semibold">{now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
            <p className="text-xs text-blue-100/60">{now.toLocaleDateString('pt-BR')}</p>
          </div>

          <button
            onClick={() => setPaused((p) => !p)}
            title="Pausar / continuar (barra de espaço)"
            className="shrink-0 text-xs px-2.5 py-1.5 rounded border border-white/30 hover:bg-white/10"
          >
            {paused ? '▶ Continuar' : '❚❚ Pausar'}
          </button>
          <Link to="/" className="shrink-0 text-xs px-2.5 py-1.5 rounded border border-white/30 hover:bg-white/10">Sair</Link>
        </div>
        <div className="h-1 bg-white/10">
          <div className="h-1 bg-amber-400 transition-[width] ease-linear" style={{ width: `${Math.min(100, (elapsed / durationMs) * 100)}%`, transitionDuration: `${TICK_MS}ms` }} />
        </div>
      </header>

      <div ref={viewportRef} className="flex-1 overflow-hidden">
        {/* pointer-events-none: o painel é só para exibir, ninguém clica sem querer nos links/botões dos dashboards */}
        <div
          ref={contentRef}
          key={slide.id}
          className={`pointer-events-none ${slide.fill ? 'h-full' : ''}`}
        >
          <div className={slide.fill ? 'h-full' : ''} style={slide.fill ? undefined : { zoom: zoomAplicado }}>
            <Slide />
          </div>
        </div>
      </div>

      <p className="absolute bottom-2 right-3 text-[11px] text-gray-400 bg-white/80 rounded px-2 py-0.5">
        ← → trocar · espaço pausa · + − zoom ({Math.round(zoomAplicado * 100)}%) · F tela cheia · slide {index + 1}/{SLIDES.length}
      </p>
    </div>
  );
}
