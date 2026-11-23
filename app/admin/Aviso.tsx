"use client";

import { useEffect, useRef, useState } from "react";

type Mensaje = { ok?: string; error?: string } | null;

// Cartel fijo en la parte de arriba: verde si se logró, rojo si hubo un problema.
// Se cierra solo y limpia la dirección para que al recargar no vuelva a salir.
export default function Aviso({ ok, error }: { ok?: string; error?: string }) {
  const [mensaje, setMensaje] = useState<Mensaje>(ok || error ? { ok, error } : null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!ok && !error) return;
    setMensaje({ ok, error });
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setMensaje(null), error ? 9000 : 4500);
    window.history.replaceState(null, "", window.location.pathname);
  }, [ok, error]);

  if (!mensaje) return null;
  const esError = Boolean(mensaje.error);

  return (
    <div
      role="status"
      className={`fixed left-1/2 top-4 z-50 w-[min(92vw,34rem)] -translate-x-1/2 rounded border px-4 py-3 text-sm shadow-lg ${
        esError
          ? "border-red-300 bg-red-50 text-red-800"
          : "border-green-300 bg-green-50 text-green-800"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span>{esError ? mensaje.error : mensaje.ok}</span>
        <button
          type="button"
          onClick={() => setMensaje(null)}
          aria-label="Cerrar aviso"
          className="text-lg leading-none"
        >
          ×
        </button>
      </div>
    </div>
  );
}
