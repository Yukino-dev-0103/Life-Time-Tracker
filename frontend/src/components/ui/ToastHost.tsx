import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToastStore } from '../../stores/toastStore';

export default function ToastHost() {
    const toasts = useToastStore((s) => s.toasts);
    const removeToast = useToastStore((s) => s.removeToast);
    if (!toasts.length) return null;
    return (
        <div className="toast-host" role="status" aria-live="polite">
            {toasts.map((toast) => {
                const Icon = toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? XCircle : Info;
                return (
                    <div key={toast.id} className={`toast toast-${toast.type}`}>
                        <Icon size={15} />
                        <span>{toast.message}</span>
                        <button type="button" className="toast-close" onClick={() => removeToast(toast.id)}>
                            <X size={13} />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}
