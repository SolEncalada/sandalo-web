"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

type EventoTiempo = { seconds: number; duration: number; percent: number };
type JugadorVimeo = {
  on: (evento: "timeupdate", fn: (datos: EventoTiempo) => void) => void;
  destroy: () => Promise<void>;
};

declare global {
  interface Window {
    Vimeo?: { Player: new (el: HTMLIFrameElement) => JugadorVimeo };
  }
}

// La clase cuenta como vista al reproducir este porcentaje del video.
const UMBRAL = 0.8;

function cargarSdk(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Vimeo) return resolve();
    const existente = document.querySelector<HTMLScriptElement>(
      "script[data-vimeo-sdk]"
    );
    if (existente) {
      existente.addEventListener("load", () => resolve());
      existente.addEventListener("error", () => reject(new Error("sdk")));
      return;
    }
    const s = document.createElement("script");
    s.src = "https://player.vimeo.com/api/player.js";
    s.async = true;
    s.dataset.vimeoSdk = "1";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("sdk"));
    document.head.appendChild(s);
  });
}

export default function Reproductor({
  claseId,
  vimeoId,
  titulo,
}: {
  claseId: string;
  vimeoId: string;
  titulo: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const clave = `acum-${claseId}`;
    let jugador: JugadorVimeo | null = null;
    let cancelado = false;
    let acumulado = 0;
    let ultimo: number | null = null;
    let ultimoGuardado = 0;
    let marcada = false;
    let bloqueadoHasta = 0;

    try {
      acumulado = Number(localStorage.getItem(clave)) || 0;
      ultimoGuardado = acumulado;
    } catch {
      // sin almacenamiento local: se cuenta solo en esta visita
    }

    const guardar = () => {
      try {
        localStorage.setItem(clave, String(Math.round(acumulado)));
      } catch {
        // se ignora
      }
    };

    cargarSdk()
      .then(() => {
        if (cancelado || !iframeRef.current || !window.Vimeo) return;
        jugador = new window.Vimeo.Player(iframeRef.current);

        jugador.on("timeupdate", (datos) => {
          if (marcada) return;

          // Solo suma el tiempo de reproducción normal, no los saltos hacia adelante.
          if (ultimo !== null) {
            const delta = datos.seconds - ultimo;
            if (delta > 0 && delta < 3) acumulado += delta;
          }
          ultimo = datos.seconds;

          if (datos.duration > 0 && acumulado >= datos.duration * UMBRAL) {
            if (Date.now() < bloqueadoHasta) return;
            marcada = true;
            createClient()
              .rpc("marcar_vista", { p_clase_id: claseId })
              .then(({ error }) => {
                if (error) {
                  marcada = false;
                  bloqueadoHasta = Date.now() + 15000;
                } else {
                  try {
                    localStorage.removeItem(clave);
                  } catch {
                    // se ignora
                  }
                }
              });
          } else if (acumulado - ultimoGuardado >= 5) {
            ultimoGuardado = acumulado;
            guardar();
          }
        });
      })
      .catch(() => {
        // si el SDK no carga, el video igual se puede ver
      });

    return () => {
      cancelado = true;
      if (!marcada) guardar();
      if (jugador) jugador.destroy().catch(() => {});
    };
  }, [claseId]);

  return (
    <div className="mt-8 aspect-video w-full overflow-hidden rounded bg-black">
      <iframe
        ref={iframeRef}
        src={`https://player.vimeo.com/video/${vimeoId}?title=0&byline=0&portrait=0`}
        className="h-full w-full"
        allow="fullscreen; picture-in-picture"
        allowFullScreen
        title={titulo}
      />
    </div>
  );
}
