// "MOLDURA" DAS PÁGINAS: barra superior (TopNav) + área onde cada página é exibida.
//
import { Outlet } from 'react-router-dom';
import TopNav from './TopNav';
import DemoBanner from './DemoBanner';

export default function AppShell() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* <Outlet /> = espaço onde entra a página da rota atual. */}
      <DemoBanner />
      <TopNav />
      <main className="max-w-screen-2xl mx-auto">
        <Outlet />
      </main>
    </div>
  );
}
