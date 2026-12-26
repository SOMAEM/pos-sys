// LESSON 3 - STEP 4: Confirm modal
// PURPOSE: ask the user before deleting something

// 1. The confirm modal component
export default function ConfirmModal({
  open,
  title = 'Please confirm',
  message = 'Are you sure?',
  confirmText = 'Delete',
  loading = false,
  onConfirm,
  onCancel,
}) {
  // 1. Show nothing while the modal is closed
  if (!open) return null;

  // 2. Show the modal box
  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-md">
        {/* 3. Title and message */}
        <h3 className="text-lg font-bold">{title}</h3>
        <p className="py-4 text-base-content/70">{message}</p>

        {/* 4. Cancel and confirm buttons */}
        <div className="modal-action">
          <button type="button" className="btn" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button type="button" className="btn btn-error" onClick={onConfirm} disabled={loading}>
            {loading && <span className="loading loading-spinner loading-sm"></span>}
            {confirmText}
          </button>
        </div>
      </div>

      {/* 5. Clicking the backdrop also cancels */}
      <button type="button" className="modal-backdrop" onClick={onCancel}>
        close
      </button>
    </div>
  );
}