type BuiltInReaderBarProps = {
  onReadCurrent: () => void
  onReadHeadings: () => void
  onStop: () => void
  onMove: (delta: number) => void
}

function BuiltInReaderBar({
  onReadCurrent,
  onReadHeadings,
  onStop,
  onMove,
}: BuiltInReaderBarProps) {
  return (
    <section className="builtin-reader-bar" aria-label="Built-in screen reader controls">
      <p>
        <strong>Built-in screen reader is on.</strong> Use Alt+Shift+Down or Alt+Shift+Up to move
        between controls, Alt+Shift+Space to repeat the current item, Alt+Shift+H for headings,
        and Alt+Shift+S to stop speech.
      </p>

      <div className="builtin-reader-actions">
        <button
          type="button"
          onClick={() => onMove(-1)}
          aria-keyshortcuts="Alt+Shift+ArrowUp"
        >
          Previous control
        </button>
        <button
          type="button"
          onClick={onReadCurrent}
          aria-keyshortcuts="Alt+Shift+Space"
        >
          Read current item
        </button>
        <button
          type="button"
          onClick={() => onMove(1)}
          aria-keyshortcuts="Alt+Shift+ArrowDown"
        >
          Next control
        </button>
        <button
          type="button"
          onClick={onReadHeadings}
          aria-keyshortcuts="Alt+Shift+H"
        >
          Read headings
        </button>
        <button
          type="button"
          onClick={onStop}
          aria-keyshortcuts="Alt+Shift+S"
        >
          Stop speech
        </button>
      </div>
    </section>
  )
}

export default BuiltInReaderBar
