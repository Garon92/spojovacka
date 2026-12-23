/** Placeholder: silence with the right shape. */
export interface Scene {
  page: string;
  world: string;
  kind: string | null;
  boss: boolean;
  covered: boolean;
}
export class Sound {
  load(): void {}
  ui(_name: string): void {}
  cloth(_name: string, _o?: { x?: number; k?: number; n?: number }): void {}
  scene(_s: Scene): void {}
  zip(_closing: boolean, _seconds: number): void {}
}
