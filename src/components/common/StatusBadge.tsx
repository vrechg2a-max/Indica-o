import type { StatusIndicacao } from '../../types/indicacao';
import { STATUS_CONFIG } from '../../utils/formatters';

interface StatusBadgeProps {
  status: StatusIndicacao;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ${cfg.badgeClass}`}
    >
      {compact ? cfg.shortLabel : cfg.label}
    </span>
  );
}
