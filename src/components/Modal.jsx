import React, { useEffect } from 'react';
import { Icon } from './Controls.jsx';

export function Modal({ children, onClose, className = '', label }) {
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className={'modal paper ' + className}
        role="dialog"
        aria-modal="true"
        aria-label={label}
      >
        <button className="round modal-close" aria-label="Закрыть" onClick={onClose}>
          <Icon name="close" />
        </button>
        {children}
      </section>
    </div>
  );
}
