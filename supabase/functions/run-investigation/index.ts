import { createClient } from 'npm:@supabase/supabase-js@2.120.1';
import { chromium } from 'npm:playwright-core@1.66.1';

const corsHeaders = { 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200, origin = '') => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Access-Control-Allow-Origin': origin, 'Content-Type': 'application/json' } });

function privateAddress(address: string): boolean {
  const ip = address.toLowerCase().replace(/^\[|\]$/g, '');
  const mappedV4 = ip.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/)?.[1];
  if (mappedV4) return privateAddress(mappedV4);
  if (ip.includes(':')) return ip.startsWith('::') || ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:') || ip.startsWith('fec0:') || ip.startsWith('ff') || ip.startsWith('2001:db8:');
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some(value => !Number.isInteger(value) || value < 0 || value > 255)) return false;
  const [a, b] = parts;
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 0 || b === 168)) || (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19 || (b === 51 && parts[2] === 100))) || (a === 203 && b === 0 && parts[2] === 113) || a >= 224;
}

function publicHttpUrl(value: unknown): URL {
  if (typeof value !== 'string' || value.length > 2048) throw new Error('Enter a valid public website URL.');
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Only public HTTP or HTTPS website URLs are allowed.');
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || privateAddress(host)) throw new Error('Private and local network addresses are blocked.');
  return url;
}

async function validateRemoteUrl(value: string): Promise<URL> {
  const url = publicHttpUrl(value);
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (/^[\d.:]+$/.test(host)) return url;
  const answers: string[] = [];
  try { answers.push(...await Deno.resolveDns(host, 'A')); } catch { /* AAAA-only and DNS failures are handled below. */ }
  try { answers.push(...await Deno.resolveDns(host, 'AAAA')); } catch { /* A-only host. */ }
  if (!answers.length || answers.some(privateAddress)) throw new Error('Website resolves to a private or unavailable network address.');
  return url;
}

function requiredEnv(name: string): string {
  const value = Deno.env.get(name)?.trim();
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
}

Deno.serve(async (request) => {
  const origin = request.headers.get('origin') ?? '';
  const allowedOrigin = Deno.env.get('APP_ORIGIN') ?? '';
  if (request.method === 'OPTIONS') return new Response('ok', { headers: { ...corsHeaders, 'Access-Control-Allow-Origin': origin === allowedOrigin ? origin : 'null' } });
  if (request.method !== 'POST' || !allowedOrigin || origin !== allowedOrigin) return json({ error: 'Request origin or method is not allowed.' }, 403, allowedOrigin);
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return json({ error: 'Sign in is required.' }, 401, allowedOrigin);
  let supabaseUrl: string;
  let serviceKey: string;
  let publicKey: string;
  let endpoint: string;
  try {
    supabaseUrl = requiredEnv('SUPABASE_URL');
    serviceKey = requiredEnv('SUPABASE_SERVICE_ROLE_KEY');
    publicKey = requiredEnv('SUPABASE_ANON_KEY');
    endpoint = requiredEnv('BROWSERLESS_WS_ENDPOINT');
    const endpointUrl = new URL(endpoint);
    if (endpointUrl.protocol !== 'wss:' || endpointUrl.username || endpointUrl.password) throw new Error('BROWSERLESS_WS_ENDPOINT must be a secure wss:// endpoint without embedded basic credentials.');
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Server configuration is incomplete.' }, 503, allowedOrigin);
  }
  const authClient = createClient(supabaseUrl, publicKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) return json({ error: 'Session is invalid or expired.' }, 401, allowedOrigin);

  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > 16384) return json({ error: 'Request body is too large.' }, 413, allowedOrigin);
  let input: { workspace_id?: string; investigation_id?: string; target_url?: string };
  try {
    const body = new Uint8Array(await request.arrayBuffer());
    if (body.byteLength > 16384) return json({ error: 'Request body is too large.' }, 413, allowedOrigin);
    input = JSON.parse(new TextDecoder().decode(body));
  } catch { return json({ error: 'Invalid request body.' }, 400, allowedOrigin); }
  if (!input || typeof input !== 'object') return json({ error: 'Invalid request body.' }, 400, allowedOrigin);
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const workspaceId = input.workspace_id;
  const investigationId = input.investigation_id;
  if (!workspaceId || !investigationId || !uuid.test(workspaceId) || !uuid.test(investigationId)) return json({ error: 'Workspace or investigation ID is invalid.' }, 400, allowedOrigin);
  let target: URL;
  try { target = await validateRemoteUrl(input.target_url ?? ''); } catch (error) { return json({ error: error instanceof Error ? error.message : 'Invalid website URL.' }, 400, allowedOrigin); }
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data: workspace, error: workspaceError } = await admin.from('workspaces').select('id, deleted_at').eq('id', workspaceId).maybeSingle();
  if (workspaceError) return json({ error: 'Workspace could not be verified.' }, 500, allowedOrigin);
  if (!workspace || workspace.deleted_at) return json({ error: 'Workspace is unavailable or archived.' }, 404, allowedOrigin);
  const { data: membership, error: membershipError } = await admin.from('workspace_memberships').select('role').eq('workspace_id', workspaceId).eq('user_id', authData.user.id).maybeSingle();
  if (membershipError) return json({ error: 'Workspace membership could not be verified.' }, 500, allowedOrigin);
  if (!membership || !['owner', 'admin', 'member'].includes(membership.role)) return json({ error: 'You do not have permission to run an investigation in this workspace.' }, 403, allowedOrigin);
  const { data: investigation, error: investigationError } = await admin.from('investigations').select('id, workspace_id').eq('id', investigationId).eq('workspace_id', workspaceId).maybeSingle();
  if (investigationError) return json({ error: 'Investigation ownership could not be verified.' }, 500, allowedOrigin);
  if (!investigation) return json({ error: 'Investigation was not found in this workspace.' }, 404, allowedOrigin);
  const { count: activeRuns, error: activeRunsError } = await admin.from('investigation_runs').select('id', { count: 'exact', head: true }).eq('requested_by', authData.user.id).in('status', ['queued', 'running']).gte('created_at', new Date(Date.now() - 10 * 60_000).toISOString());
  if (activeRunsError) return json({ error: 'Current run limits could not be checked.' }, 500, allowedOrigin);
  if ((activeRuns ?? 0) >= 1) return json({ error: 'You already have a browser investigation running. Wait for it to finish before starting another.' }, 429, allowedOrigin);
  const { count: recentRuns, error: recentRunsError } = await admin.from('investigation_runs').select('id', { count: 'exact', head: true }).eq('requested_by', authData.user.id).gte('created_at', new Date(Date.now() - 60 * 60_000).toISOString());
  if (recentRunsError) return json({ error: 'Recent run limits could not be checked.' }, 500, allowedOrigin);
  if ((recentRuns ?? 0) >= 10) return json({ error: 'Browser run limit reached. Try again later.' }, 429, allowedOrigin);

  const { data: run, error: runInsertError } = await admin.from('investigation_runs').insert({ workspace_id: workspaceId, investigation_id: investigationId, requested_by: authData.user.id, kind: 'browser_replay', status: 'queued' }).select('id').single();
  if (runInsertError) return json({ error: 'Could not start the browser run.' }, 500, allowedOrigin);
  const { data: replay, error: replayInsertError } = await admin.from('browser_replays').insert({ workspace_id: workspaceId, investigation_id: investigationId, run_id: run.id, status: 'queued', browser: 'Chromium', viewport: { width: 1365, height: 900 } }).select('id').single();
  if (replayInsertError) {
    await admin.from('investigation_runs').update({ status: 'failed', summary: 'Replay record creation failed.', finished_at: new Date().toISOString() }).eq('id', run.id);
    return json({ error: 'Could not initialize the browser replay.' }, 500, allowedOrigin);
  }
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  let requestCount = 0;
  let browser;
  let killTimer: number | undefined;
  try {
    const startedAt = new Date().toISOString();
    const { error: markRunningError } = await admin.from('investigation_runs').update({ status: 'running', started_at: startedAt }).eq('id', run.id);
    const { error: markReplayRunningError } = await admin.from('browser_replays').update({ status: 'running', started_at: startedAt }).eq('id', replay.id);
    if (markRunningError || markReplayRunningError) throw new Error('Could not persist the running status.');
    browser = await chromium.connectOverCDP(endpoint, { timeout: 15000 });
    killTimer = setTimeout(() => { void browser?.close().catch(() => undefined); }, 50_000);
    const context = await browser.newContext({ viewport: { width: 1365, height: 900 }, acceptDownloads: false, serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.route('**/*', async route => {
      requestCount += 1;
      if (requestCount > 120) { if (failedRequests.length < 30) failedRequests.push('Additional requests blocked: per-run request limit reached.'); await route.abort('blockedbyclient'); return; }
      try { await validateRemoteUrl(route.request().url()); await route.continue(); }
      catch { if (failedRequests.length < 30) failedRequests.push(`${route.request().method()} ${route.request().url()} (blocked private/local address)`.slice(0, 1000)); await route.abort('blockedbyclient'); }
    });
    page.on('console', message => { if (message.type() === 'error' && consoleErrors.length < 30) consoleErrors.push(message.text().slice(0, 1000)); });
    page.on('requestfailed', req => { if (failedRequests.length < 30) failedRequests.push(`${req.method()} ${req.url()} (${req.failure()?.errorText ?? 'failed'})`.slice(0, 1200)); });
    const response = await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForTimeout(800);
    const screenshot = await page.screenshot({ type: 'png', fullPage: false, animations: 'disabled', timeout: 7000 });
    if (screenshot.byteLength < 8 || screenshot.byteLength > 12 * 1024 * 1024) throw new Error('Screenshot exceeded the 12 MiB evidence limit.');
    const finalUrl = page.url();
    const title = await page.title().catch(() => '');
    const result = { final_url: finalUrl.slice(0, 2000), page_title: title.slice(0, 500), http_status: response?.status() ?? null, console_errors: consoleErrors.slice(0, 8).map(item => item.slice(0, 400)), failed_requests: failedRequests.slice(0, 8).map(item => item.slice(0, 500)), captured_at: new Date().toISOString() };
    const screenshotId = crypto.randomUUID();
    const screenshotName = 'page.png';
    const screenshotPath = `${workspaceId}/${investigationId}/${screenshotId}/${screenshotName}`;
    const { error: artifactError } = await admin.from('evidence_artifacts').insert({ id: screenshotId, workspace_id: workspaceId, investigation_id: investigationId, replay_id: replay.id, uploaded_by: authData.user.id, object_path: screenshotPath, file_name: screenshotName, media_type: 'image/png', byte_size: screenshot.byteLength });
    if (artifactError) throw new Error(`Screenshot metadata failed: ${artifactError.message}`);
    const { error: uploadError } = await admin.storage.from('replayforge-evidence').upload(screenshotPath, screenshot, { contentType: 'image/png', upsert: false });
    if (uploadError) { await admin.from('evidence_artifacts').delete().eq('id', screenshotId); throw new Error(`Screenshot storage failed: ${uploadError.message}`); }
    const summary = JSON.stringify(result);
    const { error: replayUpdateError } = await admin.from('browser_replays').update({ status: 'succeeded', finished_at: new Date().toISOString() }).eq('id', replay.id);
    const { error: runUpdateError } = await admin.from('investigation_runs').update({ status: 'succeeded', summary, finished_at: new Date().toISOString() }).eq('id', run.id);
    if (replayUpdateError || runUpdateError) throw new Error('Browser evidence was stored, but final run status could not be saved.');
    await context.close();
    return json({ run_id: run.id, replay_id: replay.id, result }, 200, allowedOrigin);
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 2000) : 'Browser run failed.';
    await admin.from('browser_replays').update({ status: 'failed', finished_at: new Date().toISOString() }).eq('id', replay.id);
    await admin.from('investigation_runs').update({ status: 'failed', summary: JSON.stringify({ error: message, console_errors: consoleErrors.slice(0, 5).map(item => item.slice(0, 300)), failed_requests: failedRequests.slice(0, 5).map(item => item.slice(0, 300)) }), finished_at: new Date().toISOString() }).eq('id', run.id);
    return json({ error: message, run_id: run.id }, 502, allowedOrigin);
  } finally { if (killTimer !== undefined) clearTimeout(killTimer); await browser?.close().catch(() => undefined); }
});
