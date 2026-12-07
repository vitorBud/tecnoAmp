import type { TecnoAmpApi } from '../shared/types/ipc';

declare global {
  interface Window {
    tecnoAmp: TecnoAmpApi;
  }
}

export {};
