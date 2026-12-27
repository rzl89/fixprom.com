import type { Scene } from '../../types';
export function isCombat(scene: Partial<Scene>, style?: string): boolean;
export function motionCue(scene: Partial<Scene> | undefined): string;
export function visualExclusions(category: string, style?: string, scenes?: Partial<Scene>[], video?: boolean): string;
export function mergeVisualExclusions(...values: (string|undefined)[]): string;
export function linkFightState(raw: unknown, previous?: Scene['fightState']): Scene['fightState'] | null;
