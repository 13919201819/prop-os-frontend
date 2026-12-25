declare module 'lenis' {
  export default class Lenis {
    constructor(options?: any);
    raf(time: number): void;
    resize(): void;
    destroy(): void;
  }
}
