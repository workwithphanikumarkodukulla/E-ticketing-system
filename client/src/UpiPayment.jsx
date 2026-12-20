import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Copy, QrCode, X } from 'lucide-react';
import QRCode from 'qrcode';
import { api } from './api.js';

const money = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;
const paymentOptions = [
  { id: 'google-pay', label: 'Google Pay' },
  { id: 'phonepe', label: 'PhonePe' },
];
const phonePeUpiId = '9849765054@ybl';

export default function UpiPayment({ registrationId, registrationName, amount, onPaid, onClose }) {
  const [data, setData] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState(paymentOptions[0].id);
  const [paymentQr, setPaymentQr] = useState(null);
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState('');
  const [copied, setCopied] = useState(false);
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;

  useEffect(() => {
    if (!data) return undefined;
    let active = true;
    setPaymentQr(null);
    try {
      const upiId = paymentMethod === 'phonepe' ? phonePeUpiId : data.upiId;
      const paymentUri = new URL(data.paymentUri);
      paymentUri.searchParams.set('pa', upiId);
      QRCode.toDataURL(paymentUri.toString(), { errorCorrectionLevel: 'M', margin: 2, width: 320 })
        .then((imageUrl) => {
          if (active) setPaymentQr({ upiId, paymentUri: paymentUri.toString(), imageUrl });
        })
        .catch((e) => {
          if (active) setError(`Could not create the payment QR code: ${e.message}`);
        });
    } catch (e) {
      setError(`Could not prepare the payment QR code: ${e.message}`);
    }
    return () => { active = false; };
  }, [data, paymentMethod]);

  useEffect(() => {
    let active = true;
    api(`/payments/upi/${registrationId}`, { method: 'POST' })
      .then((qr) => {
        if (!active) return;
        setData(qr);
        if (qr.status === 'pending_review') {
          setReference(qr.paymentReference || '');
          setSubmitted(true);
          setStatus('pending_review');
        }
      })
      .catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [registrationId]);

  useEffect(() => {
    if (!submitted) return undefined;
    let active = true;
    const poll = window.setInterval(async () => {
      try {
        const result = await api(`/payments/status/${registrationId}`);
        if (!active) return;
        setStatus(result.paymentStatus);
        if (result.status === 'paid') {
          window.clearInterval(poll);
          onPaidRef.current?.();
        }
      } catch (e) {
        if (active) setError(e.message);
      }
    }, 5000);
    return () => { active = false; window.clearInterval(poll); };
  }, [registrationId, submitted]);

  const copyUpi = async () => {
    if (!paymentQr?.upiId) return;
    try {
      await navigator.clipboard.writeText(paymentQr.upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not access clipboard. You can copy the UPI ID manually.');
    }
  };

  const submitReference = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await api(`/payments/upi/${registrationId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ paymentReference: reference }),
      });
      setStatus(result.status);
      setSubmitted(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="upi-modal-backdrop" role="dialog" aria-modal="true" aria-label="UPI payment">
      <div className="upi-modal">
        <button className="upi-modal-close" type="button" onClick={onClose} aria-label="Close UPI payment"><X size={18} /></button>
        <div className="upi-modal-heading">
          <span className="upi-icon"><QrCode size={20} /></span>
          <div><span className="section-index">SCAN & PAY</span><h2>UPI payment</h2></div>
        </div>
        {error && <div className="notice notice-error" role="alert">{error}</div>}
        {!data ? <div className="upi-loading"><span className="spinner" /> Creating UPI QR…</div> : (
          <>
            <div className="upi-amount"><span>{registrationName}</span><strong>{money((data.amount || amount * 100) / 100)}</strong></div>
            <div className="upi-method-switch" role="group" aria-label="Choose UPI payment app">
              {paymentOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={paymentMethod === option.id ? 'is-selected' : ''}
                  aria-pressed={paymentMethod === option.id}
                  onClick={() => setPaymentMethod(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="upi-qr">{paymentQr ? <img src={paymentQr.imageUrl} alt={`${paymentOptions.find((option) => option.id === paymentMethod)?.label} UPI payment QR code`} /> : <span>Updating payment QR…</span>}</div>
            <button className="upi-id" type="button" onClick={copyUpi} disabled={!paymentQr}><span>UPI ID</span><strong>{paymentQr?.upiId || 'Loading…'}</strong><Copy size={15} />{copied && <small>Copied</small>}</button>
            {paymentQr?.paymentUri && <a className="button button-outline upi-open-app" href={paymentQr.paymentUri}>Open UPI app</a>}
            <div className="upi-secure"><BadgeCheck size={16} /> Transfer the exact amount, then submit your UPI transaction reference.</div>
            {submitted ? (
              <div className={`upi-review-status ${status === 'rejected' ? 'is-rejected' : ''}`}>
                {status === 'rejected' ? 'Payment reference was not approved. Contact the organizer before retrying.' : 'Reference submitted. Your registration stays pending until an organizer verifies the transfer.'}
                {reference && <small>Reference: {reference}</small>}
              </div>
            ) : (
              <form className="upi-reference-form" onSubmit={submitReference}>
                <label className="field">UPI transaction reference / UTR
                  <input value={reference} onChange={(e) => setReference(e.target.value.toUpperCase())} minLength="8" maxLength="30" pattern="[A-Z0-9-]{8,30}" required placeholder="Enter the UTR from your UPI app" />
                </label>
                <button className="button button-lime" type="submit" disabled={submitting}>{submitting ? 'Submitting…' : 'I’ve paid — submit reference'}</button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
