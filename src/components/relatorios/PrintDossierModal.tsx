import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import type { Indicacao } from '../../types/indicacao';
import { PrintDossierSheet } from './PrintDossierSheet';

interface PrintDossierModalProps {
  indicacao: Indicacao;
  onClose: () => void;
}

export function PrintDossierModal({
  indicacao,
  onClose,
}: PrintDossierModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/70 backdrop-blur-xs print:static print:block print:bg-white"
      role="dialog"
      aria-modal="true"
      aria-label={`Dossiê para impressão — ${indicacao.numeroProtocolo}`}
    >
      {/* Top Action Bar (Hidden in Print) */}
      <div className="no-print flex items-center justify-between gap-4 border-b border-slate-800 bg-slate-900 px-4 py-3 text-white sm:px-6">
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold">
            Pré-visualização do Dossiê — {indicacao.numeroProtocolo}
          </p>
          <p className="text-xs text-slate-400">
            Use “Imprimir / Salvar PDF” para gerar o documento oficial com fotos
            de antes e depois.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir / Salvar PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            aria-label="Fechar pré-visualização"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable A4 Preview */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 print:overflow-visible print:p-0">
        <div className="mx-auto max-w-[820px] rounded-xl border border-slate-200 bg-white shadow-xl print:max-w-none print:rounded-none print:border-0 print:shadow-none">
          <PrintDossierSheet indicacao={indicacao} />
        </div>
      </div>
    </div>
  );
}
