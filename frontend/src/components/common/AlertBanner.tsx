import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

interface AlertBannerProps {
  type?: 'error' | 'success' | 'info';
  message: string;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ type = 'info', message }) => {
  const styles = {
    error: 'bg-red-50 border-red-200 text-red-800',
    success: 'bg-soft-sage/70 border-deep-sage/20 text-deep-sage',
    info: 'bg-warm-cream/80 border-warm-rose/40 text-deep-sage',
  };

  const Icon = type === 'error' ? AlertCircle : type === 'success' ? CheckCircle2 : Info;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${styles[type]}`}
    >
      <Icon className="h-4 w-4 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
};
