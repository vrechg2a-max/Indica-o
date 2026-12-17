import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Indicacao, StatusIndicacao, Vereador } from '../../types/indicacao';
import { STATUS_LIST } from '../../types/indicacao';
import {
  formatDateBR,
  getDaysSince,
  STATUS_CONFIG,
} from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

interface DashboardViewProps {
  indicacoes: Indicacao[];
  vereadores: Vereador[];
  onFilterByStatus: (status: StatusIndicacao | 'Todos') => void;
  onFilterByVereador: (vereadorId: string) => void;
  onOpenIndicacao: (indicacao: Indicacao) => void;
  onNewIndicacao: () => void;
}

interface VereadorChartRow {
  vereadorId: string;
  nomeCurto: string;
  nomeCompleto: string;
  'Pendente de Resposta': number;
  'Pendente de Execução': number;
  'Em Execução': number;
  'Concluída': number;
  total: number;
}

function getShortCouncilorName(fullName: string): string {
  const cleaned = fullName.replace(/^Ver[ªa]?\.\s*/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length <= 1) return cleaned;
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

export function DashboardView({
  indicacoes,
  vereadores,
  onFilterByStatus,
  onFilterByVereador,
  onOpenIndicacao,
  onNewIndicacao,
}: DashboardViewProps) {
  const kpis = useMemo(() => {
    const total = indicacoes.length;
    const pendResposta = indicacoes.filter(
      (i) => i.status === 'Pendente de Resposta'
    );
    const pendExecucao = indicacoes.filter(
      (i) => i.status === 'Pendente de Execução'
    );
    const emExecucao = indicacoes.filter((i) => i.status === 'Em Execução');
    const concluidas = indicacoes.filter((i) => i.status === 'Concluída');

    const percentualConcluidas =
      total > 0 ? Math.round((concluidas.length / total) * 100) : 0;

    const mediaDiasResposta =
      pendResposta.length > 0
        ? Math.round(
            pendResposta.reduce(
              (acc, item) => acc + getDaysSince(item.dataRecebimento),
              0
            ) / pendResposta.length
          )
        : 0;

    return {
      total,
      pendRespostaCount: pendResposta.length,
      pendExecucaoCount: pendExecucao.length,
      emExecucaoCount: emExecucao.length,
      concluidasCount: concluidas.length,
      percentualConcluidas,
      mediaDiasResposta,
    };
  }, [indicacoes]);

  const statusChartData = useMemo(() => {
    return STATUS_LIST.map((status) => {
      const count = indicacoes.filter((i) => i.status === status).length;
      const pct =
        indicacoes.length > 0
          ? Math.round((count / indicacoes.length) * 100)
          : 0;
      return {
        name: status,
        shortName: STATUS_CONFIG[status].shortLabel,
        value: count,
        pct,
        color: STATUS_CONFIG[status].chartColor,
      };
    });
  }, [indicacoes]);

  const vereadorChartData = useMemo<VereadorChartRow[]>(() => {
    const map = new Map<string, VereadorChartRow>();

    for (const v of vereadores) {
      map.set(v.id, {
        vereadorId: v.id,
        nomeCurto: getShortCouncilorName(v.nome),
        nomeCompleto: v.nome,
        'Pendente de Resposta': 0,
        'Pendente de Execução': 0,
        'Em Execução': 0,
        'Concluída': 0,
        total: 0,
      });
    }

    for (const ind of indicacoes) {
      let row = map.get(ind.vereadorId);
      if (!row) {
        row = {
          vereadorId: ind.vereadorId,
          nomeCurto: getShortCouncilorName(ind.vereadorNome),
          nomeCompleto: ind.vereadorNome,
          'Pendente de Resposta': 0,
          'Pendente de Execução': 0,
          'Em Execução': 0,
          'Concluída': 0,
          total: 0,
        };
        map.set(ind.vereadorId, row);
      }
      row[ind.status] += 1;
      row.total += 1;
    }

    return Array.from(map.values())
      .filter((r) => r.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [indicacoes, vereadores]);

  const urgencias = useMemo(() => {
    return indicacoes
      .filter(
        (i) =>
          i.status === 'Pendente de Resposta' ||
          i.status === 'Pendente de Execução'
      )
      .sort((a, b) => a.dataRecebimento.localeCompare(b.dataRecebimento))
      .slice(0, 6);
  }, [indicacoes]);

  if (indicacoes.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <FileText className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-display text-lg font-semibold text-slate-900">
          Nenhuma indicação legislativa registrada
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          Cadastre a primeira indicação recebida da Câmara Municipal para
          acompanhar prazos, respostas oficiais e comprovação fotográfica.
        </p>
        <button
          type="button"
          onClick={onNewIndicacao}
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
        >
          Cadastrar primeira indicação
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section aria-label="Indicadores principais">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Total */}
          <button
            type="button"
            onClick={() => onFilterByStatus('Todos')}
            className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">
                Total de Indicações
              </span>
              <FileText className="h-4 w-4 text-slate-400 transition-colors group-hover:text-slate-700" />
            </div>
            <p className="mt-3 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {kpis.total}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {vereadores.length} vereadores cadastrados · {kpis.emExecucaoCount}{' '}
              em execução
            </p>
          </button>

          {/* Pendentes de Resposta */}
          <button
            type="button"
            onClick={() => onFilterByStatus('Pendente de Resposta')}
            className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">
                Pendentes de Resposta
              </span>
              <AlertTriangle className="h-4 w-4 text-red-600" />
            </div>
            <p className="mt-3 font-mono text-3xl font-semibold tracking-tight text-red-700 tabular-nums">
              {kpis.pendRespostaCount}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {kpis.pendRespostaCount > 0 ? (
                <>
                  Média de{' '}
                  <span className="font-mono font-medium text-slate-700 tabular-nums">
                    {kpis.mediaDiasResposta} dias
                  </span>{' '}
                  sem ofício de resposta
                </>
              ) : (
                'Todas as indicações já possuem resposta'
              )}
            </p>
          </button>

          {/* Pendentes de Execução */}
          <button
            type="button"
            onClick={() => onFilterByStatus('Pendente de Execução')}
            className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">
                Pendentes de Execução
              </span>
              <Wrench className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-3 font-mono text-3xl font-semibold tracking-tight text-amber-700 tabular-nums">
              {kpis.pendExecucaoCount}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Respondidas aguardando equipe ·{' '}
              <span className="font-mono font-medium text-blue-700 tabular-nums">
                {kpis.emExecucaoCount}
              </span>{' '}
              em campo
            </p>
          </button>

          {/* Concluídas */}
          <button
            type="button"
            onClick={() => onFilterByStatus('Concluída')}
            className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">
                Concluídas
              </span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <p className="font-mono text-3xl font-semibold tracking-tight text-emerald-700 tabular-nums">
                {kpis.concluidasCount}
              </p>
              <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                {kpis.percentualConcluidas}%
              </span>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${kpis.percentualConcluidas}%` }}
              />
            </div>
          </button>
        </div>
      </section>

      {/* Charts Section */}
      <section
        aria-label="Gráficos analíticos"
        className="grid grid-cols-1 gap-6 xl:grid-cols-12"
      >
        {/* Stacked Bar Chart by Councilor */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Indicações por Vereador
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Volume empilhado por situação operacional. Clique em uma barra
                para filtrar.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
            {STATUS_LIST.map((status) => (
              <span key={status} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-xs"
                  style={{ backgroundColor: STATUS_CONFIG[status].chartColor }}
                />
                <span>{status}</span>
              </span>
            ))}
          </div>

          <div className="mt-4 h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={vereadorChartData}
                margin={{ top: 8, right: 8, left: -16, bottom: 24 }}
                onClick={(state) => {
                  if (state?.activeLabel) {
                    const row = vereadorChartData.find(
                      (item) => item.nomeCurto === String(state.activeLabel)
                    );
                    if (row?.vereadorId) {
                      onFilterByVereador(row.vereadorId);
                    }
                  }
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="nomeCurto"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={48}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                  }}
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as
                      | VereadorChartRow
                      | undefined;
                    return row
                      ? `${row.nomeCompleto} (${row.total} indicações)`
                      : '';
                  }}
                />
                <Bar
                  dataKey="Concluída"
                  stackId="a"
                  fill={STATUS_CONFIG['Concluída'].chartColor}
                  radius={[0, 0, 0, 0]}
                  className="cursor-pointer"
                  maxBarSize={40}
                />
                <Bar
                  dataKey="Em Execução"
                  stackId="a"
                  fill={STATUS_CONFIG['Em Execução'].chartColor}
                  className="cursor-pointer"
                  maxBarSize={40}
                />
                <Bar
                  dataKey="Pendente de Execução"
                  stackId="a"
                  fill={STATUS_CONFIG['Pendente de Execução'].chartColor}
                  className="cursor-pointer"
                  maxBarSize={40}
                />
                <Bar
                  dataKey="Pendente de Resposta"
                  stackId="a"
                  fill={STATUS_CONFIG['Pendente de Resposta'].chartColor}
                  radius={[4, 4, 0, 0]}
                  className="cursor-pointer"
                  maxBarSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut Chart by Status */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Distribuição por Status
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Panorama consolidado de atendimento das demandas legislativas.
            </p>
          </div>

          <div className="relative mt-2 h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={86}
                  paddingAngle={2}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  onClick={(entry) => {
                    if (entry?.name) {
                      onFilterByStatus(entry.name as StatusIndicacao);
                    }
                  }}
                  className="cursor-pointer"
                >
                  {statusChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [`${value ?? 0} indicações`, 'Total']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {kpis.total}
              </span>
              <span className="text-xs text-slate-500">registros</span>
            </div>
          </div>

          <div className="mt-2 divide-y divide-slate-100 border-t border-slate-100">
            {statusChartData.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => onFilterByStatus(item.name as StatusIndicacao)}
                className="flex w-full items-center justify-between py-2.5 text-left text-xs transition-colors hover:bg-slate-50"
              >
                <span className="flex items-center gap-2.5 font-medium text-slate-700">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: item.color }}
                  />
                  <span>{item.name}</span>
                </span>
                <span className="flex items-center gap-3 font-mono tabular-nums">
                  <span className="font-semibold text-slate-900">
                    {item.value}
                  </span>
                  <span className="w-10 text-right text-slate-500">
                    {item.pct}%
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Attention / Overdue Queue */}
      <section
        aria-label="Lista de atenção e urgências"
        className="rounded-xl border border-slate-200 bg-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Lista de Atenção e Urgências
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Indicações mais antigas aguardando resposta oficial ou execução em
              campo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onFilterByStatus('Pendente de Resposta')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 transition-colors hover:text-slate-950 whitespace-nowrap"
          >
            <span>Ver fila completa</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {urgencias.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Nenhuma indicação pendente de resposta ou execução no momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Protocolo</th>
                  <th className="px-4 py-3">Assunto e Local</th>
                  <th className="px-4 py-3">Vereador</th>
                  <th className="px-4 py-3">Recebimento</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {urgencias.map((item) => {
                  const daysOpen = getDaysSince(item.dataRecebimento);
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5 align-middle">
                        <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {item.numeroProtocolo}
                        </span>
                      </td>
                      <td className="max-w-xs px-4 py-3.5 align-middle">
                        <p className="truncate font-medium text-slate-900">
                          {item.assunto}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {item.tipoServico} · {item.bairro}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-middle text-xs text-slate-700 whitespace-nowrap">
                        {item.vereadorNome}
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="font-mono text-xs text-slate-700 tabular-nums">
                          {formatDateBR(item.dataRecebimento)}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-red-700">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span className="font-mono tabular-nums">
                            há {daysOpen} {daysOpen === 1 ? 'dia' : 'dias'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right align-middle">
                        <button
                          type="button"
                          onClick={() => onOpenIndicacao(item)}
                          className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 whitespace-nowrap"
                        >
                          Abrir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
