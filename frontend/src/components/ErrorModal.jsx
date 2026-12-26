// Error modal
// PURPOSE: show an error message in a pop-up so it is impossible to miss

// 1. The error modal component
export default function ErrorModal({
  open,
  title = 'Something went wrong',
  message,
  onClose,
}) {
  // 1. Show nothing while the modal is closed or has no message
  if (!open || !message) return null;

  // 2. Show the modal box
  return (
    <div
      className="modal modal-open"
      style={{ zIndex: 1000 }}
      role="alertdialog"
      aria-modal="true"
    >
      <div className="modal-box max-w-md">
        <div className="flex items-start gap-3">
          {/* 2.1 Error icon */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-error/15 text-error">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v4m0 4h.01M10.29 3.86l-8.18 14.14A1 1 0 003 19.5h18a1 1 0 00.89-1.5L13.71 3.86a1 1 0 00-1.72 0z"
              />
            </svg>
          </div>

          {/* 2.2 Title and message */}
          <div className="min-w-0">
            <h3 className="text-lg font-bold">{title}</h3>
            <p className="mt-1 whitespace-pre-line break-words text-sm text-base-content/70">
              {message}
            </p>
          </div>
        </div>

        {/* 2.3 Close button */}
        <div className="modal-action">
          <button type="button" className="btn btn-error" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      {/* 2.4 Clicking the backdrop also closes the modal */}
      <button type="button" className="modal-backdrop" onClick={onClose}>
        close
      </button>
    </div>
  );
}