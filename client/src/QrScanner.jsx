import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Check, ShieldCheck, X } from 'lucide-react';
import { api } from './api.js';

const messages = {
  valid: 'Verified — Entry Allowed',
  'checked-in': 'Already Checked In',
  unpaid: 'Entry Not Allowed',
  invalid: 'Invalid Ticket',
};

export default function QrScanner() {
  const scannerRef = useRef(null);
  const [result, setResult] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [manualToken, setManualToken] = useState('');
  const [busy, setBusy] = useState(false);

  const verify = async (token) => {
    setBusy(true); setCameraError('');
    try {
      const response = await api('/tickets/verify', { method: 'POST', body: JSON.stringify({ token }) });
      setResult({ ...response, token });
    } catch (error) {
      setResult({ status: 'invalid', message: error.message });
    } finally { setBusy(false); }
  };

  useEffect(() => {
    let active = true;
    let scanner;
    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (!active) return;
      scanner = new Html5Qrcode('vibe-qr-reader');
      scannerRef.current = scanner;
      scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 240, height: 240 } }, async (token) => {
        await scanner.pause(true);
        await verify(token);
        window.setTimeout(() => { try { if (scannerRef.current?.isScanning) scannerRef.current.resume(); } catch {} }, 4500);
      }, () => {}).catch((error) => { if (active) setCameraError(error?.message || 'Camera permission is unavailable.'); });
    }).catch(() => setCameraError('The QR scanner could not be loaded. Use manual token entry below.'));
    return () => {
      active = false;
      if (scannerRef.current?.isScanning) scannerRef.current.stop().catch(() => {});
    };
  }, []);

  const checkIn = async () => {
    setBusy(true); setCameraError('');
    try {
      const response = await api('/tickets/check-in', { method: 'POST', body: JSON.stringify({ token: result.token }) });
      setResult({ ...result, ...response });
    } catch (error) {
      setCameraError(error.message);
      if (error.message.includes('Already Checked In')) setResult({ ...result, status: 'checked-in', message: 'Already Checked In' });
    } finally { setBusy(false); }
  };
  const submitManual = async (event) => { event.preventDefault(); await verify(manualToken.trim()); };

  return <main className="scanner-page"><div className="scanner-content"><div className="section-index">VIBECODING 2026 / DOOR CHECK-IN</div><h1>Scan in.<br /><span>Make it count.</span></h1><p>Point the camera at the QR code on a team ticket.</p><div className="scanner-frame"><div id="vibe-qr-reader" /><div className="scanner-corners"><i /><i /><i /><i /></div></div>{cameraError && <p className="scanner-error">{cameraError}</p>}{busy && <div className="scanner-status"><span className="spinner" /> Verifying ticket…</div>}{result && <div className={`scan-result scan-${result.status}`}><div>{result.status === 'valid' ? <Check /> : result.status === 'checked-in' ? <BadgeCheck /> : <X />}</div><section><strong>{messages[result.status] || messages.invalid}</strong><p>{result.registration?.teamName || result.message || 'No registration found for this ticket.'}</p>{result.registration?.leader && <small>{result.registration.leader.name} · {result.registration.registrationId}</small>}</section>{result.status === 'valid' && <button className="button button-lime" disabled={busy} onClick={checkIn}>Confirm entry <Check size={15} /></button>}</div>}<form className="manual-ticket" onSubmit={submitManual}><label htmlFor="ticket-token">Camera trouble? Enter ticket token</label><div><input id="ticket-token" value={manualToken} onChange={(e) => setManualToken(e.target.value)} placeholder="Paste secure ticket token" /><button className="button button-dark" disabled={busy || manualToken.trim().length < 24}>Verify</button></div></form><p className="scanner-note"><ShieldCheck size={14} /> Only paid registrations can be checked in. Each ticket is single-use.</p></div></main>;
}
