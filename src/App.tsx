import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { DashboardView } from './components/dashboard/DashboardView';
import { IndicacaoFormModal } from './components/indicacoes/IndicacaoFormModal';
import { IndicacoesListView } from './components/indicacoes/IndicacoesListView';
import { Sidebar } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { ExportarView } from './components/relatorios/ExportarView';
import { PrintDossierModal } from './components/relatorios/PrintDossierModal';
import { VereadoresView } from './components/vereadores/VereadoresView';
import { dataRepository } from './services/dataRepository';
import type {
  ActiveNavSection,
  CategoriaFoto,
  EvidenciaFoto,
  FiltrosIndicacao,
  Indicacao,
  StatusIndicacao,
  Vereador,
} from './types/indicacao';

const DEFAULT_FILTROS: FiltrosIndicacao = {
  busca: '',
  vereadorId: '',
  status: 'Todos',
  dataInicio: '',
  dataFim: '',
};

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveNavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [indicacoes, setIndicacoes] = useState<Indicacao[]>([]);
  const [vereadores, setVereadores] = useState<Vereador[]>([]);
  const [loading, setLoading] = useState(true);

  const [filtros, setFiltros] = useState<FiltrosIndicacao>(DEFAULT_FILTROS);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIndicacao, setEditingIndicacao] = useState<Indicacao | null>(null);
  const [printDossierIndicacao, setPrintDossierIndicacao] =
    useState<Indicacao | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [loadedIndicacoes, loadedVereadores] = await Promise.all([
        dataRepository.listIndicacoes(),
        dataRepository.listVereadores(),
      ]);
      setIndicacoes(loadedIndicacoes);
      setVereadores(loadedVereadores);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'Erro ao carregar os dados do sistema.'
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pendentesCount = useMemo(
    () =>
      indicacoes.filter(
        (i) =>
          i.status === 'Pendente de Resposta' ||
          i.status === 'Pendente de Execução'
      ).length,
    [indicacoes]
  );

  const handleOpenNewIndicacao = () => {
    setEditingIndicacao(null);
    setModalOpen(true);
  };

  const handleOpenEditIndicacao = (indicacao: Indicacao) => {
    setEditingIndicacao(indicacao);
    setModalOpen(true);
  };

  const handleSaveIndicacao = async (payload: Indicacao) => {
    const saved = await dataRepository.saveIndicacao(payload);
    setIndicacoes((prev) => {
      const exists = prev.some((i) => i.id === saved.id);
      const next = exists
        ? prev.map((i) => (i.id === saved.id ? saved : i))
        : [saved, ...prev];
      return next.sort((a, b) =>
        b.dataRecebimento.localeCompare(a.dataRecebimento)
      );
    });
    showToast(
      'success',
      `Indicação ${saved.numeroProtocolo} salva com sucesso.`
    );
  };

  const handleDeleteIndicacao = async (id: string) => {
    await dataRepository.deleteIndicacao(id);
    setIndicacoes((prev) => prev.filter((i) => i.id !== id));
    showToast('success', 'Indicação removida.');
  };

  const handleSaveVereador = async (vereador: Vereador): Promise<Vereador> => {
    const saved = await dataRepository.saveVereador(vereador);
    setVereadores((prev) => {
      const exists = prev.some((v) => v.id === saved.id);
      const next = exists
        ? prev.map((v) => (v.id === saved.id ? saved : v))
        : [...prev, saved];
      return next.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    });

    // Sync councilor display name on existing indications if renamed
    setIndicacoes((prev) =>
      prev.map((ind) =>
        ind.vereadorId === saved.id
          ? { ...ind, vereadorNome: saved.nome }
          : ind
      )
    );

    showToast('success', `Cadastro de ${saved.nome} salvo.`);
    return saved;
  };

  const handleDeleteVereador = async (id: string) => {
    await dataRepository.deleteVereador(id);
    setVereadores((prev) => prev.filter((v) => v.id !== id));
    showToast('success', 'Vereador removido do cadastro.');
  };

  const handleUploadPhoto = async (
    file: File,
    indicacaoId: string,
    categoria: CategoriaFoto
  ): Promise<EvidenciaFoto> => {
    return dataRepository.uploadEvidencia(file, indicacaoId, categoria);
  };

  const handleDeletePhoto = async (foto: EvidenciaFoto) => {
    await dataRepository.deleteEvidencia(foto);
  };

  const handleFilterByStatusFromDashboard = (
    status: StatusIndicacao | 'Todos'
  ) => {
    setFiltros({ ...DEFAULT_FILTROS, status });
    setActiveSection('indicacoes');
  };

  const handleFilterByVereador = (vereadorId: string) => {
    setFiltros({ ...DEFAULT_FILTROS, vereadorId });
    setActiveSection('indicacoes');
  };

  const handleResetDemoData = async () => {
    if (!dataRepository.resetDemoData) return;
    const restored = await dataRepository.resetDemoData();
    setIndicacoes(restored.indicacoes);
    setVereadores(restored.vereadores);
    setFiltros(DEFAULT_FILTROS);
    showToast('success', 'Dados de demonstração restaurados.');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className={`flex min-h-screen ${printDossierIndicacao ? 'print:hidden' : ''}`}>
        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          totalIndicacoes={indicacoes.length}
          pendentesCount={pendentesCount}
          totalVereadores={vereadores.length}
          driver={dataRepository.driver}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopHeader
            activeSection={activeSection}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onNewIndicacao={handleOpenNewIndicacao}
          />

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1360px]">
              {loading ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[1, 2, 3, 4].map((idx) => (
                      <div
                        key={idx}
                        className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                      />
                    ))}
                  </div>
                  <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
                </div>
              ) : (
                <>
                  {activeSection === 'dashboard' && (
                    <DashboardView
                      indicacoes={indicacoes}
                      vereadores={vereadores}
                      onFilterByStatus={handleFilterByStatusFromDashboard}
                      onFilterByVereador={handleFilterByVereador}
                      onOpenIndicacao={handleOpenEditIndicacao}
                      onNewIndicacao={handleOpenNewIndicacao}
                    />
                  )}

                  {activeSection === 'indicacoes' && (
                    <IndicacoesListView
                      indicacoes={indicacoes}
                      vereadores={vereadores}
                      filtros={filtros}
                      onChangeFiltros={setFiltros}
                      onResetFiltros={() => setFiltros(DEFAULT_FILTROS)}
                      onOpenIndicacao={handleOpenEditIndicacao}
                      onPrintIndicacao={setPrintDossierIndicacao}
                      onDeleteIndicacao={handleDeleteIndicacao}
                      onNewIndicacao={handleOpenNewIndicacao}
                    />
                  )}

                  {activeSection === 'vereadores' && (
                    <VereadoresView
                      vereadores={vereadores}
                      indicacoes={indicacoes}
                      onSaveVereador={handleSaveVereador}
                      onDeleteVereador={handleDeleteVereador}
                      onViewIndicacoesByVereador={handleFilterByVereador}
                    />
                  )}

                  {activeSection === 'exportar' && (
                    <ExportarView
                      indicacoes={indicacoes}
                      vereadores={vereadores}
                      driver={dataRepository.driver}
                      onPrintDossier={setPrintDossierIndicacao}
                      onResetDemoData={
                        dataRepository.resetDemoData
                          ? handleResetDemoData
                          : undefined
                      }
                    />
                  )}
                </>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <IndicacaoFormModal
          indicacao={editingIndicacao}
          allIndicacoes={indicacoes}
          vereadores={vereadores}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveIndicacao}
          onCreateVereador={handleSaveVereador}
          onUploadPhoto={handleUploadPhoto}
          onDeletePhoto={handleDeletePhoto}
          onPrintDossier={(item) => setPrintDossierIndicacao(item)}
        />
      )}

      {/* Printable Dossier Modal */}
      {printDossierIndicacao && (
        <PrintDossierModal
          indicacao={printDossierIndicacao}
          onClose={() => setPrintDossierIndicacao(null)}
        />
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed right-4 bottom-4 z-50 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-xs font-medium shadow-lg sm:right-6 sm:bottom-6 ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-white text-slate-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
