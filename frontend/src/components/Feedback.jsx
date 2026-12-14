import { useEffect, useRef } from 'react';

import {
    CircleCheck,
    AlertCircle,
    Trash2,
    X
} from 'lucide-react';

import './Feedback.css';

const TOAST_DURATION = 4500;

// INDIVIDUAL TOAST
function Toast({ message, type, onDismiss }) {

    useEffect(() => {

        // Keep errors visible until manually dismissed.
        if (!message || type !== 'success') {
            return;
        }

        const timer = window.setTimeout(() => {
            onDismiss('');
        }, TOAST_DURATION);

        return () => window.clearTimeout(timer);

    }, [message, type, onDismiss]);

    if (!message) return null;

    const Icon = type === 'success'
        ? CircleCheck
        : AlertCircle;

    return (
        <div className={`toast toast-${type}`}>

            <Icon
                className="toast-icon"
                size={24}
                aria-hidden="true"
            />

            <div
                className="toast-content"
                role={type === 'error' ? 'alert' : 'status'}
            >
                <h3>
                    {type === 'success'
                        ? 'Success'
                        : 'Something went wrong'}
                </h3>

                <p>{message}</p>
            </div>

            <button
                type="button"
                className="toast-close"
                aria-label="Dismiss notification"
                onClick={() => onDismiss('')}
            >
                <X size={18} aria-hidden="true" />
            </button>

            {type === 'success' && (
                <div
                    key={message}
                    className="toast-progress"
                    style={{
                        animationDuration: `${TOAST_DURATION}ms`
                    }}
                />
            )}

        </div>
    );
}

// TOAST NOTIFICATION CONTAINER
export function ToastNotifications({
    success,
    error,
    setSuccess,
    setError
}) {

    return (
        <div className="toast-container">

            <Toast
                message={success}
                type="success"
                onDismiss={setSuccess}
            />

            <Toast
                message={error}
                type="error"
                onDismiss={setError}
            />

        </div>
    );
}

// REUSABLE CONFIRMATION DIALOG
export function ConfirmDialog({
    title,
    message,
    confirmLabel = 'Confirm',
    onConfirm,
    onCancel
}) {

    const dialogRef = useRef(null);
    const cancelRef = useRef(null);

    useEffect(() => {

        const dialog = dialogRef.current;

        if (!dialog.open) {
            dialog.showModal();
        }

        // Focus the safer action initially.
        cancelRef.current?.focus();

        return () => {
            if (dialog.open) {
                dialog.close();
            }
        };

    }, []);

    return (

        <dialog
            ref={dialogRef}
            className="confirm-dialog"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-description"
            onCancel={event => {
                event.preventDefault();
                onCancel();
            }}
        >

            <div className="confirm-content">

                <div className="confirm-icon">
                    <Trash2 size={27} aria-hidden="true" />
                </div>

                <button
                    type="button"
                    className="confirm-close"
                    aria-label="Close dialog"
                    onClick={onCancel}
                >
                    <X size={21} aria-hidden="true" />
                </button>

                <h2 id="confirm-title">
                    {title}
                </h2>

                <p id="confirm-description">
                    {message}
                </p>

                <div className="confirm-actions">

                    <button
                        ref={cancelRef}
                        type="button"
                        className="confirm-cancel"
                        onClick={onCancel}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="confirm-delete"
                        onClick={onConfirm}
                    >
                        <Trash2 size={17} aria-hidden="true" />
                        {confirmLabel}
                    </button>

                </div>

            </div>

        </dialog>
    );
}