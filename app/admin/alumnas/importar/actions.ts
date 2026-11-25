"use server";

import { randomInt } from "node:crypto";
import { requerirAdmin } from "@/app/admin/guard";
import { createAdminClient } from "@/lib/supabase/admin";

export type FilaResultado = {
  nombre: string;
  correo: string;
  clave: string;
  estado: "creada" | "existia" | "error";
  detalle: string;
};
export type Resultado = {
  filas: FilaResultado[];
  grupo: string | null;
  error?: string;
};

type Cliente = Awaited<ReturnType<typeof requerirAdmin>>["supabase"];
type ClienteAdmin = ReturnType<typeof createAdminClient>;

const LIMITE = 60;
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function generarClave(largo = 10) {
  let clave = "";
  for (let i = 0; i < largo; i++) clave += LETRAS[randomInt(LETRAS.length)];
  return clave;
}

function escaparLike(texto: string) {
  return texto.replace(/[\\%_]/g, "\\$&");
}

// Separa una fila pegada desde Excel (tabulador) o de un CSV (; o ,).
function separar(linea: string): string[] {
  const sep = linea.includes("\t") ? "\t" : linea.includes(";") ? ";" : ",";
  return linea.split(sep).map((x) => x.trim().replace(/^"|"$/g, ""));
}

async function inscribir(
  supabase: Cliente,
  alumnaId: string,
  grupoId: string
): Promise<string> {
  if (!grupoId) return "Sin grupo.";
  const { data: ya } = await supabase
    .from("inscripciones")
    .select("id")
    .eq("alumna_id", alumnaId)
    .eq("grupo_id", grupoId)
    .maybeSingle();
  if (ya) return "Ya estaba inscrita en el grupo.";
  const { error } = await supabase
    .from("inscripciones")
    .insert({ alumna_id: alumnaId, grupo_id: grupoId, aprobada: true });
  return error ? `No se pudo inscribir: ${error.message}` : "Inscrita en el grupo.";
}

async function procesar(
  supabase: Cliente,
  admin: ClienteAdmin,
  nombre: string,
  correo: string,
  clave: string,
  grupoId: string
): Promise<FilaResultado> {
  const { data: creado, error: errCuenta } = await admin.auth.admin.createUser({
    email: correo,
    password: clave,
    email_confirm: true,
  });
  const userId = creado?.user?.id;

  if (errCuenta || !userId) {
    const yaExiste = /already|registered|exists/i.test(errCuenta?.message ?? "");
    if (!yaExiste) {
      return {
        nombre,
        correo,
        clave: "",
        estado: "error",
        detalle: `No se pudo crear la cuenta: ${errCuenta?.message ?? "error desconocido"}`,
      };
    }
    // Ya tenía cuenta: solo la inscribimos al grupo, sin tocar su contraseña.
    const { data: ficha } = await supabase
      .from("alumnas")
      .select("id")
      .ilike("correo", escaparLike(correo))
      .maybeSingle();
    if (!ficha) {
      return {
        nombre,
        correo,
        clave: "",
        estado: "error",
        detalle:
          "Ese correo ya tiene cuenta pero no tiene ficha de alumna. Créala desde la pantalla Alumnas.",
      };
    }
    const detalle = await inscribir(supabase, ficha.id, grupoId);
    return {
      nombre,
      correo,
      clave: "",
      estado: "existia",
      detalle: `Ya tenía cuenta (contraseña sin cambios). ${detalle}`,
    };
  }

  // Ficha de alumna: se actualiza si ya existía por el correo, o se crea.
  const { data: existente } = await supabase
    .from("alumnas")
    .select("id")
    .ilike("correo", escaparLike(correo))
    .maybeSingle();

  let alumnaId: string | null = existente?.id ?? null;
  let errFicha: string | null = null;

  if (alumnaId) {
    const { error } = await supabase
      .from("alumnas")
      .update({ nombre, user_id: userId })
      .eq("id", alumnaId);
    if (error) errFicha = error.message;
  } else {
    const { data, error } = await supabase
      .from("alumnas")
      .insert({ nombre, correo, user_id: userId })
      .select("id")
      .single();
    if (error) errFicha = error.message;
    alumnaId = data?.id ?? null;
  }

  if (errFicha || !alumnaId) {
    await admin.auth.admin.deleteUser(userId);
    return {
      nombre,
      correo,
      clave: "",
      estado: "error",
      detalle: `No se pudo guardar la ficha: ${errFicha ?? "error desconocido"}`,
    };
  }

  // Guardamos la contraseña para que el equipo pueda verla en la lista de alumnas.
  await supabase.from("credenciales").upsert({ alumna_id: alumnaId, clave });

  const detalle = await inscribir(supabase, alumnaId, grupoId);
  return { nombre, correo, clave, estado: "creada", detalle };
}

export async function importarAlumnas(
  _previo: Resultado | null,
  formData: FormData
): Promise<Resultado> {
  const { supabase } = await requerirAdmin();

  const texto = String(formData.get("datos") ?? "");
  const grupoId = String(formData.get("grupo_id") ?? "");

  const lineas = texto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lineas.length === 0) {
    return { filas: [], grupo: null, error: "Pega al menos una fila con nombre y correo." };
  }
  if (lineas.length > LIMITE + 1) {
    return {
      filas: [],
      grupo: null,
      error: `Importa máximo ${LIMITE} alumnas por vez. Divide la lista en partes.`,
    };
  }

  let grupoNombre: string | null = null;
  if (grupoId) {
    const { data: g } = await supabase
      .from("grupos")
      .select("nombre")
      .eq("id", grupoId)
      .maybeSingle();
    if (!g) return { filas: [], grupo: null, error: "No se encontró el grupo elegido." };
    grupoNombre = g.nombre as string;
  }

  const admin = createAdminClient();
  const filas: FilaResultado[] = [];
  const vistos = new Set<string>();

  for (let i = 0; i < lineas.length; i++) {
    const [nombreRaw = "", correoRaw = "", claveRaw = ""] = separar(lineas[i]);
    const nombre = nombreRaw.trim();
    const correo = correoRaw.trim().toLowerCase();

    // La primera fila puede ser de títulos (Nombre, Correo...): se omite.
    if (i === 0 && !CORREO.test(correo)) continue;

    if (!nombre || !CORREO.test(correo)) {
      filas.push({
        nombre,
        correo,
        clave: "",
        estado: "error",
        detalle: "Falta el nombre o el correo no es válido.",
      });
      continue;
    }
    if (vistos.has(correo)) {
      filas.push({
        nombre,
        correo,
        clave: "",
        estado: "error",
        detalle: "Este correo está repetido en la lista.",
      });
      continue;
    }
    vistos.add(correo);

    const clave = claveRaw.trim() || generarClave();
    if (clave.length < 8) {
      filas.push({
        nombre,
        correo,
        clave: "",
        estado: "error",
        detalle: "La contraseña debe tener al menos 8 caracteres.",
      });
      continue;
    }

    try {
      filas.push(await procesar(supabase, admin, nombre, correo, clave, grupoId));
    } catch (e) {
      filas.push({
        nombre,
        correo,
        clave: "",
        estado: "error",
        detalle: e instanceof Error ? e.message : "Error desconocido.",
      });
    }
  }

  return { filas, grupo: grupoNombre };
}
