import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  FileText,
  ImageOff,
  Loader2,
  Maximize2,
  Printer,
  Trash2,
  Upload,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';
import type {
  CategoriaFoto,
  EvidenciaFoto,
  Indicacao,
  StatusIndicacao,
  Vereador,
} from '../../types/indicacao';
import { STATUS_LIST, TIPOS_SERVICO } from '../../types/indicacao';
import {
  generateNextProtocol,
  getTodayISO,
  STATUS_CONFIG,
} from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';
import { ImageLightbox } from '../common/ImageLightbox';

interface IndicacaoFormModalProps {
  indicacao: Indicacao | null; // null = create mode
  allIndicacoes: Indicacao[];
  vereadores: Vereador[];
  onClose: () => void;
  onSave: (indicacao: Indicacao) => Promise<void>;
  onCreateVereador: (vereador: Vereador) => Promise<Vereador>;
  onUploadPhoto: (
    file: File,
    indicacaoId: string,
    categoria: CategoriaFoto
  ) => Promise<EvidenciaFoto>;
  onDeletePhoto: (foto: EvidenciaFoto) => Promise<void>;
  onPrintDossier: (indicacao: Indicacao) => void;
}

type ModalTab = 'dados' | 'fluxo' | 'evidencias';

export function IndicacaoFormModal({
  indicacao,
  allIndicacoes,
  vereadores,
  onClose,
  onSave,
  onCreateVereador,
  onUploadPhoto,
  onDeletePhoto,
  onPrintDossier,
}: IndicacaoFormModalProps) {
  const isEditing = Boolean(indicacao);
  const [activeTab, setActiveTab] = useState<ModalTab>('dados');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form state
  const [recordId] = useState<string>(
    () => indicacao?.id ?? `ind-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  );
  const [numeroProtocolo, setNumeroProtocolo] = useState(
    indicacao?.numeroProtocolo ?? generateNextProtocol(allIndicacoes)
  );
  const [vereadorId, setVereadorId] = useState(
    indicacao?.vereadorId ?? vereadores[0]?.id ?? ''
  );
  const [dataRecebimento, setDataRecebimento] = useState(
    indicacao?.dataRecebimento ?? getTodayISO()
  );
  const [tipoServico, setTipoServico] = useState<string>(
    indicacao?.tipoServico ?? 'Tapa-buraco'
  );
  const [assunto, setAssunto] = useState(indicacao?.assunto ?? '');
  const [bairro, setBairro] = useState(indicacao?.bairro ?? '');
  const [endereco, setEndereco] = useState(indicacao?.endereco ?? '');
  const [descricao, setDescricao] = useState(indicacao?.descricao ?? '');

  // Fluxo de Resposta e Execução
  const [status, setStatus] = useState<StatusIndicacao>(
    indicacao?.status ?? 'Pendente de Resposta'
  );
  const [numeroOficioResposta, setNumeroOficioResposta] = useState(
    indicacao?.numeroOficioResposta ?? ''
  );
  const [dataResposta, setDataResposta] = useState(indicacao?.dataResposta ?? '');
  const [teorResposta, setTeorResposta] = useState(indicacao?.teorResposta ?? '');
  const [dataExecucao, setDataExecucao] = useState(indicacao?.dataExecucao ?? '');
  const [equipeResponsavel, setEquipeResponsavel] = useState(
    indicacao?.equipeResponsavel ?? ''
  );
  const [observacoesTecnicas, setObservacoesTecnicas] = useState(
    indicacao?.observacoesTecnicas ?? ''
  );

  // Evidências
  const [fotosRecebidas, setFotosRecebidas] = useState<EvidenciaFoto[]>(
    indicacao?.fotosRecebidas ?? []
  );
  const [fotosExecutadas, setFotosExecutadas] = useState<EvidenciaFoto[]>(
    indicacao?.fotosExecutadas ?? []
  );
  const [uploadingCategory, setUploadingCategory] =
    useState<CategoriaFoto | null>(null);

  // Inline Quick Add Vereador
  const [showNewVereador, setShowNewVereador] = useState(false);
  const [novoVerNome, setNovoVerNome] = useState('');
  const [novoVerPartido, setNovoVerPartido] = useState('');
  const [savingVereador, setSavingVereador] = useState(false);

  // Lightbox state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const recebidasInputRef = useRef<HTMLInputElement | null>(null);
  const executadasInputRef = useRef<HTMLInputElement | null>(null);

  const allPhotos = [...fotosRecebidas, ...fotosExecutadas];

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxIndex === null) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [lightboxIndex, onClose]);

  const handleQuickStatusChange = (nextStatus: StatusIndicacao) => {
    setStatus(nextStatus);
    const today = getTodayISO();
    if (
      (nextStatus === 'Pendente de Execução' ||
        nextStatus === 'Em Execução' ||
        nextStatus === 'Concluída') &&
      !dataResposta
    ) {
      setDataResposta(today);
    }
    if (nextStatus === 'Concluída' && !dataExecucao) {
      setDataExecucao(today);
    }
  };

  const handleCreateInlineVereador = async () => {
    if (!novoVerNome.trim()) return;
    setSavingVereador(true);
    setErrorMsg(null);
    try {
      const created = await onCreateVereador({
        id: `ver-${Date.now()}`,
        nome: novoVerNome.trim(),
        partido: novoVerPartido.trim().toUpperCase() || 'S/P',
        ativo: true,
        criadoEm: new Date().toISOString(),
      });
      setVereadorId(created.id);
      setNovoVerNome('');
      setNovoVerPartido('');
      setShowNewVereador(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao cadastrar vereador.'
      );
    } finally {
      setSavingVereador(false);
    }
  };

  const handleFilesSelected = async (
    files: FileList | null,
    categoria: CategoriaFoto
  ) => {
    if (!files || files.length === 0) return;
    setUploadingCategory(categoria);
    setErrorMsg(null);

    try {
      const uploaded: EvidenciaFoto[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const photo = await onUploadPhoto(file, recordId, categoria);
        uploaded.push(photo);
      }
      if (categoria === 'recebida') {
        setFotosRecebidas((prev) => [...prev, ...uploaded]);
      } else {
        setFotosExecutadas((prev) => [...prev, ...uploaded]);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar as imagens selecionadas.'
      );
    } finally {
      setUploadingCategory(null);
      if (recebidasInputRef.current) recebidasInputRef.current.value = '';
      if (executadasInputRef.current) executadasInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = async (foto: EvidenciaFoto) => {
    await onDeletePhoto(foto);
    if (foto.categoria === 'recebida') {
      setFotosRecebidas((prev) => prev.filter((f) => f.id !== foto.id));
    } else {
      setFotosExecutadas((prev) => prev.filter((f) => f.id !== foto.id));
    }
  };

  const handleUpdateCaption = (
    id: string,
    categoria: CategoriaFoto,
    legenda: string
  ) => {
    if (categoria === 'recebida') {
      setFotosRecebidas((prev) =>
        prev.map((f) => (f.id === id ? { ...f, legenda } : f))
      );
    } else {
      setFotosExecutadas((prev) =>
        prev.map((f) => (f.id === id ? { ...f, legenda } : f))
      );
    }
  };

  const buildPayload = (): Indicacao => {
    const selectedVereador = vereadores.find((v) => v.id === vereadorId);
    const now = new Date().toISOString();
    return {
      id: recordId,
      numeroProtocolo: numeroProtocolo.trim(),
      vereadorId,
      vereadorNome:
        selectedVereador?.nome ?? indicacao?.vereadorNome ?? 'Vereador não informado',
      dataRecebimento,
      tipoServico,
      assunto: assunto.trim(),
      bairro: bairro.trim(),
      endereco: endereco.trim(),
      descricao: descricao.trim(),
      status,
      numeroOficioResposta: numeroOficioResposta.trim() || undefined,
      dataResposta: dataResposta || undefined,
      teorResposta: teorResposta.trim() || undefined,
      dataExecucao: dataExecucao || undefined,
      equipeResponsavel: equipeResponsavel.trim() || undefined,
      observacoesTecnicas: observacoesTecnicas.trim() || undefined,
      fotosRecebidas,
      fotosExecutadas,
      criadoEm: indicacao?.criadoEm ?? now,
      atualizadoEm: now,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!numeroProtocolo.trim()) {
      setErrorMsg('Informe o número da indicação ou protocolo.');
      setActiveTab('dados');
      return;
    }
    if (!vereadorId) {
      setErrorMsg('Selecione ou cadastre o vereador solicitante.');
      setActiveTab('dados');
      return;
    }
    if (!assunto.trim()) {
      setErrorMsg('Informe o assunto resumido da indicação.');
      setActiveTab('dados');
      return;
    }
    if (!bairro.trim() || !endereco.trim()) {
      setErrorMsg('Informe o bairro e o endereço do local solicitado.');
      setActiveTab('dados');
      return;
    }

    setSaving(true);
    try {
      await onSave(buildPayload());
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Erro ao salvar a indicação. Tente novamente.'
      );
    } finally {
      setSaving(false);
    }
  };

  const openLightboxForPhoto = (fotoId: string) => {
    const idx = allPhotos.findIndex((f) => f.id === fotoId);
    if (idx >= 0) setLightboxIndex(idx);
  };

  return (
    <>
      <div
        className="no-print fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label={
          isEditing
            ? `Editar indicação ${numeroProtocolo}`
            : 'Nova Indicação Legislativa'
        }
      >
        <div className="flex h-full w-full max-w-4xl flex-col bg-white shadow-2xl sm:max-h-[92vh] sm:rounded-xl sm:border sm:border-slate-200">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {isEditing ? numeroProtocolo : 'Nova Indicação Legislativa'}
                </h2>
                <StatusBadge status={status} />
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {isEditing
                  ? `${tipoServico} · ${bairro || 'Sem bairro'}`
                  : 'Preencha os dados do protocolo, andamento e evidências fotográficas.'}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900"
              aria-label="Fechar janela"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50/70 px-5 sm:px-6">
            <button
              type="button"
              onClick={() => setActiveTab('dados')}
              className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'dados'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>1. Dados da Indicação</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('fluxo')}
              className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'fluxo'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>2. Resposta e Execução</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('evidencias')}
              className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'evidencias'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>
                3. Galeria de Evidências (
                <span className="font-mono tabular-nums">
                  {allPhotos.length}
                </span>
                )
              </span>
            </button>
          </div>

          {/* Form Content */}
          <form
            id="indicacao-form"
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto px-5 py-5 sm:px-6"
          >
            {errorMsg && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {errorMsg}
              </div>
            )}

            {/* TAB 1: DADOS */}
            {activeTab === 'dados' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="campo-protocolo"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Número da Indicação / Protocolo *
                    </label>
                    <input
                      id="campo-protocolo"
                      type="text"
                      required
                      value={numeroProtocolo}
                      onChange={(e) => setNumeroProtocolo(e.target.value)}
                      placeholder="Ex: IND 042/2026"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="campo-data-recebimento"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Data do Recebimento *
                    </label>
                    <input
                      id="campo-data-recebimento"
                      type="date"
                      required
                      value={dataRecebimento}
                      onChange={(e) => setDataRecebimento(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="campo-tipo-servico"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Tipo de Serviço *
                    </label>
                    <select
                      id="campo-tipo-servico"
                      value={tipoServico}
                      onChange={(e) => setTipoServico(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    >
                      {TIPOS_SERVICO.map((tipo) => (
                        <option key={tipo} value={tipo}>
                          {tipo}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Vereador selector + Inline quick register */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="campo-vereador"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Vereador Solicitante *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowNewVereador((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>
                        {showNewVereador
                          ? 'Cancelar novo cadastro'
                          : 'Cadastrar novo vereador'}
                      </span>
                    </button>
                  </div>

                  {!showNewVereador ? (
                    <select
                      id="campo-vereador"
                      required
                      value={vereadorId}
                      onChange={(e) => setVereadorId(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    >
                      <option value="">Selecione o vereador...</option>
                      {vereadores.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.nome} ({v.partido})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <p className="text-xs font-semibold text-slate-800">
                        Cadastro rápido de vereador
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                        <input
                          type="text"
                          value={novoVerNome}
                          onChange={(e) => setNovoVerNome(e.target.value)}
                          placeholder="Nome parlamentar (ex: Ver. João Souza)"
                          className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 sm:col-span-7 focus:border-slate-900 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={novoVerPartido}
                          onChange={(e) => setNovoVerPartido(e.target.value)}
                          placeholder="Partido (ex: PSD)"
                          className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 sm:col-span-3 focus:border-slate-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingVereador || !novoVerNome.trim()}
                          onClick={handleCreateInlineVereador}
                          className="inline-flex h-9 items-center justify-center gap-1 rounded-md bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 sm:col-span-2"
                        >
                          {savingVereador ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          <span>Salvar</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="campo-assunto"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Assunto / Título da Demanda *
                  </label>
                  <input
                    id="campo-assunto"
                    type="text"
                    required
                    value={assunto}
                    onChange={(e) => setAssunto(e.target.value)}
                    placeholder="Ex: Recuperação asfáltica em trecho crítico próximo ao ponto de ônibus"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="campo-bairro"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Bairro / Localidade *
                    </label>
                    <input
                      id="campo-bairro"
                      type="text"
                      required
                      value={bairro}
                      onChange={(e) => setBairro(e.target.value)}
                      placeholder="Ex: Jardim Bela Vista"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-7">
                    <label
                      htmlFor="campo-endereco"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Endereço Completo / Referência *
                    </label>
                    <input
                      id="campo-endereco"
                      type="text"
                      required
                      value={endereco}
                      onChange={(e) => setEndereco(e.target.value)}
                      placeholder="Rua, número aproximado, esquina ou quilometragem"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="campo-descricao"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Descrição Detalhada do Pedido
                  </label>
                  <textarea
                    id="campo-descricao"
                    rows={4}
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Descreva o teor da indicação recebida da Câmara Municipal, urgência e contexto relatado..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* TAB 2: RESPOSTA E EXECUÇÃO */}
            {activeTab === 'fluxo' && (
              <div className="space-y-6">
                {/* Quick Status Buttons */}
                <div>
                  <p className="text-xs font-medium text-slate-700">
                    Atualização Rápida de Status
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {STATUS_LIST.map((st) => {
                      const active = status === st;
                      const cfg = STATUS_CONFIG[st];
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleQuickStatusChange(st)}
                          className={`flex h-10 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                            active
                              ? cfg.activeButtonClass
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Resposta Oficial à Câmara */}
                <div className="border-t border-slate-200 pt-5">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Resposta Oficial à Câmara Municipal
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="campo-oficio"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Número do Ofício de Resposta
                      </label>
                      <input
                        id="campo-oficio"
                        type="text"
                        value={numeroOficioResposta}
                        onChange={(e) => setNumeroOficioResposta(e.target.value)}
                        placeholder="Ex: OF/SEINFRA 305/2026"
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="campo-data-resposta"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Data da Resposta Oficial
                      </label>
                      <input
                        id="campo-data-resposta"
                        type="date"
                        value={dataResposta}
                        onChange={(e) => setDataResposta(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="mt-4">
                    <label
                      htmlFor="campo-teor-resposta"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Teor da Resposta / Ofício Enviado
                    </label>
                    <textarea
                      id="campo-teor-resposta"
                      rows={3}
                      value={teorResposta}
                      onChange={(e) => setTeorResposta(e.target.value)}
                      placeholder="Registre o encaminhamento oficial informado ao vereador (vistoria, previsão de cronograma ou justificativa técnica)..."
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Execução do Serviço */}
                <div className="border-t border-slate-200 pt-5">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Execução do Serviço em Campo
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="campo-data-execucao"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Data da Execução / Conclusão
                      </label>
                      <input
                        id="campo-data-execucao"
                        type="date"
                        value={dataExecucao}
                        onChange={(e) => setDataExecucao(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="campo-equipe"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Equipe / Responsável Técnico
                      </label>
                      <input
                        id="campo-equipe"
                        type="text"
                        value={equipeResponsavel}
                        onChange={(e) => setEquipeResponsavel(e.target.value)}
                        placeholder="Ex: Equipe de Pavimentação 01"
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="mt-4">
                    <label
                      htmlFor="campo-obs-tecnicas"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Observações Técnicas da Equipe
                    </label>
                    <textarea
                      id="campo-obs-tecnicas"
                      rows={3}
                      value={observacoesTecnicas}
                      onChange={(e) => setObservacoesTecnicas(e.target.value)}
                      placeholder="Materiais utilizados, metragem executada, maquinário empregado ou pendências observadas no local..."
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: GALERIA DE EVIDÊNCIAS */}
            {activeTab === 'evidencias' && (
              <div className="space-y-8">
                {/* Fotos Recebidas (Antes) */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        Fotos da Indicação Recebida (Antes / Documento)
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Anexe foto do ofício recebido da Câmara e registros do
                        local antes do serviço.
                      </p>
                    </div>
                    <div>
                      <input
                        ref={recebidasInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) =>
                          handleFilesSelected(e.target.files, 'recebida')
                        }
                      />
                      <button
                        type="button"
                        disabled={uploadingCategory !== null}
                        onClick={() => recebidasInputRef.current?.click()}
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                      >
                        {uploadingCategory === 'recebida' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        <span>Adicionar fotos (Antes)</span>
                      </button>
                    </div>
                  </div>

                  {fotosRecebidas.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => recebidasInputRef.current?.click()}
                      className="mt-3 flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center transition-colors hover:border-slate-400 hover:bg-slate-50"
                    >
                      <Camera className="h-6 w-6 text-slate-400" />
                      <span className="mt-2 text-xs font-medium text-slate-700">
                        Clique para selecionar imagens do documento ou do local
                        antes do serviço
                      </span>
                      <span className="mt-0.5 text-xs text-slate-400">
                        Suporta múltiplos arquivos JPG, PNG ou WEBP
                      </span>
                    </button>
                  ) : (
                    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {fotosRecebidas.map((foto) => (
                        <div
                          key={foto.id}
                          className="overflow-hidden rounded-lg border border-slate-200 bg-white"
                        >
                          <div className="group relative aspect-[4/3] bg-slate-100">
                            {foto.url ? (
                              <img
                                src={foto.url}
                                alt={foto.legenda || foto.nomeArquivo}
                                referrerPolicy="no-referrer"
                                onClick={() => openLightboxForPhoto(foto.id)}
                                className="h-full w-full cursor-pointer object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-400">
                                <ImageOff className="h-6 w-6" />
                              </div>
                            )}
                            <div className="absolute top-2 right-2 flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openLightboxForPhoto(foto.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-900/75 text-white transition-colors hover:bg-slate-900"
                                title="Ampliar foto"
                                aria-label="Ampliar foto"
                              >
                                <Maximize2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemovePhoto(foto)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-red-600/85 text-white transition-colors hover:bg-red-700"
                                title="Remover foto"
                                aria-label="Remover foto"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="p-2.5">
                            <input
                              type="text"
                              value={foto.legenda}
                              onChange={(e) =>
                                handleUpdateCaption(
                                  foto.id,
                                  'recebida',
                                  e.target.value
                                )
                              }
                              placeholder="Legenda da imagem..."
                              className="w-full rounded border border-transparent px-1.5 py-1 text-xs text-slate-700 hover:border-slate-200 focus:border-slate-400 focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Fotos Executadas (Depois) */}
                <div className="border-t border-slate-200 pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        Fotos do Serviço Executado (Depois / Comprovação)
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Anexe imagens que comprovam a execução e a conclusão do
                        atendimento.
                      </p>
                    </div>
                    <div>
                      <input
                        ref={executadasInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) =>
                          handleFilesSelected(e.target.files, 'executada')
                        }
                      />
                      <button
                        type="button"
                        disabled={uploadingCategory !== null}
                        onClick={() => executadasInputRef.current?.click()}
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                      >
                        {uploadingCategory === 'executada' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        <span>Adicionar fotos (Depois)</span>
                      </button>
                    </div>
                  </div>

                  {fotosExecutadas.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => executadasInputRef.current?.click()}
                      className="mt-3 flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center transition-colors hover:border-slate-400 hover:bg-slate-50"
                    >
                      <Camera className="h-6 w-6 text-slate-400" />
                      <span className="mt-2 text-xs font-medium text-slate-700">
                        Clique para anexar comprovação fotográfica do serviço
                        executado
                      </span>
                      <span className="mt-0.5 text-xs text-slate-400">
                        As fotos aparecem lado a lado no dossiê de impressão
                      </span>
                    </button>
                  ) : (
                    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {fotosExecutadas.map((foto) => (
                        <div
                          key={foto.id}
                          className="overflow-hidden rounded-lg border border-slate-200 bg-white"
                        >
                          <div className="group relative aspect-[4/3] bg-slate-100">
                            {foto.url ? (
                              <img
                                src={foto.url}
                                alt={foto.legenda || foto.nomeArquivo}
                                referrerPolicy="no-referrer"
                                onClick={() => openLightboxForPhoto(foto.id)}
                                className="h-full w-full cursor-pointer object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-400">
                                <ImageOff className="h-6 w-6" />
                              </div>
                            )}
                            <div className="absolute top-2 right-2 flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openLightboxForPhoto(foto.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-900/75 text-white transition-colors hover:bg-slate-900"
                                title="Ampliar foto"
                                aria-label="Ampliar foto"
                              >
                                <Maximize2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemovePhoto(foto)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-red-600/85 text-white transition-colors hover:bg-red-700"
                                title="Remover foto"
                                aria-label="Remover foto"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="p-2.5">
                            <input
                              type="text"
                              value={foto.legenda}
                              onChange={(e) =>
                                handleUpdateCaption(
                                  foto.id,
                                  'executada',
                                  e.target.value
                                )
                              }
                              placeholder="Legenda da imagem..."
                              className="w-full rounded border border-transparent px-1.5 py-1 text-xs text-slate-700 hover:border-slate-200 focus:border-slate-400 focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </form>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 sm:rounded-b-xl sm:px-6">
            <div>
              {isEditing && (
                <button
                  type="button"
                  onClick={() => onPrintDossier(buildPayload())}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 whitespace-nowrap"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimir Dossiê</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="indicacao-form"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isEditing ? 'Salvar Alterações' : 'Registrar Indicação'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {lightboxIndex !== null && (
        <ImageLightbox
          photos={allPhotos}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={setLightboxIndex}
        />
      )}
    </>
  );
}
