import React, { Fragment, useCallback, useMemo, useState } from 'react';
import { Listbox, Transition } from '@headlessui/react';
import { CheckIcon, ChevronUpDownIcon, SparklesIcon } from '@heroicons/react/24/solid';
import { StageCard } from './components/StageCard';
import { useVSCode } from './hooks/useVSCode';
import type { BranchInfo, HostMessage, InitPayload, LifecycleData, LifecycleStage } from './types/protocol';

const baseBranches = ['master', 'main'];

const stageOrderKey = () => [
  'prd',
  'design',
  'meegle',
  'backendPlan',
  'frontendPlan',
  'development',
  'integration',
  'smoke',
  'preTest',
  'test',
  'acceptance',
  'stageAcceptance',
  'testReport',
  'launch',
  'regression'
] as const;

const stageOrder = (stage: LifecycleStage) => stageOrderKey().indexOf(stage.key);
const nextVisibleIndex = (lifecycle: LifecycleData) => stageOrderKey().indexOf(lifecycle.currentStage);

const NewCycleForm: React.FC<{ onSubmit: (payload: { prd: string; design?: string; meegleId: string; baseBranch: string }) => void }>
 = ({ onSubmit }) => {
  const [prd, setPrd] = useState('');
  const [design, setDesign] = useState('');
  const [meegleId, setMeegleId] = useState('');
  const [baseBranch, setBaseBranch] = useState('master');

  const disabled = !prd || !meegleId;

  return (
    <div className="card space-y-4">
      <div className="flex items-center gap-2">
        <SparklesIcon className="h-5 w-5 text-blue-400" />
        <h3 className="text-lg">开始新的研发周期</h3>
      </div>
      <div className="grid grid-cols-1 gap-4">
        <div>
          <p className="field-label">PRD 链接（必填）</p>
          <input className="input" value={prd} onChange={(e) => setPrd(e.target.value)} placeholder="输入 PRD 链接" />
        </div>
        <div>
          <p className="field-label">设计稿（可选）</p>
          <input className="input" value={design} onChange={(e) => setDesign(e.target.value)} placeholder="输入设计稿链接" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="field-label">Meegle ID（必填）</p>
            <input className="input" value={meegleId} onChange={(e) => setMeegleId(e.target.value)} placeholder="输入 Meegle ID" />
          </div>
          <div className="space-y-2">
            <p className="field-label">选择基础分支</p>
            <Listbox value={baseBranch} onChange={setBaseBranch}>
              <div className="relative">
                <Listbox.Button className="input flex items-center justify-between">
                  <span className="block truncate">{baseBranch}</span>
                  <ChevronUpDownIcon className="h-5 w-5 text-slate-400" />
                </Listbox.Button>
                <Transition as={Fragment} leave="transition ease-in duration-100" leaveFrom="opacity-100" leaveTo="opacity-0">
                  <Listbox.Options className="absolute mt-1 w-full overflow-hidden rounded-lg border border-vscodeBorder/50 bg-vscodePanel text-sm shadow-lg focus:outline-none">
                    {baseBranches.map((branch) => (
                      <Listbox.Option
                        key={branch}
                        value={branch}
                        className={({ active }) =>
                          `${active ? 'bg-blue-500/10 text-blue-300' : 'text-vscodeText'} relative cursor-pointer select-none px-3 py-2`
                        }
                      >
                        {({ selected }) => (
                          <div className="flex items-center justify-between">
                            <span className={`block truncate ${selected ? 'font-semibold' : 'font-normal'}`}>{branch}</span>
                            {selected ? <CheckIcon className="h-4 w-4 text-blue-400" /> : null}
                          </div>
                        )}
                      </Listbox.Option>
                    ))}
                  </Listbox.Options>
                </Transition>
              </div>
            </Listbox>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="muted">会检查未提交代码（E001），自动拉取基础分支并创建 feature/{`{id}-{brief}`}</p>
        <button className="button" disabled={disabled} onClick={() => onSubmit({ prd, design, meegleId, baseBranch })}>
          一键生成开发分支
        </button>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [init, setInit] = useState<InitPayload | null>(null);
  const [lifecycle, setLifecycle] = useState<LifecycleData | null>(null);

  const onMessage = useCallback((message: HostMessage) => {
    if (message.type === 'init') {
      setInit(message.payload);
      setLifecycle(message.payload.lifecycle);
    }
    if (message.type === 'lifecycleUpdated') {
      setLifecycle(message.payload);
    }
  }, []);

  const { postMessage } = useVSCode(onMessage);

  const handleFieldChange = (field: keyof LifecycleData, value: unknown) => {
    postMessage({ type: 'updateField', field, value });
  };

  const handleRadioChange = (key: 'integration' | 'smoke' | 'test', value: 'done' | 'skip') => {
    postMessage({ type: 'updateRadio', key, value });
  };

  const handleAdvance = (stage: any) => {
    postMessage({ type: 'advanceStage', stage });
  };

  const handleGit = (action: 'commit' | 'testTag' | 'stageTag') => {
    postMessage({ type: 'gitAction', action });
  };

  const startCycle = (payload: { prd: string; design?: string; meegleId: string; baseBranch: string }) => {
    postMessage({ type: 'createBranch', payload });
  };

  const resetLifecycle = () => postMessage({ type: 'resetLifecycle' });

  const visibleStages = useMemo(() => {
    if (!init || !lifecycle) return [] as LifecycleStage[];
    const idx = nextVisibleIndex(lifecycle);
    return init.stages.filter((s) => stageOrder(s) <= idx);
  }, [init, lifecycle]);

  const currentStageLabel = init?.stages.find((s) => s.key === lifecycle?.currentStage)?.label;

  if (!init || !lifecycle) {
    return <div className="min-h-screen p-6 text-slate-300">加载中...</div>;
  }

  const renderFeatureBranch = (branch: BranchInfo) => (
    <div className="min-h-screen p-6 space-y-4">
      <div className="card">
        <div className="section-header">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wide text-slate-400">当前分支</p>
            <h3 className="text-xl">{branch.name}</h3>
            <p className="muted">当前阶段：{currentStageLabel}</p>
          </div>
          <button className="button button-secondary" onClick={resetLifecycle} disabled={lifecycle.locked}>
            重置（E005）
          </button>
        </div>
      </div>
      <div className="grid grid-auto gap-4">
        {visibleStages.map((stage, index) => (
          <StageCard
            key={stage.key}
            index={index + 1}
            stage={stage}
            lifecycle={lifecycle}
            onFieldChange={handleFieldChange}
            onRadioChange={handleRadioChange}
            onAdvance={handleAdvance}
            onGit={handleGit}
          />
        ))}
      </div>
    </div>
  );

  const renderNonDev = () => (
    <div className="min-h-screen p-6 space-y-4">
      <div className="card">
        <div className="space-y-2">
          <h3 className="text-xl">当前分支不是 feature 分支</h3>
          <p className="muted">使用下方表单创建新的开发分支</p>
        </div>
      </div>
      <NewCycleForm onSubmit={startCycle} />
    </div>
  );

  return init.branchInfo.isFeature ? renderFeatureBranch(init.branchInfo) : renderNonDev();
};

export default App;
