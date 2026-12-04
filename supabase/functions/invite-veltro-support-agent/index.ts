import { createClient } from 'npm:@supabase/supabase-js@2';

const allowedOrigins = new Set([
  'https://veltro.com.ng',
  'https://www.veltro.com.ng',
  ...(Deno.env.get('APP_ALLOWED_REDIRECT_ORIGINS') ?? '').split(',').map((value) => value.trim()).filter(Boolean),
]);

function reply(body: Record<string, unknown>, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Access-Control-Allow-Origin': origin,
      'Vary': 'Origin',
      'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Content-Type': 'application/json',
    },
  });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('Origin') ?? '';
  if (request.method === 'OPTIONS') {
    return allowedOrigins.has(origin)
      ? new Response('ok', { headers: { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' } })
      : reply({ error: 'Origin is not allowed' }, 403, 'null');
  }
  if (!allowedOrigins.has(origin)) return reply({ error: 'Origin is not allowed' }, 403, 'null');
  if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405, origin);

  const token = (request.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return reply({ error: 'A signed-in platform administrator is required' }, 401, origin);

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return reply({ error: 'Server Auth configuration is incomplete' }, 500, origin);

  const caller = createClient(url, anonKey, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: callerData, error: callerError } = await caller.auth.getUser(token);
  if (callerError || !callerData.user) return reply({ error: 'Invalid or expired session' }, 401, origin);
  const { data: isAdmin, error: adminCheckError } = await caller.rpc('is_platform_admin');
  if (adminCheckError || isAdmin !== true) return reply({ error: 'Platform administrator access is required' }, 403, origin);

  let input: { email?: unknown };
  try { input = await request.json(); } catch { return reply({ error: 'Request body must be valid JSON' }, 400, origin); }
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (email !== 'customer@veltro.com') return reply({ error: 'Only the configured Veltro support address can be invited' }, 400, origin);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: usersData, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (usersError) return reply({ error: 'Unable to check existing Auth users' }, 500, origin);
  let target = usersData.users.find((candidate) => candidate.email?.toLowerCase() === email) ?? null;

  if (!target) {
    const redirectTo = new URL('/login', origin);
    redirectTo.searchParams.set('support_invite', '1');
    const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: redirectTo.toString(), data: { account_type: 'veltro_support' } });
    if (inviteError || !invited.user) return reply({ error: 'The support invitation could not be sent. Check Supabase Auth email delivery and retry.' }, 502, origin);
    target = invited.user;
  }

  const { data: memberships, error: membershipError } = await admin
    .from('organization_memberships')
    .select('id')
    .eq('user_id', target.id)
    .limit(1);
  if (membershipError) return reply({ error: 'Unable to verify that this account is separate from business workspaces' }, 500, origin);
  if (memberships?.length) return reply({ error: 'This email already belongs to a business workspace. For security, use a dedicated support-only Auth account instead of converting an existing business user.' }, 409, origin);

  const { error: agentError } = await admin.from('veltro_support_agents').upsert({
    user_id: target.id,
    email,
    is_active: true,
  }, { onConflict: 'user_id' });
  if (agentError) return reply({ error: 'The support identity was found, but support access could not be provisioned' }, 500, origin);

  return reply({
    status: 'ready',
    email,
    invitationSent: !usersData.users.some((candidate) => candidate.email?.toLowerCase() === email),
    message: 'Support-only access is provisioned. The user must sign in through the invited Auth account and set a private password.',
  }, 200, origin);
});
