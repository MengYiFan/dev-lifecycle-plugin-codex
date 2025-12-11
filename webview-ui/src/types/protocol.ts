export type StageKey =
  | 'prd'
  | 'design'
  | 'meegle'
  | 'backendPlan'
  | 'frontendPlan'
  | 'development'
  | 'integration'
  | 'smoke'
  | 'preTest'
  | 'test'
  | 'acceptance'
  | 'stageAcceptance'
  | 'testReport'
  | 'launch'
  | 'regression';

export interface LifecycleStage {
  key: StageKey;
  label: string;
  required: boolean;
  type: 'link' | 'number' | 'status' | 'radio' | 'final';
}

export interface LifecycleData {
  prd?: string;
  design?: string;
  meegle?: number;
  backendPlan?: string;
  frontendPlan?: string;
  testReport?: string;
  status: Record<StageKey, 'pending' | 'done' | 'locked'>;
  radio: Partial<Record<'integration' | 'smoke' | 'test', 'done' | 'skip' | ''>>;
  currentStage: StageKey;
  locked: boolean;
}

export interface BranchInfo {
  name: string;
  isFeature: boolean;
  meegleId?: string;
  brief?: string;
}

export interface InitPayload {
  branchInfo: BranchInfo;
  stages: LifecycleStage[];
  lifecycle: LifecycleData;
}

export type HostMessage =
  | { type: 'init'; payload: InitPayload }
  | { type: 'lifecycleUpdated'; payload: LifecycleData };

export type WebviewMessage =
  | { type: 'ready' }
  | { type: 'updateField'; field: keyof LifecycleData; value: unknown }
  | { type: 'updateRadio'; key: 'integration' | 'smoke' | 'test'; value: 'done' | 'skip' | '' }
  | { type: 'advanceStage'; stage: StageKey }
  | { type: 'gitAction'; action: 'commit' | 'testTag' | 'stageTag' }
  | {
      type: 'createBranch';
      payload: { prd: string; design?: string; meegleId: string; baseBranch: string };
    }
  | { type: 'resetLifecycle' };
