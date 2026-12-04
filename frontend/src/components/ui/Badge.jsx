const VARIANT_MAP = {
  ACTIVE: 'success',
  SUCCESS: 'success',
  CAPTURED: 'success',
  PAID: 'success',
  ISSUED: 'success',
  POPULAR: 'lime',
  PENDING: 'warning',
  CREATED: 'warning',
  PAST_DUE: 'warning',
  REFUNDED: 'info',
  CANCELLED: 'danger',
  FAILED: 'danger',
  SUSPENDED: 'danger',
  EXPIRED: 'neutral',
  VOID: 'neutral',
  STARTER: 'neutral',
  ADMIN: 'info',
  USER: 'neutral',
};

export default function Badge({ status, variant, children, className = '' }) {
  const resolvedVariant = variant || VARIANT_MAP[String(status || '').toUpperCase()] || 'neutral';
  return (
    <span className={`status-badge status-badge--${resolvedVariant} ${className}`.trim()}>
      {children || status}
    </span>
  );
}
