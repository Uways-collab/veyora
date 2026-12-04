Deno.serve((request: Request) => {
  const origin = request.headers.get('Origin') ?? '';
  const allowed = origin === 'https://veltro.com.ng' || origin === 'https://www.veltro.com.ng';
  const headers = new Headers({
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  });
  if (allowed) headers.set('Access-Control-Allow-Origin', origin);
  if (request.method === 'OPTIONS') return new Response('ok', { status: 200, headers });
  return new Response(JSON.stringify({
    error: 'Invoice scanning has been retired in Veltro. Use Business Intelligence for operational insights.',
    code: 'INVOICE_SCANNER_RETIRED',
  }), { status: 410, headers });
});
