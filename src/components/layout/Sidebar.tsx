import {
  Building2,
  Database,
  FileDown,
  FileSpreadsheet,
  LayoutDashboard,
  Users,
  X,
} from 'lucide-react';
import type { ActiveNavSection, PersistenceDriver } from '../../types/indicacao';

interface SidebarProps {
  activeSection: ActiveNavSection;
  onSelectSection: (section: ActiveNavSection) => void;
  totalIndicacoes: number;
  pendentesCount: number;
  totalVereadores: number;
  driver: PersistenceDriver;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: ActiveNavSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'indicacoes', label: 'Indicações', icon: FileSpreadsheet },
  { id: 'vereadores', label: 'Vereadores', icon: Users },
  { id: 'exportar', label: 'Exportar', icon: FileDown },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  totalIndicacoes,
  pendentesCount,
  totalVereadores,
  driver,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (section: ActiveNavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const getCounter = (id: ActiveNavSection): string | null => {
    if (id === 'indicacoes') return String(totalIndicacoes);
    if (id === 'vereadores') return String(totalVereadores);
    if (id === 'dashboard' && pendentesCount > 0) return String(pendentesCount);
    return null;
  };

  const content = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold tracking-tight text-white">
              SGI Legislativo
            </p>
            <p className="truncate text-xs text-slate-400">
              Secretaria de Obras
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Fechar menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navegação principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const counter = getCounter(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="flex items-center gap-3 truncate">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-blue-400' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {counter !== null && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive ? 'text-slate-200' : 'text-slate-400'
                  }`}
                >
                  {counter}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <button
          type="button"
          onClick={() => handleSelect('exportar')}
          className="flex w-full items-start gap-3 rounded-lg border border-slate-800 bg-slate-950/50 p-3 text-left transition-colors hover:border-slate-700 hover:bg-slate-800/70"
        >
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-200">
              {driver === 'firebase' ? 'Firebase Conectado' : 'Armazenamento Local'}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {driver === 'firebase'
                ? 'Firestore + Storage ativos'
                : 'Pronto para migrar ao Firebase'}
            </p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-slate-800 lg:block">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
