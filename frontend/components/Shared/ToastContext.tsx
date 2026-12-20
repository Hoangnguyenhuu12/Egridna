import React, { createContext, useContext, useState, useCallback } from 'react';
import {
    CheckCircleIcon,
    ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';

interface Toast {
    id: number;
    message: string | React.ReactNode;
    type: 'success' | 'error';
    onUndo?: () => void;
}

interface ToastContextProps {
    showSuccessToast: (message: string | React.ReactNode) => void;
    showErrorToast: (message: string | React.ReactNode) => void;
    showUndoToast: (
        message: string | React.ReactNode,
        onUndo: () => void
    ) => void;
}

const ToastContext = createContext<ToastContextProps | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const removeToast = useCallback((id: number) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    const showSuccessToast = useCallback(
        (message: string | React.ReactNode) => {
            const id = Date.now() + Math.random();
            const newToast: Toast = { id, message, type: 'success' };
            setToasts((prev) => [...prev, newToast]);
            setTimeout(() => removeToast(id), 4000);
        },
        [removeToast]
    );

    const showErrorToast = useCallback(
        (message: string | React.ReactNode) => {
            const id = Date.now() + Math.random();
            const newToast: Toast = { id, message, type: 'error' };
            // The same error twice is said once.
            setToasts((prev) => [
                ...prev.filter(
                    (toast) =>
                        toast.type !== 'error' || toast.message !== message
                ),
                newToast,
            ]);
            setTimeout(() => removeToast(id), 8000);
        },
        [removeToast]
    );

    const showUndoToast = useCallback(
        (message: string | React.ReactNode, onUndo: () => void) => {
            const id = Date.now() + Math.random();
            const newToast: Toast = { id, message, type: 'success', onUndo };
            setToasts((prev) => [...prev, newToast]);
            setTimeout(() => removeToast(id), 6000);
        },
        [removeToast]
    );

    return (
        <ToastContext.Provider
            value={{ showSuccessToast, showErrorToast, showUndoToast }}
        >
            {children}
            <div className="fixed top-20 right-4 z-[10060] max-w-[min(28rem,calc(100vw-2rem))] space-y-2">
                {toasts.map((toast, index) => (
                    <ToastComponent
                        key={toast.id}
                        message={toast.message}
                        type={toast.type}
                        onClose={() => removeToast(toast.id)}
                        onUndo={
                            toast.onUndo
                                ? () => {
                                      removeToast(toast.id);
                                      toast.onUndo!();
                                  }
                                : undefined
                        }
                        style={{ transform: `translateY(${index * 4}px)` }}
                    />
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);
    if (context === undefined) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};

const ToastComponent: React.FC<{
    message: string | React.ReactNode;
    type: 'success' | 'error';
    onClose: () => void;
    onUndo?: () => void;
    style?: React.CSSProperties;
}> = ({ message, type, onClose, onUndo, style }) => {
    const { t } = useTranslation();
    return (
        <div
            role={type === 'error' ? 'alert' : 'status'}
            className={`px-4 py-3 rounded-xl shadow-md text-white transition-all duration-300 ${
                type === 'success' ? 'bg-green-800' : 'bg-red-700'
            }`}
            style={style}
        >
            <div className="flex items-center gap-3">
                <div className="flex-shrink-0">
                    {type === 'success' ? (
                        <CheckCircleIcon className="h-5 w-5" />
                    ) : (
                        <ExclamationTriangleIcon className="h-5 w-5" />
                    )}
                </div>
                <div className="min-w-0 flex-1 break-words text-base font-bold">
                    {message}
                </div>
                {onUndo && (
                    <button
                        onClick={onUndo}
                        className="min-h-11 flex-shrink-0 rounded-xl bg-[#fdfefe] px-4 text-base font-extrabold uppercase tracking-wide text-green-800 shadow-[0_4px_0_#bfd9ae] transition-transform hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white active:translate-y-1 active:shadow-none"
                    >
                        {t('common.undo', 'Undo')}
                    </button>
                )}
                <button
                    onClick={onClose}
                    aria-label={t('common.close', 'Close')}
                    className="-my-3 -mr-3 h-11 w-11 flex-shrink-0 text-xl leading-none hover:opacity-75"
                >
                    &times;
                </button>
            </div>
        </div>
    );
};
