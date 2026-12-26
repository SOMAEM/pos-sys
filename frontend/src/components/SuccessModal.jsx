// Success modal
// PURPOSE: show a success message in a pop-up so it is easy to notice

// 1. The success modal component
export default function SuccessModal({
  open,
  title = 'Success',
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
          {/* 2.1 Success icon */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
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
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          {/* 2.2 Title and message */}
          <div className="min-w-0">
            <h3 className="text-lg font-bold">{title}</h3>
            <p className="mt-1 whitespace-pre-line wrap-break-word text-sm text-base-content/70">
              {message}
            </p>
          </div>
        </div>

        {/* 2.3 Close button */}
        <div className="modal-action">
          <button type="button" className="btn btn-success" onClick={onClose}>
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