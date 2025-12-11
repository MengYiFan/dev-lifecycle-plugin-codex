import { useEffect, useMemo } from 'react';
import type { HostMessage, WebviewMessage } from '../types/protocol';

export function useVSCode(onMessage: (message: HostMessage) => void) {
  const vscode = useMemo(() => acquireVsCodeApi(), []);

  useEffect(() => {
    const handler = (event: MessageEvent<HostMessage>) => {
      onMessage(event.data);
    };
    window.addEventListener('message', handler);
    vscode.postMessage({ type: 'ready' } satisfies WebviewMessage);
    return () => window.removeEventListener('message', handler);
  }, [onMessage, vscode]);

  const postMessage = (message: WebviewMessage) => vscode.postMessage(message);

  return { postMessage };
}
