import * as vscode from 'vscode';
import { LIFECYCLE_STAGES, StageKey } from '../utils/constants';

export type RadioChoice = 'done' | 'skip' | '';
export interface LifecycleData {
  prd?: string;
  design?: string;
  meegle?: number;
  backendPlan?: string;
  frontendPlan?: string;
  testReport?: string;
  status: Record<StageKey, 'pending' | 'done' | 'locked'>;
  radio: Partial<Record<'integration' | 'smoke' | 'test', RadioChoice>>;
  currentStage: StageKey;
  locked: boolean;
}

const STORAGE_KEY = 'klLifecycleStore';

export class LifecycleStore {
  constructor(private readonly memento: vscode.Memento) {}

  public getLifecycle(branch: string): LifecycleData {
    const store = this.memento.get<Record<string, LifecycleData>>(STORAGE_KEY, {});
    if (store[branch]) {
      return store[branch];
    }

    const initialStatus = LIFECYCLE_STAGES.reduce<Record<StageKey, 'pending' | 'done' | 'locked'>>(
      (acc, stage, index) => {
        acc[stage.key] = index === 0 ? 'pending' : 'locked';
        return acc;
      },
      {} as Record<StageKey, 'pending' | 'done' | 'locked'>
    );

    const fresh: LifecycleData = {
      status: initialStatus,
      radio: {},
      currentStage: LIFECYCLE_STAGES[0].key,
      locked: false
    };
    return fresh;
  }

  public setLifecycle(branch: string, data: LifecycleData): void {
    const store = this.memento.get<Record<string, LifecycleData>>(STORAGE_KEY, {});
    store[branch] = data;
    this.memento.update(STORAGE_KEY, store);
  }

  public resetBranch(branch: string): void {
    const store = this.memento.get<Record<string, LifecycleData>>(STORAGE_KEY, {});
    delete store[branch];
    this.memento.update(STORAGE_KEY, store);
  }

  public advance(branch: string, target: StageKey): LifecycleData {
    const data = this.getLifecycle(branch);
    if (data.locked) {
      return data;
    }
    const currentIndex = LIFECYCLE_STAGES.findIndex((s) => s.key === data.currentStage);
    const targetIndex = LIFECYCLE_STAGES.findIndex((s) => s.key === target);
    if (targetIndex !== currentIndex) {
      throw new Error('E003');
    }

    data.status[target] = 'done';
    if (targetIndex + 1 < LIFECYCLE_STAGES.length) {
      const next = LIFECYCLE_STAGES[targetIndex + 1];
      data.status[next.key] = 'pending';
      data.currentStage = next.key;
    } else {
      data.locked = true;
    }
    this.setLifecycle(branch, data);
    return data;
  }

  public updateField(branch: string, field: keyof LifecycleData, value: unknown): LifecycleData {
    const data = this.getLifecycle(branch);
    if (data.locked) {
      return data;
    }
    if (field === 'meegle' && typeof value === 'string') {
      data.meegle = Number(value);
    } else {
      // @ts-expect-error dynamic assignment
      data[field] = value;
    }
    this.setLifecycle(branch, data);
    return data;
  }

  public updateRadio(branch: string, key: 'integration' | 'smoke' | 'test', value: RadioChoice): LifecycleData {
    const data = this.getLifecycle(branch);
    if (data.locked) {
      return data;
    }
    data.radio[key] = value;
    this.setLifecycle(branch, data);
    return data;
  }
}
