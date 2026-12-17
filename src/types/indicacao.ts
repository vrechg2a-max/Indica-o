export type StatusIndicacao =
  | 'Pendente de Resposta'
  | 'Pendente de Execução'
  | 'Em Execução'
  | 'Concluída';

export type TipoServico =
  | 'Patrolamento'
  | 'Tapa-buraco'
  | 'Iluminação Pública'
  | 'Drenagem Pluvial'
  | 'Limpeza Urbana'
  | 'Sinalização Viária'
  | 'Roçagem e Capina'
  | 'Pavimentação'
  | 'Ponte / Bueiro'
  | 'Outros';

export const TIPOS_SERVICO: TipoServico[] = [
  'Patrolamento',
  'Tapa-buraco',
  'Iluminação Pública',
  'Drenagem Pluvial',
  'Limpeza Urbana',
  'Sinalização Viária',
  'Roçagem e Capina',
  'Pavimentação',
  'Ponte / Bueiro',
  'Outros',
];

export const STATUS_LIST: StatusIndicacao[] = [
  'Pendente de Resposta',
  'Pendente de Execução',
  'Em Execução',
  'Concluída',
];

export type CategoriaFoto = 'recebida' | 'executada';

export interface EvidenciaFoto {
  id: string;
  url: string;
  nomeArquivo: string;
  legenda: string;
  categoria: CategoriaFoto;
  adicionadaEm: string;
  storagePath?: string;
}

export interface Vereador {
  id: string;
  nome: string;
  partido: string;
  gabinete?: string;
  telefone?: string;
  email?: string;
  ativo: boolean;
  criadoEm: string;
}

export interface Indicacao {
  id: string;
  numeroProtocolo: string;
  vereadorId: string;
  vereadorNome: string;
  dataRecebimento: string; // YYYY-MM-DD
  tipoServico: TipoServico | string;
  assunto: string;
  bairro: string;
  endereco: string;
  descricao: string;
  status: StatusIndicacao;
  // Fluxo de resposta
  numeroOficioResposta?: string;
  dataResposta?: string; // YYYY-MM-DD
  teorResposta?: string;
  // Fluxo de execução
  dataExecucao?: string; // YYYY-MM-DD
  equipeResponsavel?: string;
  observacoesTecnicas?: string;
  // Evidências
  fotosRecebidas: EvidenciaFoto[];
  fotosExecutadas: EvidenciaFoto[];
  // Metadados
  criadoEm: string;
  atualizadoEm: string;
}

export interface FiltrosIndicacao {
  busca: string;
  vereadorId: string;
  status: StatusIndicacao | 'Todos';
  dataInicio: string;
  dataFim: string;
}

export type ActiveNavSection = 'dashboard' | 'indicacoes' | 'vereadores' | 'exportar';

export type PersistenceDriver = 'local' | 'firebase';
