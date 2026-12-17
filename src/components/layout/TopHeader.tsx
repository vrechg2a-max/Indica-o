import { Menu, Plus } from 'lucide-react';
import type { ActiveNavSection } from '../../types/indicacao';

interface TopHeaderProps {
  activeSection: ActiveNavSection;
  onOpenMobileMenu: () => void;
  onNewIndicacao: () => void;
}

const SECTION_LABELS: Record<ActiveNavSection, string> = {
  dashboard: 'Dashboard Gerencial',
  indicacoes: 'Gestão de Indicações',
  vereadores: 'Cadastro de Vereadores',
  exportar: 'Relatórios e Exportação',
};

export function TopHeader({
  activeSection,
  onOpenMobileMenu,
  onNewIndicacao,
}: TopHeaderProps) {
  return (
    <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 lg:hidden"
          aria-label="Abrir menu lateral"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden text-slate-500 sm:inline whitespace-nowrap">
            Secretaria Municipal
          </span>
          <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="truncate font-display text-base font-semibold tracking-tight text-slate-900">
            {SECTION_LABELS[activeSection]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onNewIndicacao}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Nova Indicação</span>
        </button>
      </div>
    </header>
  );
}
