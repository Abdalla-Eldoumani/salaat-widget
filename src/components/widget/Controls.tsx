import { Window } from '@tauri-apps/api/window';
import IconButton from '../ui/IconButton';
import { MinusIcon, SettingsIcon } from '../ui/icons';
import MuteButton from './MuteButton';

interface ControlsProps {
  onSettingsOpen: () => void;
  className: string;
  buttonClass?: string;
}

function hide() {
  Window.getCurrent().hide().catch((err) => console.error('could not hide the window', err));
}

export default function Controls({ onSettingsOpen, className, buttonClass }: ControlsProps) {
  return (
    <div className={`absolute flex text-white ${className}`}>
      <IconButton
        label="Hide widget"
        title="Hide widget (show it again from the tray icon or with Ctrl+Shift+P)"
        className={buttonClass}
        onClick={hide}
      >
        <MinusIcon />
      </IconButton>
      <MuteButton className={buttonClass} />
      {/* The marker lets the app hand keyboard focus back here when settings close. */}
      <IconButton label="Open settings" data-settings-trigger="" className={buttonClass} onClick={onSettingsOpen}>
        <SettingsIcon />
      </IconButton>
    </div>
  );
}
