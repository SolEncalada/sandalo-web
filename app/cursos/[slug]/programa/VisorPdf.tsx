"use client";

import { useEffect, useRef, useState } from "react";

// Dibuja todas las páginas del PDF dentro de la web, así funciona igual
// en celular y en computadora, sin salir del sitio.
export default function VisorPdf({ url }: { url: string }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<"cargando" | "listo" | "error">(
    "cargando"
  );

  useEffect(() => {
    let cancelado = false;

    async function cargar() {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url
        ).toString();

        const pdf = await pdfjs.getDocument({ url }).promise;
        const el = contenedor.current;
        if (!el || cancelado) return;
        el.innerHTML = "";

        const ancho = Math.min(el.clientWidth, 900);
        const dpr = window.devicePixelRatio || 1;

        for (let n = 1; n <= pdf.numPages; n++) {
          const pagina = await pdf.getPage(n);
          if (cancelado) return;
          const base = pagina.getViewport({ scale: 1 });
          const escala = ancho / base.width;
          const vista = pagina.getViewport({ scale: escala * dpr });

          const canvas = document.createElement("canvas");
          canvas.width = vista.width;
          canvas.height = vista.height;
          canvas.style.width = `${ancho}px`;
          canvas.style.height = `${vista.height / dpr}px`;
          canvas.className = "mx-auto mb-4 bg-white shadow";
          el.appendChild(canvas);

          await pagina.render({ canvas, viewport: vista }).promise;
          if (n === 1) setEstado("listo");
        }
      } catch {
        if (!cancelado) setEstado("error");
      }
    }

    cargar();
    return () => {
      cancelado = true;
    };
  }, [url]);

  return (
    <div className="w-full px-3 py-6">
      {estado === "cargando" && (
        <p className="text-center text-stone-500">Cargando programa…</p>
      )}
      {estado === "error" && (
        <p className="text-center text-stone-600">
          No pudimos mostrar el programa aquí. Usa el botón{" "}
          <strong>Descargar PDF</strong> de arriba.
        </p>
      )}
      <div ref={contenedor} />
    </div>
  );
}
