import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, X } from 'lucide-react';
import type { EvidenciaFoto } from '../../types/indicacao';
import { formatDateBR } from '../../utils/formatters';

interface ImageLightboxProps {
  photos: EvidenciaFoto[];
  currentIndex: number;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export function ImageLightbox({
  photos,
  currentIndex,
  onClose,
  onChangeIndex,
}: ImageLightboxProps) {
  const current = photos[currentIndex];

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft' && photos.length > 1) {
        onChangeIndex((currentIndex - 1 + photos.length) % photos.length);
      } else if (event.key === 'ArrowRight' && photos.length > 1) {
        onChangeIndex((currentIndex + 1) % photos.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, photos.length, onClose, onChangeIndex]);

  if (!current) return null;

  const categoryLabel =
    current.categoria === 'recebida'
      ? 'Indicação Recebida (Antes)'
      : 'Serviço Executado (Depois)';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/92 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Visualização ampliada de evidência fotográfica"
    >
      <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">
            {current.legenda || current.nomeArquivo}
          </p>
          <p className="text-xs text-slate-400">
            {categoryLabel} · {formatDateBR(current.adicionadaEm)} · Foto{' '}
            <span className="font-mono tabular-nums">
              {currentIndex + 1}/{photos.length}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700 text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          aria-label="Fechar visualização ampliada"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-8"
        onClick={onClose}
      >
        {photos.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((currentIndex - 1 + photos.length) % photos.length);
            }}
            className="absolute left-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 text-white transition-colors hover:bg-slate-800 sm:left-6"
            aria-label="Foto anterior"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div
          className="flex max-h-full max-w-5xl items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          {current.url ? (
            <img
              src={current.url}
              alt={current.legenda || current.nomeArquivo}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] max-w-full rounded-lg border border-slate-800 object-contain shadow-2xl"
            />
          ) : (
            <div className="flex h-64 w-96 flex-col items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-400">
              <ImageOff className="h-8 w-8" />
              <span className="text-sm">Imagem indisponível</span>
            </div>
          )}
        </div>

        {photos.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((currentIndex + 1) % photos.length);
            }}
            className="absolute right-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 text-white transition-colors hover:bg-slate-800 sm:right-6"
            aria-label="Próxima foto"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
