"use client";

import { useState } from "react";

export default function MensajeWhatsApp({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className="mt-4 rounded border border-gray-200 bg-[#f4f0e7]/60 p-3">
      <p className="text-xs uppercase tracking-wide text-gray-500">
        Mensaje para WhatsApp
      </p>
      <p className="mt-2 whitespace-pre-line text-sm text-gray-800">{texto}</p>
      <button
        type="button"
        onClick={copiar}
        className="mt-3 rounded border border-[#0b589c] px-3 py-1.5 text-sm text-[#0b589c] transition hover:bg-[#0b589c]/5"
      >
        {copiado ? "¡Copiado!" : "Copiar mensaje"}
      </button>
    </div>
  );
}
