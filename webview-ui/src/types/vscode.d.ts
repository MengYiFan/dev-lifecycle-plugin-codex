declare function acquireVsCodeApi(): {
  postMessage: (message: any) => void;
  getState: <T>() => T | undefined;
  setState: <T>(data: T) => void;
};
