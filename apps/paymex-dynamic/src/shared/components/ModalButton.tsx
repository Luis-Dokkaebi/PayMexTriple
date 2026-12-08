"use client";

import { useState, type ReactNode } from "react";
import { Modal } from "./Modal";

/** Botón que abre un modal con contenido (puede ser contenido de servidor pasado como children). */
export function ModalButton({ label, title, children, className, wide }: { label: ReactNode; title: string; children: ReactNode; className?: string; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={title} wide={wide}>
        {children}
      </Modal>
    </>
  );
}
