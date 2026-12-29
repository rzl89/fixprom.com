export const travelEvents: Array<{
  id: string;
  art: string;
  place: string;
  era: string;
  peak: string;
  label: string;
  future: boolean;
}>;
export const travelDurations: string[];
export function travelLabel(text: string): string;
export const momentRule: string;
export const momentDetails: Record<string, string>;
export const customResearchRule: string;
export const drasticTravelEventIds: Set<string>;
export const postEventRule: string;
export const postEventMomentDetails: Record<string, string>;
export function getPostEventDetail(input?: {
  locationId?: string;
  customLocation?: object | null;
  userBrief?: string;
  extraText?: string;
}): string;
export function isDrasticTimeTravelEvent(input?: {
  locationId?: string;
  customLocation?: object | null;
  userBrief?: string;
  extraText?: string;
  drastic?: boolean;
}): boolean;

export const fantasyOnlyMessage: string;
export function isMovedTimeTravelLocation(id?: string): boolean;

export const spectacleRule: string;
export function getSpectacleDetail(input?: {locationId?: string; customLocation?: object | null; userBrief?: string; extraText?: string}): string;
export function spectaclePanelDetail(input?: {locationId?: string; customLocation?: object | null; userBrief?: string; extraText?: string}, panel?: number, count?: number): string;
