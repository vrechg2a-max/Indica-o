import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Edit3,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { Indicacao, Vereador } from '../../types/indicacao';

interface VereadoresViewProps {
  vereadores: Vereador[];
  indicacoes: Indicacao[];
  onSaveVereador: (vereador: Vereador) => Promise<Vereador>;
  onDeleteVereador: (id: string) => Promise<void>;
  onViewIndicacoesByVereador: (vereadorId: string) => void;
}

export function VereadoresView({
  vereadores,
  indicacoes,
  onSaveVereador,
  onDeleteVereador,
  onViewIndicacoesByVereador,
}: VereadoresViewProps) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Vereador | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form fields
  const [nome, setNome] = useState('');
  const [partido, setPartido] = useState('');
  const [gabinete, setGabinete] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);

  const openNewForm = () => {
    setEditing(null);
    setNome('');
    setPartido('');
    setGabinete('');
    setTelefone('');
    setEmail('');
    setShowForm(true);
  };

  const openEditForm = (v: Vereador) => {
    setEditing(v);
    setNome(v.nome);
    setPartido(v.partido);
    setGabinete(v.gabinete ?? '');
    setTelefone(v.telefone ?? '');
    setEmail(v.email ?? '');
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;
    setSaving(true);
    try {
      await onSaveVereador({
        id: editing?.id ?? `ver-${Date.now()}`,
        nome: nome.trim(),
        partido: partido.trim().toUpperCase() || 'S/P',
        gabinete: gabinete.trim() || undefined,
        telefone: telefone.trim() || undefined,
        email: email.trim() || undefined,
        ativo: true,
        criadoEm: editing?.criadoEm ?? new Date().toISOString(),
      });
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const statsByVereador = useMemo(() => {
    const map = new Map<
      string,
      { total: number; pendentes: number; emExecucao: number; concluidas: number }
    >();
    for (const ind of indicacoes) {
      const current = map.get(ind.vereadorId) ?? {
        total: 0,
        pendentes: 0,
        emExecucao: 0,
        concluidas: 0,
      };
      current.total += 1;
      if (
        ind.status === 'Pendente de Resposta' ||
        ind.status === 'Pendente de Execução'
      ) {
        current.pendentes += 1;
      } else if (ind.status === 'Em Execução') {
        current.emExecucao += 1;
      } else if (ind.status === 'Concluída') {
        current.concluidas += 1;
      }
      map.set(ind.vereadorId, current);
    }
    return map;
  }, [indicacoes]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return vereadores;
    return vereadores.filter((v) =>
      `${v.nome} ${v.partido} ${v.gabinete ?? ''} ${v.email ?? ''}`
        .toLowerCase()
        .includes(term)
    );
  }, [vereadores, search]);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar vereador por nome, partido ou gabinete..."
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Cadastrar Vereador</span>
        </button>
      </div>

      {/* Inline Create / Edit Panel */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-300 bg-white p-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              {editing ? 'Editar Dados do Vereador' : 'Novo Vereador'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Fechar formulário"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-slate-700">
                Nome Parlamentar *
              </label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Ver. Ricardo Nogueira"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Partido *
              </label>
              <input
                type="text"
                required
                value={partido}
                onChange={(e) => setPartido(e.target.value)}
                placeholder="Ex: PSD"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm uppercase text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-slate-700">
                Gabinete
              </label>
              <input
                type="text"
                value={gabinete}
                onChange={(e) => setGabinete(e.target.value)}
                placeholder="Ex: Gabinete 04 — 1º Andar"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-700">
                Telefone / WhatsApp
              </label>
              <input
                type="text"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="(14) 99999-0000"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-8">
              <label className="block text-xs font-medium text-slate-700">
                E-mail do Gabinete
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="gabinete.nome@camara.gov.br"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {editing ? 'Salvar Alterações' : 'Salvar Vereador'}
            </button>
          </div>
        </form>
      )}

      {/* Directory Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <UserCheck className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-900">
            Nenhum vereador encontrado
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Ajuste o termo de busca ou cadastre um novo parlamentar.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((v) => {
            const st = statsByVereador.get(v.id) ?? {
              total: 0,
              pendentes: 0,
              emExecucao: 0,
              concluidas: 0,
            };
            const taxa =
              st.total > 0 ? Math.round((st.concluidas / st.total) * 100) : 0;
            const isConfirming = confirmDeleteId === v.id;

            return (
              <article
                key={v.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-semibold text-slate-900">
                        {v.nome}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {v.partido}
                        {v.gabinete ? ` · ${v.gabinete}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(v)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                        title="Editar vereador"
                        aria-label={`Editar ${v.nome}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(v.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        title="Remover vereador"
                        aria-label={`Remover ${v.nome}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {(v.telefone || v.email) && (
                    <div className="mt-3 space-y-1 text-xs text-slate-600">
                      {v.telefone && (
                        <p className="flex items-center gap-2 font-mono">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          <span>{v.telefone}</span>
                        </p>
                      )}
                      {v.email && (
                        <p className="flex items-center gap-2 truncate">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{v.email}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {/* Metrics Row */}
                  <div className="mt-4 grid grid-cols-3 divide-x divide-slate-100 border-y border-slate-100 py-3 text-center">
                    <div>
                      <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                        {st.total}
                      </p>
                      <p className="text-xs text-slate-500">Total</p>
                    </div>
                    <div>
                      <p className="font-mono text-lg font-semibold text-amber-700 tabular-nums">
                        {st.pendentes}
                      </p>
                      <p className="text-xs text-slate-500">Pendentes</p>
                    </div>
                    <div>
                      <p className="font-mono text-lg font-semibold text-emerald-700 tabular-nums">
                        {taxa}%
                      </p>
                      <p className="text-xs text-slate-500">Concluídas</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  {isConfirming ? (
                    <div className="space-y-2">
                      <p className="text-xs text-red-700">
                        {st.total > 0
                          ? `Este vereador possui ${st.total} indicação(ões). Remover mesmo assim?`
                          : 'Confirmar remoção do cadastro?'}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteVereador(v.id);
                            setConfirmDeleteId(null);
                          }}
                          className="flex-1 rounded-md bg-red-600 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                        >
                          Remover
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onViewIndicacoesByVereador(v.id)}
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
                    >
                      <span>Ver indicações do vereador</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
