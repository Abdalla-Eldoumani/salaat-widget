import Frame from './Frame';

// The Tauri bridge is missing when the front end is opened in an ordinary browser, and every
// setting and prayer time depends on it.
export default function DesktopOnly() {
  return (
    <Frame>
      <div className="flex h-full flex-col justify-center gap-2 p-7">
        <h1 className="text-lg font-semibold leading-6">Open Salaat Widget as a desktop app</h1>
        <p className="text-sm leading-5 text-soft">
          This page needs the Tauri shell. Run <code className="text-ink">pnpm tauri dev</code> to open it in its own window.
        </p>
      </div>
    </Frame>
  );
}
