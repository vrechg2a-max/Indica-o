import { useMemo, useState } from 'react';
import {
  Database,
  Download,
  FileSpreadsheet,
  Printer,
  RotateCcw,
} from 'lucide-react';
import type {
  Indicacao,
  PersistenceDriver,
  StatusIndicacao,
  Vereador,
} from '../../types/indicacao';
import { STATUS_LIST } from '../../types/indicacao';
import { exportIndicacoesToCSV, formatDateBR } from '../../utils/formatters';
import { PrintDossierSheet } from './PrintDossierSheet';

interface ExportarViewProps {
  indicacoes: Indicacao[];
  vereadores: Vereador[];
  driver: PersistenceDriver;
  onPrintDossier: (indicacao: Indicacao) => void;
  onResetDemoData?: () => Promise<void>;
}

export function ExportarView({
  indicacoes,
  vereadores,
  driver,
  onPrintDossier,
  onResetDemoData,
}: ExportarViewProps) {
  const [csvStatus, setCsvStatus] = useState<StatusIndicacao | 'Todos'>('Todos');
  const [csvVereadorId, setCsvVereadorId] = useState<string>('');
  const [csvInicio, setCsvInicio] = useState('');
  const [csvFim, setCsvFim] = useState('');

  // Prefer an indication that already has before/after photos for immediate preview
  const defaultSelectedId = useMemo(() => {
    const withBoth = indicacoes.find(
      (i) => i.fotosRecebidas.length > 0 && i.fotosExecutadas.length > 0
    );
    return withBoth?.id ?? indicacoes[0]?.id ?? '';
  }, [indicacoes]);

  const [selectedDossierId, setSelectedDossierId] = useState<string>(defaultSelectedId);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const selectedDossier = useMemo(() => {
    return (
      indicacoes.find((i) => i.id === selectedDossierId) ??
      indicacoes.find((i) => i.id === defaultSelectedId) ??
      null
    );
  }, [indicacoes, selectedDossierId, defaultSelectedId]);

  const filteredForCsv = useMemo(() => {
    return indicacoes.filter((item) => {
      if (csvStatus !== 'Todos' && item.status !== csvStatus) return false;
      if (csvVereadorId && item.vereadorId !== csvVereadorId) return false;
      if (csvInicio && item.dataRecebimento < csvInicio) return false;
      if (csvFim && item.dataRecebimento > csvFim) return false;
      return true;
    });
  }, [indicacoes, csvStatus, csvVereadorId, csvInicio, csvFim]);

  return (
    <div className="space-y-6">
      {/* Section 1: CSV / Excel Export */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Exportar Planilha Gerencial (CSV / Excel)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Arquivo compatível com Microsoft Excel (UTF-8 com separador ponto
                e vírgula), contendo protocolos, prazos, respostas e observações.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={filteredForCsv.length === 0}
            onClick={() => exportIndicacoesToCSV(filteredForCsv)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>
              Baixar CSV ({filteredForCsv.length}{' '}
              {filteredForCsv.length === 1 ? 'registro' : 'registros'})
            </span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Status
            </label>
            <select
              value={csvStatus}
              onChange={(e) =>
                setCsvStatus(e.target.value as StatusIndicacao | 'Todos')
              }
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-slate-900 focus:outline-none"
            >
              <option value="Todos">Todos os status</option>
              {STATUS_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">
              Vereador
            </label>
            <select
              value={csvVereadorId}
              onChange={(e) => setCsvVereadorId(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-slate-900 focus:outline-none"
            >
              <option value="">Todos os vereadores</option>
              {vereadores.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">
              Recebidas a partir de
            </label>
            <input
              type="date"
              value={csvInicio}
              onChange={(e) => setCsvInicio(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">
              Recebidas até
            </label>
            <input
              type="date"
              value={csvFim}
              onChange={(e) => setCsvFim(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Printable Individual Dossier (Before & After) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex-1 min-w-[260px]">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Dossiê Individual para Impressão / PDF (Antes e Depois)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Selecione uma indicação para gerar o relatório oficial com ofício,
              relatório técnico e comparativo fotográfico.
            </p>
            <select
              aria-label="Selecionar indicação para relatório"
              value={selectedDossier?.id ?? ''}
              onChange={(e) => setSelectedDossierId(e.target.value)}
              className="mt-3 h-10 w-full max-w-xl rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {indicacoes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.numeroProtocolo} — {item.assunto} ({formatDateBR(item.dataRecebimento)})
                </option>
              ))}
            </select>
          </div>

          {selectedDossier && (
            <button
              type="button"
              onClick={() => onPrintDossier(selectedDossier)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              <span>Abrir Modo Impressão / PDF</span>
            </button>
          )}
        </div>

        {selectedDossier ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:p-6">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <PrintDossierSheet indicacao={selectedDossier} />
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">
            Cadastre uma indicação para gerar o dossiê de impressão.
          </p>
        )}
      </section>

      {/* Section 3: Persistence & Firebase Integration Info */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Persistência de Dados e Migração para Firebase
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Modo ativo:{' '}
                <strong className="font-medium text-slate-900">
                  {driver === 'firebase'
                    ? 'Firebase (Firestore + Storage)'
                    : 'LocalStorage (Teste imediato no navegador)'}
                </strong>
              </p>
            </div>
          </div>

          {driver === 'local' && onResetDemoData && (
            <div>
              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={async () => {
                      setResetting(true);
                      try {
                        await onResetDemoData();
                      } finally {
                        setResetting(false);
                        setConfirmReset(false);
                      }
                    }}
                    className="h-9 rounded-lg bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700"
                  >
                    Confirmar restauração
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restaurar dados de demonstração</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          <p className="font-medium text-slate-800">
            Como conectar seu projeto Firebase (Firestore + Storage):
          </p>
          <p className="mt-1 leading-relaxed">
            A camada de repositório em{' '}
            <code className="font-mono text-slate-900">
              src/services/dataRepository.ts
            </code>{' '}
            já implementa as coleções{' '}
            <code className="font-mono text-slate-900">indicacoes</code> e{' '}
            <code className="font-mono text-slate-900">vereadores</code> no
            Firestore e o upload de fotos em{' '}
            <code className="font-mono text-slate-900">
              evidencias/&#123;indicacaoId&#125;/&#123;categoria&#125;
            </code>{' '}
            no Firebase Storage. Basta preencher as variáveis{' '}
            <code className="font-mono text-slate-900">
              VITE_FIREBASE_API_KEY
            </code>
            ,{' '}
            <code className="font-mono text-slate-900">
              VITE_FIREBASE_PROJECT_ID
            </code>{' '}
            e{' '}
            <code className="font-mono text-slate-900">
              VITE_FIREBASE_STORAGE_BUCKET
            </code>{' '}
            no arquivo <code className="font-mono text-slate-900">.env</code>{' '}
            para ativar o Firebase automaticamente.
          </p>
        </div>
      </section>
    </div>
  );
}
