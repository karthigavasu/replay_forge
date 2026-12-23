export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: [];
};

type WorkspaceRow = { id: string; name: string; created_by: string; created_at: string; updated_at: string };
type MembershipRow = { workspace_id: string; user_id: string; role: 'owner' | 'admin' | 'member' | 'viewer'; created_at: string; updated_at: string };
type InvestigationRow = { id: string; workspace_id: string; created_by: string; title: string; report: string; repository_url: string | null; status: 'open' | 'in_progress' | 'resolved' | 'archived'; priority: 'low' | 'normal' | 'high' | 'urgent'; created_at: string; updated_at: string };
type RunRow = { id: string; workspace_id: string; investigation_id: string; requested_by: string | null; kind: 'manual' | 'browser_replay' | 'diagnosis' | 'verification'; status: 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled'; summary: string | null; started_at: string | null; finished_at: string | null; created_at: string; updated_at: string };
type ReplayRow = { id: string; workspace_id: string; investigation_id: string; run_id: string; status: RunRow['status']; browser: string | null; viewport: Json; started_at: string | null; finished_at: string | null; created_at: string; updated_at: string };
type ArtifactRow = { id: string; workspace_id: string; investigation_id: string; replay_id: string | null; uploaded_by: string | null; object_path: string; file_name: string; media_type: string; byte_size: number; sha256: string | null; created_at: string; updated_at: string };
type DiagnosisRow = { id: string; workspace_id: string; investigation_id: string; run_id: string; provider: string; model: string; status: 'queued' | 'running' | 'succeeded' | 'failed'; summary: string | null; details: Json; confidence: number | null; created_at: string; updated_at: string };
type SuggestionRow = { id: string; workspace_id: string; investigation_id: string; diagnosis_id: string; created_by: string | null; title: string; explanation: string | null; file_path: string | null; patch_text: string | null; status: 'proposed' | 'accepted' | 'rejected' | 'applied' | 'verified'; created_at: string; updated_at: string };
type TestRunRow = { id: string; workspace_id: string; investigation_id: string; run_id: string; suggestion_id: string | null; requested_by: string | null; status: 'queued' | 'running' | 'passed' | 'failed' | 'cancelled'; command: string | null; summary: string | null; started_at: string | null; finished_at: string | null; created_at: string; updated_at: string };
type AuditRow = { id: string; workspace_id: string; actor_id: string | null; record_type: string; record_id: string; action: string; metadata: Json; created_at: string };

export type Database = {
  public: {
    Tables: {
      workspaces: Table<WorkspaceRow, Pick<WorkspaceRow, 'name' | 'created_by'>>;
      workspace_memberships: Table<MembershipRow, Pick<MembershipRow, 'workspace_id' | 'user_id' | 'role'>>;
      investigations: Table<InvestigationRow, Pick<InvestigationRow, 'workspace_id' | 'created_by' | 'title' | 'report'> & Partial<Pick<InvestigationRow, 'repository_url' | 'status' | 'priority'>>>;
      investigation_runs: Table<RunRow, Pick<RunRow, 'workspace_id' | 'investigation_id' | 'kind'> & Partial<Pick<RunRow, 'requested_by' | 'status' | 'summary' | 'started_at' | 'finished_at'>>>;
      browser_replays: Table<ReplayRow, Pick<ReplayRow, 'workspace_id' | 'investigation_id' | 'run_id'> & Partial<Pick<ReplayRow, 'status' | 'browser' | 'viewport' | 'started_at' | 'finished_at'>>>;
      evidence_artifacts: Table<ArtifactRow, Pick<ArtifactRow, 'workspace_id' | 'investigation_id' | 'object_path' | 'file_name' | 'media_type' | 'byte_size'> & Partial<Pick<ArtifactRow, 'replay_id' | 'uploaded_by' | 'sha256'>>>;
      ai_diagnoses: Table<DiagnosisRow, Pick<DiagnosisRow, 'workspace_id' | 'investigation_id' | 'run_id' | 'provider' | 'model'> & Partial<Pick<DiagnosisRow, 'status' | 'summary' | 'details' | 'confidence'>>>;
      fix_suggestions: Table<SuggestionRow, Pick<SuggestionRow, 'workspace_id' | 'investigation_id' | 'diagnosis_id' | 'title'> & Partial<Pick<SuggestionRow, 'created_by' | 'explanation' | 'file_path' | 'patch_text' | 'status'>>>;
      test_runs: Table<TestRunRow, Pick<TestRunRow, 'workspace_id' | 'investigation_id' | 'run_id'> & Partial<Pick<TestRunRow, 'suggestion_id' | 'requested_by' | 'status' | 'command' | 'summary' | 'started_at' | 'finished_at'>>>;
      audit_events: Table<AuditRow, Pick<AuditRow, 'workspace_id' | 'record_type' | 'record_id' | 'action'> & Partial<Pick<AuditRow, 'actor_id' | 'metadata'>>>;
    };
    Views: Record<string, never>;
    Functions: {
      create_workspace_for_current_user: {
        Args: { requested_name: string };
        Returns: WorkspaceRow[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Investigation = Database['public']['Tables']['investigations']['Row'];
export type Workspace = Database['public']['Tables']['workspaces']['Row'];
export type BrowserReplay = Database['public']['Tables']['browser_replays']['Row'];
export type EvidenceArtifact = Database['public']['Tables']['evidence_artifacts']['Row'];
export type FixSuggestion = Database['public']['Tables']['fix_suggestions']['Row'];
export type TestRun = Database['public']['Tables']['test_runs']['Row'];
export type AiDiagnosis = Database['public']['Tables']['ai_diagnoses']['Row'];
