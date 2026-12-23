import type { User } from '@supabase/supabase-js';
import type { AiDiagnosis, BrowserReplay, EvidenceArtifact, FixSuggestion, Investigation, TestRun, Workspace } from './database.types';
import { supabase } from './supabase';

function client() {
  if (!supabase) throw new Error('Supabase is not configured. Workspace data is unavailable.');
  return supabase;
}

type DatabaseErrorShape = { message?: unknown; code?: unknown; details?: unknown; hint?: unknown };
function queryError(label: string, error: unknown): Error {
  const failure = error && typeof error === 'object' ? error as DatabaseErrorShape : {};
  const parts = [`${label} failed`, typeof failure.code === 'string' ? `(${failure.code})` : '', typeof failure.message === 'string' ? failure.message : String(error)].filter(Boolean);
  if (typeof failure.details === 'string' && failure.details) parts.push(`Details: ${failure.details}`);
  if (typeof failure.hint === 'string' && failure.hint) parts.push(`Hint: ${failure.hint}`);
  return new Error(parts.join(' — '));
}

const workspaceProvisioning = new Map<string, Promise<Workspace>>();

export async function ensureUserWorkspace(user: User): Promise<Workspace> {
  const pending = workspaceProvisioning.get(user.id);
  if (pending) return pending;
  const task = loadUserWorkspace(user);
  workspaceProvisioning.set(user.id, task);
  try {
    return await task;
  } finally {
    if (workspaceProvisioning.get(user.id) === task) workspaceProvisioning.delete(user.id);
  }
}

async function loadUserWorkspace(user: User): Promise<Workspace> {
  const db = client();
  const { data: existing, error: lookupError } = await db
    .from('workspaces')
    .select('id, name, created_by, created_at, updated_at')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (lookupError) throw queryError('Workspace lookup (workspaces SELECT)', lookupError);
  if (existing) return existing;

  const displayName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'My';
  const { data, error } = await db.rpc('create_workspace_for_current_user', {
    requested_name: `${String(displayName).trim().slice(0, 108) || 'My'} Workspace`,
  });
  if (error) throw queryError('Workspace provisioning (create_workspace_for_current_user)', error);
  const created = data?.[0];
  if (!created) throw new Error('Workspace provisioning returned no workspace.');
  return created;
}

export async function listInvestigations(workspaceId: string): Promise<Investigation[]> {
  const { data, error } = await client()
    .from('investigations')
    .select('id, workspace_id, created_by, title, report, repository_url, status, priority, created_at, updated_at')
    .eq('workspace_id', workspaceId)
    .order('updated_at', { ascending: false });
  if (error) throw queryError('Investigation list (investigations SELECT)', error);
  return data;
}

export async function createInvestigation(workspaceId: string, userId: string, report: string, repositoryUrl: string | null = null): Promise<Investigation> {
  const cleanReport = report.trim();
  if (!cleanReport) throw new Error('Enter a bug report before saving the investigation.');
  const title = cleanReport.split(/(?<=[.!?])\s/)[0].slice(0, 200) || cleanReport.slice(0, 200);
  const { data, error } = await client()
    .from('investigations')
    .insert({ workspace_id: workspaceId, created_by: userId, title, report: cleanReport, repository_url: repositoryUrl })
    .select('id, workspace_id, created_by, title, report, repository_url, status, priority, created_at, updated_at')
    .single();
  if (error) throw error;
  return data;
}

export type WorkspaceMetrics = { investigations: number; runs: number; replays: number; testRuns: number };

async function countRows(table: 'investigations' | 'investigation_runs' | 'browser_replays' | 'test_runs', workspaceId: string) {
  const { count, error } = await client().from(table).select('id', { count: 'exact', head: true }).eq('workspace_id', workspaceId);
  if (error) throw queryError(`Workspace metric (${table} COUNT)`, error);
  return count ?? 0;
}

export async function getWorkspaceMetrics(workspaceId: string): Promise<WorkspaceMetrics> {
  const [investigations, runs, replays, testRuns] = await Promise.all([
    countRows('investigations', workspaceId),
    countRows('investigation_runs', workspaceId),
    countRows('browser_replays', workspaceId),
    countRows('test_runs', workspaceId),
  ]);
  return { investigations, runs, replays, testRuns };
}

export type WorkspacePageRecord = AiDiagnosis | BrowserReplay | EvidenceArtifact | FixSuggestion | TestRun;
export type WorkspaceDataPage = 'Browser Replay' | 'Test Runs' | 'Fix Suggestions' | 'Evidence History';
export type BrowserReplayResult = BrowserReplay & { run_summary: string | null; screenshot_url: string | null };

export async function listWorkspacePageRecords(page: WorkspaceDataPage, workspaceId: string): Promise<WorkspacePageRecord[]> {
  const db = client();
  if (page === 'Browser Replay') {
    const { data, error } = await db.from('browser_replays').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false });
    if (error) throw error;
    if (!data.length) return [];
    const ids = data.map(row => row.id);
    const [{ data: runs, error: runError }, { data: artifacts, error: artifactError }] = await Promise.all([
      db.from('investigation_runs').select('id, summary').in('id', data.map(row => row.run_id)),
      db.from('evidence_artifacts').select('replay_id, object_path').eq('workspace_id', workspaceId).in('replay_id', ids),
    ]);
    if (runError) throw runError;
    if (artifactError) throw artifactError;
    const runSummaries = new Map(runs.map(row => [row.id, row.summary]));
    const artifactByReplay = new Map(artifacts.filter(row => row.replay_id).map(row => [row.replay_id!, row.object_path]));
    return await Promise.all(data.map(async row => {
      const path = artifactByReplay.get(row.id);
      const signed = path ? await db.storage.from('replayforge-evidence').createSignedUrl(path, 3600) : null;
      if (signed?.error) throw signed.error;
      return { ...row, run_summary: runSummaries.get(row.run_id) ?? null, screenshot_url: signed?.data.signedUrl ?? null } as BrowserReplayResult;
    }));
  }
  if (page === 'Test Runs') {
    const { data, error } = await db.from('test_runs').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  }
  if (page === 'Fix Suggestions') {
    const [diagnoses, suggestions] = await Promise.all([
      db.from('ai_diagnoses').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
      db.from('fix_suggestions').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
    ]);
    if (diagnoses.error) throw diagnoses.error;
    if (suggestions.error) throw suggestions.error;
    return [...diagnoses.data, ...suggestions.data];
  }
  const { data, error } = await db.from('evidence_artifacts').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}
