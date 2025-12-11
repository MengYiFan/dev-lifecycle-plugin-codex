import React from 'react';
import { RadioGroup } from '@headlessui/react';
import {
  ArrowPathIcon,
  ArrowTopRightOnSquareIcon,
  CheckCircleIcon,
  TagIcon
} from '@heroicons/react/24/outline';
import type { LifecycleStage, LifecycleData, StageKey } from '../types/protocol';

interface Props {
  index: number;
  stage: LifecycleStage;
  lifecycle: LifecycleData;
  onFieldChange: (field: keyof LifecycleData, value: unknown) => void;
  onRadioChange: (key: 'integration' | 'smoke' | 'test', value: 'done' | 'skip') => void;
  onAdvance: (stage: StageKey) => void;
  onGit: (action: 'commit' | 'testTag' | 'stageTag') => void;
}

const classNames = (...classes: Array<string | boolean | null | undefined>) => classes.filter(Boolean).join(' ');

export const StageCard: React.FC<Props> = ({
  index,
  stage,
  lifecycle,
  onFieldChange,
  onRadioChange,
  onAdvance,
  onGit
}) => {
  const status = lifecycle.status[stage.key];
  const disabled = lifecycle.locked || status === 'locked';

  const renderActions = () => {
    if (stage.type === 'status') {
      const buttons: JSX.Element[] = [];
      if (stage.key === 'development') {
        buttons.push(
          <button key="commit" className="button button-secondary" disabled={disabled} onClick={() => onGit('commit')}>
            <ArrowPathIcon className="h-4 w-4" /> 提交代码
          </button>
        );
      }
      if (['preTest', 'test', 'acceptance'].includes(stage.key)) {
        buttons.push(
          <button key="tag" className="button" disabled={disabled} onClick={() => onGit('testTag')}>
            <TagIcon className="h-4 w-4" /> 提交并打测试 tag
          </button>
        );
      }
      if (stage.key === 'stageAcceptance') {
        buttons.push(
          <button key="stageTag" className="button" disabled={disabled} onClick={() => onGit('stageTag')}>
            <ArrowTopRightOnSquareIcon className="h-4 w-4" /> 提交并打预发布 tag
          </button>
        );
      }
      buttons.push(
        <button key="advance" className="button" disabled={disabled || status !== 'pending'} onClick={() => onAdvance(stage.key)}>
          <CheckCircleIcon className="h-4 w-4" /> 完成并进入下一步
        </button>
      );
      return <div className="flex flex-wrap gap-2">{buttons}</div>;
    }
    if (stage.type === 'radio') {
      return (
        <div className="space-y-3">
          <RadioGroup
            value={lifecycle.radio[stage.key as 'integration' | 'smoke' | 'test'] || ''}
            onChange={(val: 'done' | 'skip') => onRadioChange(stage.key as 'integration' | 'smoke' | 'test', val)}
            disabled={disabled}
          >
            <div className="grid grid-cols-2 gap-3">
              {[{ value: 'done', label: '完成' }, { value: 'skip', label: '不需要' }].map((option) => (
                <RadioGroup.Option
                  key={option.value}
                  value={option.value as 'done' | 'skip'}
                  className={({ checked }) =>
                    classNames(
                      'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm',
                      checked ? 'border-brand.primary bg-brand.primary/10 text-brand.primary' : 'border-vscodeBorder/50 text-vscodeText'
                    )
                  }
                >
                  {({ checked }) => (
                    <>
                      <CheckCircleIcon className={classNames('h-4 w-4', checked ? 'text-brand.primary' : 'text-slate-400')} />
                      <span>{option.label}</span>
                    </>
                  )}
                </RadioGroup.Option>
              ))}
            </div>
          </RadioGroup>
          <button
            className="button"
            disabled={disabled || !lifecycle.radio[stage.key as 'integration' | 'smoke' | 'test']}
            onClick={() => onAdvance(stage.key)}
          >
            <CheckCircleIcon className="h-4 w-4" /> 完成并进入下一步
          </button>
        </div>
      );
    }
    if (stage.type === 'link' || stage.type === 'number') {
      return (
        <input
          className="input"
          type={stage.type === 'number' ? 'number' : 'text'}
          placeholder={`输入${stage.label}`}
          value={(lifecycle as any)[stage.key] || ''}
          onChange={(e) => onFieldChange(stage.key as keyof LifecycleData, e.target.value)}
          disabled={disabled}
        />
      );
    }
    if (stage.type === 'final') {
      return (
        <button className="button" disabled={disabled || status !== 'pending'} onClick={() => onAdvance(stage.key)}>
          <CheckCircleIcon className="h-4 w-4" /> 完结生命周期
        </button>
      );
    }
    return null;
  };

  return (
    <div className="card space-y-4">
      <div className="section-header">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-slate-400">阶段 {index}</p>
          <h3 className="text-lg">{stage.label}</h3>
          {!stage.required && <p className="muted">非必填，可跳过</p>}
        </div>
        <span
          className={classNames(
            'pill',
            status === 'done' && 'pill-done',
            status === 'pending' && 'pill-pending',
            status === 'locked' && 'pill-locked'
          )}
        >
          {status === 'done' ? '已完成' : status === 'pending' ? '进行中' : '未解锁'}
        </span>
      </div>
      {renderActions()}
    </div>
  );
};
