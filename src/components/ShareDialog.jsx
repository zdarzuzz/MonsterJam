import React from 'react';
import { Modal } from './Modal.jsx';

export function ShareDialog({ closeModal, shareUrl }) {
  return (
    <Modal onClose={closeModal} label="Поделиться" className="settings-modal">
      <h2>Поделиться композицией</h2>
      <p>Скопируй ссылку — она содержит настройки твоей поляны.</p>
      <textarea value={shareUrl} readOnly onFocus={(e) => e.target.select()} />
    </Modal>
  );
}
