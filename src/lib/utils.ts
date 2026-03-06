import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
    if (!date) return "";
    return format(new Date(date), "dd-MM-yyyy hh:mm a");
}

export function formatCurrency(amount: any): string {
    const val = Number(amount) || 0;
    return new Intl.NumberFormat("en-EG", {
        style: "decimal",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(val) + " EGP";
}

export function formatNumber(amount: any): string {
    const val = Number(amount) || 0;
    return new Intl.NumberFormat("en-EG", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(val);
}

export function generateInvoiceNumber(prefix = "INV"): string {
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 9000) + 1000;
    return `${prefix}-${year}-${random}`;
}

export function calculateSellingPrice(
    costPrice: number,
    profitType: "amount" | "percentage",
    profitValue: number
): number {
    if (profitType === "amount") {
        return costPrice + profitValue;
    }
    return costPrice * (1 + profitValue / 100);
}

export function getProfitPerUnit(
    costPrice: number,
    sellingPrice: number
): number {
    return sellingPrice - costPrice;
}

export function truncate(str: string, len = 30): string {
    if (!str) return "";
    return str.length > len ? str.slice(0, len) + "..." : str;
}
