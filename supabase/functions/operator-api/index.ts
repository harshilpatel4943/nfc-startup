import { createClient } from 'npm:@supabase/supabase-js@2.117.3';

const allowedOrigins = new Set(['http://localhost:5173', 'http://127.0.0.1:5173', 'https://trianox-nfc.vercel.app', ...(Deno.env.get('OPERATOR_ORIGINS') ?? '').split(',').filter(Boolean)]);
const guestOrigins = new Set(['http://localhost:5174', 'http://127.0.0.1:5174', 'https://nfc-startup-snowy.vercel.app', ...(Deno.env.get('RESTAURANT_ORIGINS') ?? '').split(',').filter(Boolean)]);
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, options);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function check(error: any) { if (error) throw new Error(error.message); }
function text(value: unknown, name: string, max = 120, required = false): string {
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) throw new Error(`Enter a valid ${name}.`);
  return value.trim();
}
function number(value: unknown, name: string, min = 0, max = 99999999) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new Error(`Enter a valid ${name}.`);
  return value;
}
function date(value: unknown, required = false) {
  if (!value && !required) return '';
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || new Date(value).toISOString().slice(0, 10) !== value) throw new Error('Enter a valid date.');
  return value;
}
function profile(input: any, creating: boolean) {
  const data = {
    name: text(input.name, 'restaurant name', 120, true), owner: text(input.owner, 'admin name', 120, true),
    email: text(input.email, 'admin email', 254, true).toLowerCase(), city: text(input.city, 'city', 100, true),
    address: text(input.address, 'address', 300, true), phone: text(input.phone ?? '', 'phone', 32),
    whatsapp: text(input.whatsapp ?? input.phone ?? '', 'WhatsApp', 32), category: text(input.category, 'category', 50, true),
    cuisine: text(input.cuisine ?? '', 'cuisine', 120), tableLimit: number(input.tableLimit, 'table limit', 1, 500),
    status: input.status ?? 'active', monthlyBill: creating ? number(input.monthlyBill, 'monthly fee') : undefined,
    dueDate: creating ? date(input.dueDate) : undefined,
    requestId: creating ? input.requestId : undefined,
    slug: creating ? `${input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 55) || 'restaurant'}-${crypto.randomUUID().slice(0, 8)}` : undefined,
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) throw new Error('Enter a valid admin email.');
  if (creating && !uuid.test(data.requestId ?? '')) throw new Error('Creation request ID required.');
  if (!Number.isInteger(data.tableLimit) || !['active', 'suspended'].includes(data.status)) throw new Error('Invalid account settings.');
  return data;
}
async function invite(restaurantId: string, origin: string) {
  if (!guestOrigins.has(origin)) throw new Error('Restaurant website origin is not configured.');
  const { data: account, error } = await db.from('restaurant_accounts').select('*, restaurants(slug)').eq('restaurant_id', restaurantId).single(); check(error);
  if (account.invited_at && Date.now() - Date.parse(account.invited_at) < 60000 && account.invite_status === 'pending') throw new Error('Wait a minute before resending the invitation.');
  let existing: any;
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 }); check(error);
    existing = data.users.find(user => user.email?.toLowerCase() === account.admin_email);
    if (existing || data.users.length < 200) break;
  }
  let user = existing;
  let status = existing?.email_confirmed_at ? 'accepted' : 'pending';
  if (status === 'pending') {
    const redirectTo = `${origin}/auth?restaurant=${encodeURIComponent(account.restaurants.slug)}&setup=1`;
    const { data, error } = await db.auth.admin.inviteUserByEmail(account.admin_email, { redirectTo });
    if (error) {
      await db.from('restaurant_accounts').update({ invite_status: 'failed', invite_error: error.message }).eq('restaurant_id', restaurantId).eq('access_version', account.access_version);
      throw new Error(error.message);
    }
    user = data.user;
  }
  if (!user) throw new Error('The admin account could not be created.');
  const assigned = await db.rpc('operator_assign_restaurant_admin', { p_id: restaurantId, p_email: account.admin_email, p_user: user.id, p_status: status, p_version: account.access_version }); check(assigned.error);
  return status;
}

Deno.serve(async request => {
  const origin = request.headers.get('origin') ?? '';
  const cors = { 'Access-Control-Allow-Origin': allowedOrigins.has(origin) ? origin : '', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin' };
  const response = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
  if (origin && !allowedOrigins.has(origin)) return response({ error: 'Origin not allowed.' }, 403);
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (request.method !== 'POST') return response({ error: 'POST required.' }, 405);
  try {
    const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) return response({ error: 'Sign in required.' }, 401);
    const { data: auth, error: authError } = await db.auth.getUser(token);
    if (authError || !auth.user) return response({ error: 'Sign in required.' }, 401);
    const { data: operator, error: roleError } = await db.from('platform_operators').select('user_id').eq('user_id', auth.user.id).maybeSingle();
    if (roleError || !operator) return response({ error: 'Trianox operator access required.' }, 403);
    const raw = await request.text();
    if (raw.length > 32000) return response({ error: 'Request too large.' }, 413);
    const body = JSON.parse(raw);
    const { action, id } = body;
    if (action !== 'list' && action !== 'create' && !uuid.test(id ?? '')) throw new Error('Choose a valid restaurant.');
    if (action === 'list') {
      const [accounts, payments] = await Promise.all([
        db.from('restaurant_accounts').select('*, restaurants(*)').order('created_at', { ascending: false }),
        db.from('restaurant_payments').select('*').order('paid_date', { ascending: false }),
      ]);
      check(accounts.error); check(payments.error);
      return response({ venues: accounts.data?.map(a => ({ ...a, payments: payments.data?.filter(p => p.restaurant_id === a.restaurant_id) })) });
    }
    if (action === 'create' || action === 'save') {
      const { data: restaurantId, error } = await db.rpc('operator_save_restaurant', { p_id: action === 'create' ? null : id, p_data: profile(body.data, action === 'create') }); check(error);
      let inviteError: string | undefined;
      if (action === 'create') {
        const state = await db.from('restaurant_accounts').select('invite_status').eq('restaurant_id',restaurantId).single(); check(state.error);
        if (['not_sent','failed'].includes(state.data.invite_status)) {
          try { await invite(restaurantId, body.guestOrigin); } catch (error) { inviteError = (error as Error).message; }
        }
      }
      return response({ id: restaurantId, inviteError });
    }
    if (action === 'invite') return response({ inviteStatus: await invite(id, body.guestOrigin) });
    if (action === 'revoke') {
      const result = await db.rpc('operator_revoke_restaurant_admin', { p_id: id }); check(result.error);
      return response({ ok: true });
    }
    if (action === 'payment') {
      const input = body.data;
      if (!uuid.test(input.requestId ?? '')) throw new Error('Payment request ID required.');
      const data = { requestId: input.requestId, amount: number(input.amount, 'payment amount', 0.01), paidDate: date(input.paidDate, true), nextDueDate: date(input.nextDueDate), paymentMethod: input.paymentMethod, paymentReference: text(input.paymentReference ?? '', 'payment reference', 250) };
      if (!['UPI', 'Cash', 'Bank transfer', 'Card'].includes(data.paymentMethod)) throw new Error('Choose a payment method.');
      const result = await db.rpc('operator_record_payment', { p_id: id, p_data: data, p_actor: auth.user.id }); check(result.error);
      return response({ id: result.data });
    }
    if (action === 'billing') {
      const data = { monthly_fee: number(body.data.amount, 'monthly fee'), due_date: date(body.data.dueDate) || null, billing_cycle: body.data.billingCycle };
      if (!['Monthly', 'Quarterly', 'Annual'].includes(data.billing_cycle)) throw new Error('Choose a billing cycle.');
      const result = await db.from('restaurant_accounts').update(data).eq('restaurant_id', id); check(result.error);
      return response({ ok: true });
    }
    return response({ error: 'Unknown action.' }, 400);
  } catch (error) { return response({ error: error instanceof Error ? error.message : 'The action could not be completed.' }, 400); }
});
