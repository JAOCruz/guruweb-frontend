import { useEffect, useState } from "react";
import { BellRing, BellOff } from "lucide-react";
import { settingsAPI } from "../../services/api";

// Seguimiento automático de cotizaciones (src/agent/followup.js en el backend): el bot le escribe una vez al
// cliente que no contestó una cotización, a las 22 h de su último mensaje. Viene apagado: se enciende por cliente.

// General switch, on the bot page. Everyone sees it; only the admin changes it.
export function SeguimientoGeneral({ isAdmin }: { isAdmin: boolean }) {
  const [activo, setActivo] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    settingsAPI
      .getSeguimiento()
      .then(({ data }) => setActivo(data.activo))
      .catch(() => setError("No se pudo leer el seguimiento"));
  }, []);

  const toggle = async () => {
    if (activo === null) return;
    setSaving(true);
    setError(null);
    try {
      const { data } = await settingsAPI.setSeguimiento(!activo);
      setActivo(data.activo);
    } catch (err: any) {
      setError(err?.response?.data?.error || "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <p className="mb-3 font-base text-base font-bold uppercase tracking-widest text-foreground/60">Seguimiento de cotizaciones</p>
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={activo === true}
          aria-label="Seguimiento automático de cotizaciones"
          disabled={!isAdmin || saving || activo === null}
          onClick={toggle}
          className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full border-2 border-border transition-colors disabled:opacity-60 ${
            activo ? "bg-main" : "bg-background"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full border-2 border-border bg-white transition-all ${activo ? "left-5" : "left-0.5"}`}
          />
        </button>
        <p className="font-base text-sm text-foreground/80">
          {activo ? "Encendido" : activo === false ? "Apagado" : "…"}: si el cliente no contesta una cotización o factura, el bot
          le escribe una vez a las 22 h de su último mensaje (antes de que se cierre el plazo de WhatsApp). Solo a los clientes
          a los que se lo encienden en Mensajes (botón «Seguimiento» del chat); viene apagado.
        </p>
      </div>
      {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
    </div>
  );
}

// Per-client pill, in the chat strip of Mensajes. Off by default; anyone on the team turns it on for a client.
export function SeguimientoCliente({ clientId }: { clientId: number | null | undefined }) {
  const [on, setOn] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setOn(null);
    if (!clientId) return;
    let alive = true;
    settingsAPI
      .getClientFollowup(clientId)
      .then(({ data }) => alive && setOn(data.followup_on))
      .catch(() => alive && setOn(null));
    return () => {
      alive = false;
    };
  }, [clientId]);

  if (!clientId || on === null) return null;

  const toggle = async () => {
    setSaving(true);
    try {
      const { data } = await settingsAPI.setClientFollowup(clientId, !on);
      setOn(data.followup_on);
    } catch {
      /* stays as it was */
    } finally {
      setSaving(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={saving}
      title={on
        ? "Si no contesta una cotización o factura, se le escribe una vez para darle seguimiento. Clic para apagarlo."
        : "Sin seguimiento automático. Clic para encenderlo para este cliente."}
      className={`inline-flex items-center gap-1 rounded-full border-2 border-border px-2.5 py-0.5 text-xs font-bold ${
        on ? "bg-main/15 text-foreground" : "bg-background text-foreground/60"
      }`}
    >
      {on ? <BellRing size={13} /> : <BellOff size={13} />}
      Seguimiento: {on ? "sí" : "no"}
    </button>
  );
}
