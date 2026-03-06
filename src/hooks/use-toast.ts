import { useState } from "react"

const TOAST_LIMIT = 5
const TOAST_REMOVE_DELAY = 3000

type ToastVariant = "default" | "destructive" | "success"

type ToastItem = {
    id: string
    title?: string
    description?: string
    variant?: ToastVariant
    open: boolean
}

let toasts: ToastItem[] = []
let listeners: Array<(toasts: ToastItem[]) => void> = []

function notify(toasts: ToastItem[]) {
    listeners.forEach((l) => l(toasts))
}

export function toast({
    title,
    description,
    variant = "default",
}: {
    title?: string
    description?: string
    variant?: ToastVariant
}) {
    const id = Math.random().toString(36).slice(2)
    const newToast: ToastItem = { id, title, description, variant, open: true }
    toasts = [newToast, ...toasts].slice(0, TOAST_LIMIT)
    notify(toasts)

    setTimeout(() => {
        toasts = toasts.map((t) => (t.id === id ? { ...t, open: false } : t))
        notify(toasts)
        setTimeout(() => {
            toasts = toasts.filter((t) => t.id !== id)
            notify(toasts)
        }, 300)
    }, TOAST_REMOVE_DELAY)
}

export function useToast() {
    const [localToasts, setLocalToasts] = useState<ToastItem[]>([])

    useState(() => {
        listeners.push(setLocalToasts)
        return () => {
            listeners = listeners.filter((l) => l !== setLocalToasts)
        }
    })

    return { toasts: localToasts, toast }
}
