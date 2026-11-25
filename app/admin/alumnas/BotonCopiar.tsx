"use client";

import { useState } from "react";

export default function BotonCopiar({
  texto,
  etiqueta,
}: {
  texto: string;
  etiqueta: string;
}) {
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
    <button
      type="button"
      onClick={copiar}
      className="whitespace-nowrap rounded border border-[#0b589c] px-3 py-1.5 text-sm text-[#0b589c] transition hover:bg-[#0b589c]/5"
    >
      {copiado ? "¡Copiado!" : etiqueta}
    </button>
  );
}
