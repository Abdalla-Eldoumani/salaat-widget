import type { MouseEventHandler, ReactNode } from 'react';
import type { DockEdge } from '../types';

interface FrameProps {
  children: ReactNode;
  // The side of the screen the widget sits against. Setup and settings float.
  edge?: DockEdge;
  onMouseDown?: MouseEventHandler<HTMLElement>;
}

// The ground, corners and edge every screen sits on.
export default function Frame({ children, edge = 'floating', onMouseDown }: FrameProps) {
  return (
    <main data-edge={edge} className={`frame ${onMouseDown ? 'widget' : ''}`} onMouseDown={onMouseDown}>
      {children}
    </main>
  );
}
