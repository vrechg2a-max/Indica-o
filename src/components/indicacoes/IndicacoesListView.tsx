import { useMemo, useState } from 'react';
import {
  Calendar,
  Camera,
  Download,
  Edit3,
  FileSearch,
  Printer,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  FiltrosIndicacao,
  Indicacao,
  StatusIndicacao,
  Vereador,
} from '../../types/indicacao';
import { STATUS_LIST } from '../../types/indicacao';
import {
  exportIndicacoesToCSV,
  formatDateBR,
  getDaysSince,
} from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

interface IndicacoesListViewProps {
  indicacoes: Indicacao[];
  vereadores: Vereador[];
  filtros: FiltrosIndicacao;
  onChangeFiltros: (filtros: FiltrosIndicacao) => void;
  onResetFiltros: () => void;
  onOpenIndicacao: (indicacao: Indicacao) => void;
  onPrintIndicacao: (indicacao: Indicacao) => void;
  onDeleteIndicacao: (id: string) => Promise<void>;
  onNewIndicacao: () => void;
}

export function IndicacoesListView({
  indicacoes,
  vereadores,
  filtros,
  onChangeFiltros,
  onResetFiltros,
  onOpenIndicacao,
  onPrintIndicacao,
  onDeleteIndicacao,
  onNewIndicacao,
}: IndicacoesListViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const hasActiveFilters = Boolean(
    filtros.busca.trim() ||
      filtros.vereadorId ||
      filtros.status !== 'Todos' ||
      filtros.dataInicio ||
      filtros.dataFim
  );

  const filteredIndicacoes = useMemo(() => {
    const term = filtros.busca.trim().toLowerCase();

    return indicacoes.filter((item) => {
      if (filtros.vereadorId && item.vereadorId !== filtros.vereadorId) {
        return false;
      }
      if (filtros.status !== 'Todos' && item.status !== filtros.status) {
        return false;
      }
      if (filtros.dataInicio && item.dataRecebimento < filtros.dataInicio) {
        return false;
      }
      if (filtros.dataFim && item.dataRecebimento > filtros.dataFim) {
        return false;
      }
      if (term) {
        const haystack = [
          item.numeroProtocolo,
          item.assunto,
          item.tipoServico,
          item.bairro,
          item.endereco,
          item.descricao,
          item.vereadorNome,
          item.numeroOficioResposta ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(term)) {
          return false;
        }
      }
      return true;
    });
  }, [indicacoes, filtros]);

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteIndicacao(id);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <section
        aria-label="Filtros e pesquisa"
        className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          {/* Text Search */}
          <div className="relative lg:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filtros.busca}
              onChange={(e) =>
                onChangeFiltros({ ...filtros, busca: e.target.value })
              }
              placeholder="Buscar por protocolo, assunto, bairro, endereço ou descrição..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          {/* Vereador Select */}
          <div className="lg:col-span-3">
            <select
              aria-label="Filtrar por vereador"
              value={filtros.vereadorId}
              onChange={(e) =>
                onChangeFiltros({ ...filtros, vereadorId: e.target.value })
              }
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-slate-900 focus:outline-none"
            >
              <option value="">Todos os vereadores</option>
              {vereadores.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nome} ({v.partido})
                </option>
              ))}
            </select>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-2 lg:col-span-4">
            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                aria-label="Data inicial de recebimento"
                value={filtros.dataInicio}
                onChange={(e) =>
                  onChangeFiltros({ ...filtros, dataInicio: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-2 pl-8 font-mono text-xs text-slate-700 focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                aria-label="Data final de recebimento"
                value={filtros.dataFim}
                onChange={(e) =>
                  onChangeFiltros({ ...filtros, dataFim: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-2 pl-8 font-mono text-xs text-slate-700 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Status Segmented Tabs + Summary & Quick Export */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
            role="tablist"
            aria-label="Filtrar por status"
          >
            {(['Todos', ...STATUS_LIST] as (StatusIndicacao | 'Todos')[]).map(
              (status) => {
                const active = filtros.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onChangeFiltros({ ...filtros, status })}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {status}
                  </button>
                );
              }
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">
              Exibindo{' '}
              <strong className="font-mono font-semibold text-slate-900 tabular-nums">
                {filteredIndicacoes.length}
              </strong>{' '}
              de{' '}
              <span className="font-mono tabular-nums">
                {indicacoes.length}
              </span>
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFiltros}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Limpar</span>
              </button>
            )}

            <button
              type="button"
              disabled={filteredIndicacoes.length === 0}
              onClick={() => exportIndicacoesToCSV(filteredIndicacoes)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>
      </section>

      {/* Empty State */}
      {filteredIndicacoes.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <FileSearch className="h-5 w-5" />
          </div>
          <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
            Nenhuma indicação encontrada
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            {hasActiveFilters
              ? 'Ajuste os critérios de pesquisa ou limpe os filtros ativos para visualizar todos os registros.'
              : 'Comece cadastrando uma nova indicação legislativa.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={onResetFiltros}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Limpar filtros
              </button>
            ) : (
              <button
                type="button"
                onClick={onNewIndicacao}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
              >
                Nova Indicação
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-medium text-slate-500">
                    <th className="px-5 py-3">Protocolo</th>
                    <th className="px-4 py-3">Assunto e Endereço</th>
                    <th className="px-4 py-3">Vereador</th>
                    <th className="px-4 py-3">Recebimento</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-center">Fotos</th>
                    <th className="px-5 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredIndicacoes.map((item) => {
                    const totalFotos =
                      item.fotosRecebidas.length + item.fotosExecutadas.length;
                    const isConfirming = confirmDeleteId === item.id;
                    const days = getDaysSince(
                      item.dataRecebimento,
                      item.status === 'Concluída'
                        ? item.dataExecucao
                        : undefined
                    );

                    return (
                      <tr
                        key={item.id}
                        className="group transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-3.5 align-top whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenIndicacao(item)}
                            className="font-mono text-xs font-semibold text-slate-900 hover:text-blue-700 hover:underline tabular-nums"
                          >
                            {item.numeroProtocolo}
                          </button>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.tipoServico}
                          </p>
                        </td>

                        <td className="max-w-sm px-4 py-3.5 align-top">
                          <button
                            type="button"
                            onClick={() => onOpenIndicacao(item)}
                            className="line-clamp-1 text-left font-medium text-slate-900 hover:text-blue-700"
                          >
                            {item.assunto}
                          </button>
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                            {item.bairro} · {item.endereco}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-top text-xs text-slate-700 whitespace-nowrap">
                          {item.vereadorNome}
                        </td>

                        <td className="px-4 py-3.5 align-top whitespace-nowrap">
                          <p className="font-mono text-xs text-slate-700 tabular-nums">
                            {formatDateBR(item.dataRecebimento)}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                            {item.status === 'Concluída'
                              ? `concl. em ${days}d`
                              : `${days}d em aberto`}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <StatusBadge status={item.status} />
                        </td>

                        <td className="px-4 py-3.5 text-center align-top">
                          <span
                            className={`inline-flex items-center gap-1 font-mono text-xs tabular-nums ${
                              totalFotos > 0
                                ? 'font-medium text-slate-700'
                                : 'text-slate-400'
                            }`}
                            title={`${item.fotosRecebidas.length} antes · ${item.fotosExecutadas.length} depois`}
                          >
                            <Camera className="h-3.5 w-3.5" />
                            <span>{totalFotos}</span>
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-right align-top whitespace-nowrap">
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => handleConfirmDelete(item.id)}
                                className="inline-flex h-8 items-center rounded-md bg-red-600 px-2.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onOpenIndicacao(item)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
                                title="Abrir detalhes e editar"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                <span>Detalhes</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onPrintIndicacao(item)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
                                title="Imprimir dossiê / PDF com fotos"
                                aria-label={`Imprimir dossiê da indicação ${item.numeroProtocolo}`}
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                title="Excluir indicação"
                                aria-label={`Excluir indicação ${item.numeroProtocolo}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filteredIndicacoes.map((item) => {
              const totalFotos =
                item.fotosRecebidas.length + item.fotosExecutadas.length;
              const isConfirming = confirmDeleteId === item.id;
              return (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {item.numeroProtocolo}
                    </span>
                    <StatusBadge status={item.status} compact />
                  </div>

                  <h3 className="mt-2 text-sm font-semibold text-slate-900">
                    {item.assunto}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {item.tipoServico} · {item.bairro}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.vereadorNome} · Recebida em{' '}
                    <span className="font-mono tabular-nums">
                      {formatDateBR(item.dataRecebimento)}
                    </span>
                    {totalFotos > 0 && ` · ${totalFotos} foto(s)`}
                  </p>

                  <div className="mt-3.5 flex items-center gap-2 border-t border-slate-100 pt-3">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => handleConfirmDelete(item.id)}
                          className="flex-1 rounded-lg bg-red-600 py-2.5 text-xs font-medium text-white"
                        >
                          Confirmar exclusão
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-700"
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenIndicacao(item)}
                          className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Abrir / Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintIndicacao(item)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
                          aria-label="Imprimir dossiê"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:text-red-700"
                          aria-label="Excluir indicação"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
