import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export function CopyIdButton({ value, label }) {
  const { pushToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      pushToast('Copied ID to clipboard.', 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      pushToast('Unable to copy automatically.', 'error');
    }
  };

  return (
    <button type="button" className="copy-chip" onClick={handleCopy} title="Copy ID">
      {copied ? <Check size={12} style={{ color: 'var(--accent-primary)' }} /> : <Copy size={12} />}
      <span>{label || value}</span>
    </button>
  );
}
