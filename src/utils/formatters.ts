import type { Indicacao, StatusIndicacao } from '../types/indicacao';

export interface StatusStyleConfig {
  label: StatusIndicacao;
  shortLabel: string;
  badgeClass: string;
  activeButtonClass: string;
  chartColor: string;
  textColorClass: string;
}

export const STATUS_CONFIG: Record<StatusIndicacao, StatusStyleConfig> = {
  'Pendente de Resposta': {
    label: 'Pendente de Resposta',
    shortLabel: 'Pend. Resposta',
    badgeClass: 'bg-red-50 text-red-700 border border-red-200',
    activeButtonClass: 'bg-red-600 text-white border-red-600 shadow-xs',
    chartColor: '#DC2626',
    textColorClass: 'text-red-700',
  },
  'Pendente de Execução': {
    label: 'Pendente de Execução',
    shortLabel: 'Pend. Execução',
    badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200',
    activeButtonClass: 'bg-amber-600 text-white border-amber-600 shadow-xs',
    chartColor: '#D97706',
    textColorClass: 'text-amber-700',
  },
  'Em Execução': {
    label: 'Em Execução',
    shortLabel: 'Em Execução',
    badgeClass: 'bg-blue-50 text-blue-700 border border-blue-200',
    activeButtonClass: 'bg-blue-600 text-white border-blue-600 shadow-xs',
    chartColor: '#2563EB',
    textColorClass: 'text-blue-700',
  },
  'Concluída': {
    label: 'Concluída',
    shortLabel: 'Concluída',
    badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    activeButtonClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    chartColor: '#16A34A',
    textColorClass: 'text-emerald-700',
  },
};

export function formatDateBR(isoDate?: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysSince(isoDate: string, referenceDate?: string): number {
  if (!isoDate) return 0;
  const start = new Date(`${isoDate.slice(0, 10)}T12:00:00`);
  const end = referenceDate
    ? new Date(`${referenceDate.slice(0, 10)}T12:00:00`)
    : new Date();
  const diffMs = end.getTime() - start.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function generateNextProtocol(indicacoes: Indicacao[]): string {
  const year = new Date().getFullYear();
  let maxNumber = 0;
  const regex = /IND\s*(\d+)\s*\/\s*(\d{4})/i;

  for (const item of indicacoes) {
    const match = item.numeroProtocolo.match(regex);
    if (match) {
      const num = parseInt(match[1], 10);
      const itemYear = parseInt(match[2], 10);
      if (itemYear === year && num > maxNumber) {
        maxNumber = num;
      }
    }
  }

  const next = String(maxNumber + 1).padStart(3, '0');
  return `IND ${next}/${year}`;
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (str.includes(';') || str.includes('"') || str.includes(',')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportIndicacoesToCSV(indicacoes: Indicacao[], filename?: string): void {
  const headers = [
    'Protocolo',
    'Vereador',
    'Data Recebimento',
    'Tipo de Serviço',
    'Assunto',
    'Bairro',
    'Endereço',
    'Status',
    'Ofício Resposta',
    'Data Resposta',
    'Teor da Resposta',
    'Data Execução',
    'Equipe Responsável',
    'Observações Técnicas',
    'Qtd. Fotos Antes',
    'Qtd. Fotos Depois',
  ];

  const rows = indicacoes.map((item) => [
    item.numeroProtocolo,
    item.vereadorNome,
    formatDateBR(item.dataRecebimento),
    item.tipoServico,
    item.assunto,
    item.bairro,
    item.endereco,
    item.status,
    item.numeroOficioResposta ?? '',
    formatDateBR(item.dataResposta),
    item.teorResposta ?? '',
    formatDateBR(item.dataExecucao),
    item.equipeResponsavel ?? '',
    item.observacoesTecnicas ?? '',
    item.fotosRecebidas.length,
    item.fotosExecutadas.length,
  ]);

  // Semicolon separator + UTF-8 BOM for direct Microsoft Excel compatibility in pt-BR
  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(';'))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename ?? `indicacoes_legislativas_${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
