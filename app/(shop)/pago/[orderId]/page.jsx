"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import axios from "axios";
import QRCode from "qrcode";
import { AlertTriangle, BadgeCheck, Clock, RefreshCw, Smartphone } from "lucide-react";
import { useAppContext } from "@/context/AppContext";
import Container from "@/components/ui/Container";
import Loading from "@/components/Loading";

const VERIFY_INTERVAL_MS = 5000;
const TIMER_INTERVAL_MS = 1000;

const steps = [
  "Escanea el código QR con la cámara de tu app Deuna, o haz clic en el enlace de pago.",
  "Confirma el monto a pagar y completa el pago.",
  "Recibirás un correo electrónico confirmando tu pago.",
  "El tiempo de entrega comienza a contar una vez que tu pago está aprobado.",
];

const buttonClass = "inline-flex items-center justify-center gap-2 bg-brand-accent px-7 py-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-brand-ink disabled:cursor-wait disabled:opacity-60";

const formatRemaining = (ms) => {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
};

export default function DeunaPaymentPage() {
  const { orderId } = useParams();
  const { authLoading, currency, getToken, user } = useAppContext();
  const [payment, setPayment] = useState(null);
  const [qrSrc, setQrSrc] = useState("");
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const shortId = String(orderId || "").slice(0, 8).toUpperCase();

  const requestPayment = useCallback(async () => {
    setStatus("loading");
    setMessage("");
    try {
      const token = await getToken();
      const { data } = await axios.post(
        "/api/payments/deuna",
        { orderId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPayment({ paymentLink: data.paymentLink, expiresAt: data.expiresAt, amount: data.amount });
      setStatus("pending");
    } catch (error) {
      if (error.response?.status === 409) {
        setStatus("paid");
        return;
      }
      setMessage(error.response?.data?.message || error.message || "No se pudo preparar el pago.");
      setStatus("error");
    }
  }, [getToken, orderId]);

  const verifyPayment = useCallback(async () => {
    try {
      const token = await getToken();
      const { data } = await axios.post(
        "/api/payments/deuna/verify",
        { orderId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (data.paid) setStatus("paid");
      else if (data.status === "expired") setStatus("expired");
      else if (data.status === "failed") setStatus("failed");
    } catch {
      // Un fallo puntual de red no cambia el estado: el siguiente ciclo vuelve a consultar.
    }
  }, [getToken, orderId]);

  useEffect(() => {
    if (authLoading || !user) return undefined;
    const timeout = setTimeout(requestPayment, 0);
    return () => clearTimeout(timeout);
  }, [authLoading, user, requestPayment]);

  useEffect(() => {
    if (status !== "pending") return undefined;
    const interval = setInterval(verifyPayment, VERIFY_INTERVAL_MS);
    const timer = setInterval(() => setNow(Date.now()), TIMER_INTERVAL_MS);
    return () => {
      clearInterval(interval);
      clearInterval(timer);
    };
  }, [status, verifyPayment]);

  useEffect(() => {
    if (status === "pending" && payment && now >= new Date(payment.expiresAt).getTime()) {
      setStatus("expired");
    }
  }, [status, payment, now]);

  useEffect(() => {
    if (!payment?.paymentLink) return undefined;
    let active = true;
    QRCode.toDataURL(payment.paymentLink, { width: 280, margin: 1, errorCorrectionLevel: "M" })
      .then((url) => {
        if (active) setQrSrc(url);
      })
      .catch(() => {
        if (active) setQrSrc("");
      });
    return () => {
      active = false;
    };
  }, [payment]);

  if (authLoading) return <Loading />;

  if (!user) {
    return (
      <main>
        <Container className="py-20 text-center">
          <h1 className="font-display text-3xl text-brand-ink">Inicia sesión para completar tu pago.</h1>
          <Link href="/sign-in" className={`mt-7 ${buttonClass}`}>Iniciar sesión</Link>
        </Container>
      </main>
    );
  }

  if (status === "paid") {
    return (
      <main>
        <Container className="py-20 text-center">
          <div className="mx-auto grid h-24 w-24 place-items-center bg-brand-success/10 text-brand-success">
            <BadgeCheck size={46} strokeWidth={1.8} />
          </div>
          <h1 className="mt-6 font-display text-3xl text-brand-ink">¡Pago confirmado!</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-brand-muted">
            Tu orden {shortId} fue pagada. Te enviaremos los detalles a tu correo electrónico.
          </p>
          <Link href="/my-orders" className={`mt-7 ${buttonClass}`}>Ver mis órdenes</Link>
        </Container>
      </main>
    );
  }

  const remainingMs = payment ? Math.max(0, new Date(payment.expiresAt).getTime() - now) : 0;
  const showQr = status === "pending" && qrSrc;

  return (
    <main>
      <Container className="py-12 md:py-16">
        <div className="mx-auto max-w-xl text-center">
          <h1 className="font-display text-3xl leading-tight text-brand-ink md:text-4xl">¡Último paso para completar tu orden!</h1>
          <p className="mt-4 text-sm font-semibold text-brand-sale">Realiza el pago para confirmarla.</p>
          <p className="mt-4 text-sm text-brand-charcoal">
            Número de orden: <span className="font-semibold text-brand-accent">{shortId}</span>
          </p>
        </div>

        <div className="mx-auto mt-10 max-w-md border border-brand-line bg-white p-6 text-center shadow-sm md:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-muted">Deuna (Banco Pichincha)</p>
          <div className="mt-4 flex items-center justify-between border-b border-brand-line pb-4 text-sm">
            <span className="text-brand-charcoal">Monto a pagar</span>
            <span className="font-semibold text-brand-ink">
              {payment ? `${currency}${Number(payment.amount).toFixed(2)}` : "—"}
            </span>
          </div>

          {status === "loading" && (
            <div className="grid h-72 place-items-center text-sm text-brand-muted" role="status">
              Preparando tu código QR…
            </div>
          )}

          {status === "error" && (
            <div className="py-10" role="alert">
              <AlertTriangle className="mx-auto text-brand-sale" size={32} />
              <p className="mt-4 text-sm text-brand-charcoal">{message}</p>
              <button type="button" onClick={requestPayment} className={`mt-6 ${buttonClass}`}>
                <RefreshCw size={15} /> Intentar de nuevo
              </button>
            </div>
          )}

          {showQr && (
            <div className="py-6">
              <img src={qrSrc} alt="Código QR para pagar con Deuna" width={280} height={280} className="mx-auto h-64 w-64" />
              <p className="mt-4 flex items-center justify-center gap-2 text-sm text-brand-accent">
                <Clock size={16} /> Este código expirará en <span className="font-semibold tabular-nums">{formatRemaining(remainingMs)}</span>
              </p>
              <a
                href={payment.paymentLink}
                className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 border border-brand-ink px-6 py-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-brand-ink transition hover:bg-brand-ink hover:text-white"
              >
                <Smartphone size={16} /> Abrir en la app Deuna
              </a>
            </div>
          )}

          {(status === "expired" || status === "failed") && (
            <div className="py-10" role="alert">
              <AlertTriangle className="mx-auto text-brand-sale" size={32} />
              <p className="mt-4 text-sm text-brand-charcoal">
                {status === "expired" ? "El código QR expiró." : "El pago no se completó."}
              </p>
              <button type="button" onClick={requestPayment} className={`mt-6 ${buttonClass}`}>
                <RefreshCw size={15} /> Generar nuevo código QR
              </button>
            </div>
          )}

          {status === "pending" && (
            <button
              type="button"
              onClick={verifyPayment}
              className="mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-accent hover:underline"
            >
              Ya realicé el pago, verificar
            </button>
          )}
        </div>

        <div className="mx-auto mt-10 max-w-md border border-brand-line bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-brand-ink">Cómo pagar con Deuna</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-brand-charcoal">
            {steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <p className="mt-5 text-xs leading-5 text-brand-muted">
            Importante: el plazo de entrega comienza a contar desde la confirmación del pago.
          </p>
        </div>
      </Container>
    </main>
  );
}
