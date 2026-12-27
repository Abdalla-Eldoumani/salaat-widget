import type { MouseEvent } from 'react';
import { Window } from '@tauri-apps/api/window';

// Controls keep their own clicks.
const INTERACTIVE = 'button, a, input, select, textarea, label';

// The windows have no title bar, so they are moved by their sky.
export function startDrag(event: MouseEvent<HTMLElement>) {
  if (event.button !== 0 || (event.target as Element).closest(INTERACTIVE)) return;
  Window.getCurrent().startDragging().catch((err) => console.error('could not start dragging', err));
}
