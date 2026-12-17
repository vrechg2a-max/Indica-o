import { Building2, ImageOff } from 'lucide-react';
import type { Indicacao } from '../../types/indicacao';
import { formatDateBR, getTodayISO } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

interface PrintDossierSheetProps {
  indicacao: Indicacao;
}

export function PrintDossierSheet({ indicacao }: PrintDossierSheetProps) {
  return (
    <article className="mx-auto max-w-[820px] bg-white p-6 text-slate-900 sm:p-10 print:max-w-none print:p-0">
      {/* Institutional Header */}
      <header className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-sm font-bold tracking-tight text-slate-900">
              Prefeitura Municipal — Secretaria de Obras e Infraestrutura
            </p>
            <p className="text-xs text-slate-600">
              Relatório Individual de Atendimento a Indicação Legislativa
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
            {indicacao.numeroProtocolo}
          </p>
          <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
            Emitido em {formatDateBR(getTodayISO())}
          </p>
        </div>
      </header>

      {/* Identification Grid */}
      <section className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {indicacao.assunto}
          </h2>
          <StatusBadge status={indicacao.status} />
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 border-y border-slate-200 py-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="font-medium text-slate-500">Vereador Solicitante</dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              {indicacao.vereadorNome}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Data de Recebimento</dt>
            <dd className="mt-0.5 font-mono text-sm font-medium text-slate-900 tabular-nums">
              {formatDateBR(indicacao.dataRecebimento)}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Tipo de Serviço</dt>
            <dd className="mt-0.5 text-sm text-slate-900">
              {indicacao.tipoServico}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Bairro / Localidade</dt>
            <dd className="mt-0.5 text-sm text-slate-900">{indicacao.bairro}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-medium text-slate-500">Endereço / Referência</dt>
            <dd className="mt-0.5 text-sm text-slate-900">
              {indicacao.endereco}
            </dd>
          </div>
        </dl>
      </section>

      {/* Request Description */}
      <section className="mt-5 print-break-inside-avoid">
        <h3 className="font-display text-xs font-semibold text-slate-500">
          Descrição do Pedido Legislativo
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
          {indicacao.descricao || 'Sem descrição adicional registrada.'}
        </p>
      </section>

      {/* Official Response & Execution */}
      <section className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-200 pt-5 sm:grid-cols-2 print-break-inside-avoid">
        <div>
          <h3 className="font-display text-xs font-semibold text-slate-500">
            Resposta Oficial à Câmara
          </h3>
          <p className="mt-1.5 font-mono text-xs text-slate-600 tabular-nums">
            Ofício: {indicacao.numeroOficioResposta || 'Não informado'} · Data:{' '}
            {formatDateBR(indicacao.dataResposta)}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
            {indicacao.teorResposta ||
              'Aguardando registro do teor de resposta oficial.'}
          </p>
        </div>

        <div>
          <h3 className="font-display text-xs font-semibold text-slate-500">
            Execução e Relatório Técnico
          </h3>
          <p className="mt-1.5 font-mono text-xs text-slate-600 tabular-nums">
            Execução: {formatDateBR(indicacao.dataExecucao)} · Equipe:{' '}
            {indicacao.equipeResponsavel || 'Não designada'}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
            {indicacao.observacoesTecnicas ||
              'Nenhuma observação técnica registrada até o momento.'}
          </p>
        </div>
      </section>

      {/* Before / After Photo Evidence */}
      <section className="mt-6 border-t border-slate-200 pt-5">
        <h3 className="font-display text-sm font-semibold text-slate-900">
          Registro Fotográfico — Antes e Depois
        </h3>

        {indicacao.fotosRecebidas.length === 0 &&
        indicacao.fotosExecutadas.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            Nenhuma evidência fotográfica anexada a este protocolo.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* Antes */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-700">
                Antes — Indicação Recebida / Vistoria ({indicacao.fotosRecebidas.length})
              </p>
              {indicacao.fotosRecebidas.length === 0 ? (
                <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-400">
                  Sem foto registrada
                </div>
              ) : (
                indicacao.fotosRecebidas.map((foto) => (
                  <figure
                    key={foto.id}
                    className="overflow-hidden rounded-lg border border-slate-200 print-break-inside-avoid"
                  >
                    {foto.url ? (
                      <img
                        src={foto.url}
                        alt={foto.legenda || foto.nomeArquivo}
                        referrerPolicy="no-referrer"
                        className="aspect-[4/3] w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 text-slate-400">
                        <ImageOff className="h-5 w-5" />
                      </div>
                    )}
                    <figcaption className="border-t border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                      {foto.legenda || foto.nomeArquivo}
                    </figcaption>
                  </figure>
                ))
              )}
            </div>

            {/* Depois */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-700">
                Depois — Serviço Executado ({indicacao.fotosExecutadas.length})
              </p>
              {indicacao.fotosExecutadas.length === 0 ? (
                <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-400">
                  Aguardando fotos da conclusão
                </div>
              ) : (
                indicacao.fotosExecutadas.map((foto) => (
                  <figure
                    key={foto.id}
                    className="overflow-hidden rounded-lg border border-slate-200 print-break-inside-avoid"
                  >
                    {foto.url ? (
                      <img
                        src={foto.url}
                        alt={foto.legenda || foto.nomeArquivo}
                        referrerPolicy="no-referrer"
                        className="aspect-[4/3] w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 text-slate-400">
                        <ImageOff className="h-5 w-5" />
                      </div>
                    )}
                    <figcaption className="border-t border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                      {foto.legenda || foto.nomeArquivo}
                    </figcaption>
                  </figure>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      {/* Institutional Signatures */}
      <footer className="mt-10 grid grid-cols-2 gap-8 border-t border-slate-200 pt-10 text-center text-xs text-slate-600 print-break-inside-avoid">
        <div>
          <div className="mx-auto w-56 border-t border-slate-400 pt-1.5">
            Responsável Técnico / Fiscal de Obras
          </div>
        </div>
        <div>
          <div className="mx-auto w-56 border-t border-slate-400 pt-1.5">
            Secretaria Municipal de Obras e Infraestrutura
          </div>
        </div>
      </footer>
    </article>
  );
}
