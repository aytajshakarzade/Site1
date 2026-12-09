"use client";
import { Modal } from "./Modal";
import { Button } from "./Button";

export function ConfirmDialog({ open, onClose, onConfirm, title, text, confirmLabel, cancelLabel, closeLabel, loading, danger = true }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; text: string; confirmLabel: string; cancelLabel: string; closeLabel: string; loading?: boolean; danger?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} closeLabel={closeLabel} size="sm"
      footer={<div className="flex justify-between gap-3"><Button variant="ghost" onClick={onClose}>{cancelLabel}</Button><Button variant={danger ? "danger" : "dark"} loading={loading} onClick={onConfirm}>{confirmLabel}</Button></div>}>
      <p className="p-6 text-[15px] text-ink-muted">{text}</p>
    </Modal>
  );
}
