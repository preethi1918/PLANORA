import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const TONE_STYLES = {
  success: {
    bg: 'bg-[#ecfdf3]',
    border: 'border-[#abefc6]',
    text: 'text-[#067647]',
    Icon: CheckCircle2,
  },
  error: {
    bg: 'bg-[#fef3f2]',
    border: 'border-[#fecdca]',
    text: 'text-[#b42318]',
    Icon: AlertCircle,
  },
  warning: {
    bg: 'bg-[#fffaeb]',
    border: 'border-[#fedf89]',
    text: 'text-[#b54708]',
    Icon: AlertCircle,
  },
  info: {
    bg: 'bg-[#f0f9ff]',
    border: 'border-[#b9e6fe]',
    text: 'text-[#026aa2]',
    Icon: Info,
  },
};

export default function Alert({ tone = 'info', title, message, onClose, className = '' }) {
  if (!message && !title) return null;
  const { bg, border, text, Icon } = TONE_STYLES[tone] || TONE_STYLES.info;

  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 rounded-[10px] border px-4 py-3 text-sm ${bg} ${border} ${text} ${className}`.trim()}
    >
      <div className="flex items-start gap-2.5">
        <Icon size={18} className="mt-0.5 shrink-0" />
        <div>
          {title && <p className="font-semibold text-current">{title}</p>}
          {message && <p className="text-current opacity-95">{message}</p>}
        </div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss message"
          className="rounded p-1 hover:bg-black/5"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
