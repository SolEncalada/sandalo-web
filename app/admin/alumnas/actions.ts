"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requerirAdmin } from "@/app/admin/guard";
import { createAdminClient } from "@/lib/supabase/admin";

const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

// Contraseña al azar, sin letras que se confunden (0/O, 1/l/I).
function generarClave(largo = 10) {
  let clave = "";
  for (let i = 0; i < largo; i++) clave += LETRAS[randomInt(LETRAS.length)];
  return clave;
}

// Vuelve a la pantalla con un aviso verde (ok) o rojo (error).
function volver(tipo: "ok" | "error", mensaje: string): never {
  revalidatePath("/admin/alumnas");
  redirect(`/admin/alumnas?${tipo}=${encodeURIComponent(mensaje)}&t=${Date.now()}`);
}

// Crea la cuenta de acceso (ya confirmada, sin correo de verificación),
// la ficha de la alumna y, si se elige, la inscripción en un grupo.
export async function crearAlumna(formData: FormData) {
  const { supabase } = await requerirAdmin();

  const nombre = String(formData.get("nombre") ?? "").trim();
  const correo = String(formData.get("correo") ?? "").trim().toLowerCase();
  const clave = String(formData.get("clave") ?? "").trim() || generarClave();
  const grupoIds = formData.getAll("grupo_id").map(String).filter(Boolean);

  if (!nombre || !correo) volver("error", "Escribe el nombre y el correo.");
  if (clave.length < 8)
    volver("error", "La contraseña debe tener al menos 8 caracteres.");

  const admin = createAdminClient();

  const { data: creado, error: errCuenta } = await admin.auth.admin.createUser({
    email: correo,
    password: clave,
    email_confirm: true,
  });

  const userId = creado?.user?.id;
  if (errCuenta || !userId) {
    const yaExiste = /already|registered|exists/i.test(errCuenta?.message ?? "");
    volver(
      "error",
      yaExiste
        ? "Ya existe una cuenta con ese correo."
        : `No se pudo crear la cuenta: ${errCuenta?.message ?? "error desconocido"}`
    );
  }

  // Si el sistema ya creó o enlazó la ficha por el correo, la actualizamos;
  // si no existe, la creamos.
  const { data: existente } = await supabase
    .from("alumnas")
    .select("id")
    .ilike("correo", correo.replace(/[\\%_]/g, "\\$&"))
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
    // Para no dejar una cuenta suelta sin ficha, la borramos.
    await admin.auth.admin.deleteUser(userId);
    volver("error", `No se pudo guardar la ficha: ${errFicha ?? "error desconocido"}`);
  }

  // Guardamos la contraseña para que el equipo pueda verla en la lista.
  const { error: errClave } = await supabase
    .from("credenciales")
    .upsert({ alumna_id: alumnaId, clave });
  const avisoClave = errClave
    ? " Atención: no se pudo guardar la contraseña para mostrarla en la lista."
    : "";

  if (grupoIds.length > 0) {
    const { error } = await supabase.from("inscripciones").insert(
      grupoIds.map((grupoId) => ({
        alumna_id: alumnaId,
        grupo_id: grupoId,
        aprobada: true,
      }))
    );
    if (error) {
      volver(
        "error",
        `La alumna se creó, pero no se pudo inscribir en los grupos: ${error.message}${avisoClave}`
      );
    }
  }

  volver("ok", `Alumna creada: ${nombre} (${correo}).${avisoClave}`);
}

// Inscribe a una alumna existente en un grupo.
export async function inscribirEnGrupo(formData: FormData) {
  const { supabase } = await requerirAdmin();
  const alumnaId = String(formData.get("alumna_id") ?? "");
  const grupoId = String(formData.get("grupo_id") ?? "");
  if (!alumnaId || !grupoId) volver("error", "Elige un grupo.");

  const { data: ya } = await supabase
    .from("inscripciones")
    .select("id")
    .eq("alumna_id", alumnaId)
    .eq("grupo_id", grupoId)
    .maybeSingle();
  if (ya) volver("error", "Esa alumna ya está inscrita en ese grupo.");

  const { error } = await supabase
    .from("inscripciones")
    .insert({ alumna_id: alumnaId, grupo_id: grupoId, aprobada: true });
  if (error) volver("error", `No se pudo inscribir: ${error.message}`);

  volver("ok", "Alumna inscrita en el grupo.");
}

// Cambia si el acceso está aprobado y la fecha de excepción de una inscripción.
export async function guardarInscripcion(formData: FormData) {
  const { supabase } = await requerirAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const aprobada = formData.get("aprobada") === "on";
  const vence = String(formData.get("vence_excepcion") ?? "").trim() || null;

  const { error } = await supabase
    .from("inscripciones")
    .update({ aprobada, vence_excepcion: vence })
    .eq("id", id);
  if (error) volver("error", `No se pudo guardar: ${error.message}`);

  volver("ok", "Cambios guardados.");
}

// Pone una contraseña nueva a la cuenta de una alumna.
export async function cambiarClave(formData: FormData) {
  const { supabase } = await requerirAdmin();
  const userId = String(formData.get("user_id") ?? "");
  const alumnaIdClave = String(formData.get("alumna_id") ?? "");
  const clave = String(formData.get("clave") ?? "");

  if (!userId)
    volver("error", "Esta alumna todavía no tiene cuenta de acceso.");
  if (clave.length < 8)
    volver("error", "La contraseña debe tener al menos 8 caracteres.");

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(userId, {
    password: clave,
  });
  if (error) volver("error", `No se pudo cambiar la contraseña: ${error.message}`);

  // Guardamos la nueva contraseña para que el equipo pueda verla en la lista.
  if (alumnaIdClave) {
    const { error: errGuardar } = await supabase
      .from("credenciales")
      .upsert({ alumna_id: alumnaIdClave, clave });
    if (errGuardar) {
      volver(
        "ok",
        "Contraseña cambiada, pero no se pudo guardar para mostrarla en la lista."
      );
    }
  }

  volver("ok", "Contraseña cambiada.");
}

// Cambia el nombre y el correo de una alumna (y el correo de su cuenta de acceso).
export async function guardarAlumna(formData: FormData) {
  const { supabase } = await requerirAdmin();
  const id = String(formData.get("id") ?? "");
  const nombre = String(formData.get("nombre") ?? "").trim();
  const correo = String(formData.get("correo") ?? "").trim().toLowerCase();

  if (!id || !nombre || !correo)
    volver("error", "El nombre y el correo no pueden quedar vacíos.");

  const { data: actual } = await supabase
    .from("alumnas")
    .select("correo, user_id")
    .eq("id", id)
    .maybeSingle();
  if (!actual) volver("error", "No se encontró la alumna.");

  if (actual.correo.toLowerCase() !== correo) {
    const { data: otra } = await supabase
      .from("alumnas")
      .select("id")
      .ilike("correo", correo.replace(/[\\%_]/g, "\\$&"))
      .neq("id", id)
      .maybeSingle();
    if (otra) volver("error", "Ya existe otra alumna con ese correo.");

    if (actual.user_id) {
      const admin = createAdminClient();
      const { error: errAuth } = await admin.auth.admin.updateUserById(
        actual.user_id,
        { email: correo, email_confirm: true }
      );
      if (errAuth)
        volver(
          "error",
          `No se pudo cambiar el correo de acceso: ${errAuth.message}`
        );
    }
  }

  const { error } = await supabase
    .from("alumnas")
    .update({ nombre, correo })
    .eq("id", id);
  if (error) volver("error", `No se pudo guardar: ${error.message}`);

  volver("ok", "Datos guardados.");
}

// Vuelve a la pantalla de edición de la misma alumna, con un aviso.
function volverAqui(id: string, tipo: "ok" | "error", mensaje: string): never {
  const base = id ? `/admin/alumnas/${id}` : "/admin/alumnas";
  revalidatePath("/admin/alumnas");
  if (id) revalidatePath(base);
  redirect(`${base}?${tipo}=${encodeURIComponent(mensaje)}&t=${Date.now()}`);
}

// Guarda de una sola vez todo lo que se cambió en la pantalla de edición.
export async function guardarCambiosAlumna(formData: FormData) {
  const { supabase } = await requerirAdmin();

  const id = String(formData.get("id") ?? "");
  const nombre = String(formData.get("nombre") ?? "").trim();
  const correo = String(formData.get("correo") ?? "").trim().toLowerCase();
  const claveNueva = String(formData.get("clave") ?? "").trim();

  if (!id || !nombre || !correo)
    volverAqui(id, "error", "El nombre y el correo no pueden quedar vacíos.");
  if (claveNueva && claveNueva.length < 8)
    volverAqui(id, "error", "La contraseña nueva debe tener al menos 8 caracteres.");

  const { data: actual } = await supabase
    .from("alumnas")
    .select("correo, user_id")
    .eq("id", id)
    .maybeSingle();
  if (!actual) volverAqui(id, "error", "No se encontró la alumna.");

  const problemas: string[] = [];
  let correoFinal: string = actual.correo;

  // 1) Correo (también el de su cuenta de acceso)
  if (String(actual.correo).toLowerCase() !== correo) {
    const { data: otra } = await supabase
      .from("alumnas")
      .select("id")
      .ilike("correo", correo.replace(/[\\%_]/g, "\\$&"))
      .neq("id", id)
      .maybeSingle();

    if (otra) {
      problemas.push("Ya existe otra alumna con ese correo.");
    } else if (actual.user_id) {
      const admin = createAdminClient();
      const { error } = await admin.auth.admin.updateUserById(actual.user_id, {
        email: correo,
        email_confirm: true,
      });
      if (error) problemas.push(`No se pudo cambiar el correo de acceso: ${error.message}`);
      else correoFinal = correo;
    } else {
      correoFinal = correo;
    }
  }

  // 2) Nombre y correo
  const { error: errDatos } = await supabase
    .from("alumnas")
    .update({ nombre, correo: correoFinal })
    .eq("id", id);
  if (errDatos)
    problemas.push(`No se pudo guardar el nombre y el correo: ${errDatos.message}`);

  // 3) Contraseña (solo si escribieron una nueva)
  if (claveNueva) {
    if (!actual.user_id) {
      problemas.push("No se cambió la contraseña: la alumna no tiene cuenta de acceso.");
    } else {
      const admin = createAdminClient();
      const { error } = await admin.auth.admin.updateUserById(actual.user_id, {
        password: claveNueva,
      });
      if (error) {
        problemas.push(`No se pudo cambiar la contraseña: ${error.message}`);
      } else {
        const { error: errGuardar } = await supabase
          .from("credenciales")
          .upsert({ alumna_id: id, clave: claveNueva });
        if (errGuardar)
          problemas.push(
            "La contraseña cambió, pero no se pudo guardar para mostrarla en la lista."
          );
      }
    }
  }

  // 4) Acceso y fecha propia de cada grupo en el que ya está
  for (const insId of formData.getAll("insc_id").map(String)) {
    const aprobada = formData.get(`aprobada_${insId}`) === "on";
    const vence = String(formData.get(`vence_${insId}`) ?? "").trim() || null;
    const { error } = await supabase
      .from("inscripciones")
      .update({ aprobada, vence_excepcion: vence })
      .eq("id", insId)
      .eq("alumna_id", id);
    if (error)
      problemas.push(`No se pudo guardar el acceso de un grupo: ${error.message}`);
  }

  // 5) Grupos nuevos
  const nuevos = formData.getAll("nuevo_grupo").map(String).filter(Boolean);
  if (nuevos.length > 0) {
    const { data: yaEstaba } = await supabase
      .from("inscripciones")
      .select("grupo_id")
      .eq("alumna_id", id);
    const yaIds = new Set(
      ((yaEstaba ?? []) as unknown as { grupo_id: string }[]).map((x) => x.grupo_id)
    );
    const porAgregar = nuevos
      .filter((g) => !yaIds.has(g))
      .map((g) => ({ alumna_id: id, grupo_id: g, aprobada: true }));
    if (porAgregar.length > 0) {
      const { error } = await supabase.from("inscripciones").insert(porAgregar);
      if (error)
        problemas.push(`No se pudo inscribir en los grupos nuevos: ${error.message}`);
    }
  }

  if (problemas.length > 0)
    volverAqui(id, "error", `Se guardó lo demás, pero hubo problemas: ${problemas.join(" ")}`);

  volver("ok", "Cambios guardados.");
}
