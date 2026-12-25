'use client';
import { useEffect } from 'react';

const success = ['Saved', 'Deleted', 'Added', 'Published', 'Submitted', 'Draft saved'];

export default function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;
  return (
    <div role="status" className={`toast ${success.includes(message) || message.includes('rows filled') ? 'ok' : 'error'}`} onClick={onClose}>
      {message}
    </div>
  );
}
