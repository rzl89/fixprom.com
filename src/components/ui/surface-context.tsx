import React from 'react';

export type UiSurface = 'light' | 'dark';

export const SurfaceContext = React.createContext<UiSurface>('light');

export const SurfaceProvider = SurfaceContext.Provider;

export function useSurface(explicitSurface?: UiSurface): UiSurface {
  const inheritedSurface = React.useContext(SurfaceContext);
  return explicitSurface ?? inheritedSurface;
}
