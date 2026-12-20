export function buildUpiPaymentUri({ upiId, amountPaise, registrationId }) {
  const uri = new URL('upi://pay');
  uri.searchParams.set('pa', upiId);
  uri.searchParams.set('pn', 'Hacknova 2K27 ANITS');
  uri.searchParams.set('am', (amountPaise / 100).toFixed(2));
  uri.searchParams.set('cu', 'INR');
  uri.searchParams.set('tn', `Team ${registrationId}`);
  return uri.toString();
}
