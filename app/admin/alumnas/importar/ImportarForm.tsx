"use client";

import { useActionState, useState } from "react";
import { importarAlumnas, type FilaResultado, type Resultado } from "./actions";

type Grupo = { id: string; nombre: string; cursos: { titulo: string } | null };

const campo =
  "rounded border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0b589c]";
const botonAzul =
  "rounded bg-[#0b589c] px-4 py-2 text-sm text-white transition hover:bg-[#094a84] disabled:opacity-60";
const botonBorde =
  "rounded border border-[#0b589c] px-3 py-1.5 text-sm text-[#0b589c] transition hover:bg-[#0b589c]/5";

function mensajeBienvenida(f: FilaResultado) {
  return `Hola ${f.nombre} 😊 Ya tienes acceso al aula virtual de Sándalo Center.\n\nIngresa aquí: https://www.sandalocenter.com/login\nCorreo: ${f.correo}\nContraseña: ${f.clave}\n\nTe recomendamos guardar estos datos.`;
}

function BotonCopiar({ texto, etiqueta }: { texto: string; etiqueta: string }) {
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
    <button type="button" onClick={copiar} className={botonBorde}>
      {copiado ? "¡Copiado!" : etiqueta}
    </button>
  );
}

function descargarCsv(filas: FilaResultado[]) {
  const creadas = filas.filter((f) => f.estado === "creada");
  const comillas = (c: string) => `"${c.replace(/"/g, '""')}"`;
  const lineas = [
    "nombre;correo;contraseña",
    ...creadas.map((f) => [f.nombre, f.correo, f.clave].map(comillas).join(";")),
  ];
  const blob = new Blob(["\uFEFF" + lineas.join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "alumnas-importadas.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function ImportarForm({ grupos }: { grupos: Grupo[] }) {
  const [res, accion, pendiente] = useActionState<Resultado | null, FormData>(
    importarAlumnas,
    null
  );

  const creadas = res ? res.filas.filter((f) => f.estado === "creada") : [];
  const errores = res ? res.filas.filter((f) => f.estado === "error") : [];

  return (
    <div>
      <form action={accion} className="mt-6 rounded bg-white p-4 shadow-sm">
        <label className="block text-sm text-gray-700">Grupo</label>
        <select name="grupo_id" className={`${campo} mt-1 w-full max-w-md`}>
          <option value="">Sin grupo por ahora</option>
          {grupos.map((g) => (
            <option key={g.id} value={g.id}>
              {g.cursos?.titulo ? `${g.cursos.titulo} — ${g.nombre}` : g.nombre}
            </option>
          ))}
        </select>

        <label className="mt-4 block text-sm text-gray-700">
          Lista de alumnas (pégala desde Excel)
        </label>
        <textarea
          name="datos"
          rows={10}
          required
          placeholder={"Ana Pérez\tana@correo.com\nLuisa Mora\tluisa@correo.com\tMiClave2026"}
          className={`${campo} mt-1 w-full font-mono`}
        />
        <p className="mt-2 text-xs text-gray-600">
          Una alumna por fila: Nombre, Correo y, si quieres, Contraseña. Si no
          pones contraseña, el sistema crea una distinta para cada alumna.
        </p>

        <button type="submit" disabled={pendiente} className={`${botonAzul} mt-4`}>
          {pendiente ? "Importando…" : "Importar alumnas"}
        </button>
      </form>

      {res?.error && (
        <p className="mt-6 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {res.error}
        </p>
      )}

      {res && !res.error && (
        <div className="mt-8">
          <h2 className="font-serif text-2xl text-[#0b589c]">Resultado</h2>
          <p className="mt-2 text-sm text-gray-700">
            {creadas.length} creadas
            {res.grupo ? ` e inscritas en «${res.grupo}»` : ""}
            {errores.length > 0 ? `, ${errores.length} con problemas` : ""}.
          </p>

          {creadas.length > 0 && (
            <p className="mt-3 rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Esta es la única vez que verás las contraseñas. Cópialas ahora, o
              descarga la lista, antes de salir de esta pantalla.
            </p>
          )}

          {creadas.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-3">
              <BotonCopiar
                texto={creadas.map(mensajeBienvenida).join("\n\n————————\n\n")}
                etiqueta="Copiar todos los mensajes"
              />
              <button
                type="button"
                onClick={() => descargarCsv(res.filas)}
                className={botonBorde}
              >
                Descargar lista con contraseñas
              </button>
            </div>
          )}

          <div className="mt-4 overflow-x-auto rounded bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-700">
                  <th className="px-4 py-3 font-medium">Nombre</th>
                  <th className="px-4 py-3 font-medium">Correo</th>
                  <th className="px-4 py-3 font-medium">Contraseña</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {res.filas.map((f, i) => (
                  <tr key={i} className="border-b border-gray-100 last:border-0">
                    <td className="px-4 py-3">{f.nombre}</td>
                    <td className="px-4 py-3">{f.correo}</td>
                    <td className="px-4 py-3 font-mono">{f.clave || "—"}</td>
                    <td
                      className={`px-4 py-3 ${
                        f.estado === "error"
                          ? "text-red-700"
                          : f.estado === "existia"
                            ? "text-amber-800"
                            : "text-green-700"
                      }`}
                    >
                      {f.detalle}
                    </td>
                    <td className="px-4 py-3">
                      {f.estado === "creada" && (
                        <BotonCopiar
                          texto={mensajeBienvenida(f)}
                          etiqueta="Copiar mensaje"
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
