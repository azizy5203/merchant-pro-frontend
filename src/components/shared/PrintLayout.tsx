import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import { formatDate, formatCurrency } from "@/lib/utils";

interface PrintLayoutProps {
  title: string;
  children: React.ReactNode;
  footer?: string;
}

export function PrintLayout({ title, children, footer }: PrintLayoutProps) {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className="print-container font-sans">
      <div className="mb-6 border-b border-gray-300 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        <p className="text-sm text-gray-500 mt-1">
          {formatDate(new Date().toISOString())}
        </p>
      </div>
      {children}
      {footer && (
        <div className="mt-8 border-t border-gray-300 pt-4 text-xs text-gray-400 text-center">
          {footer}
        </div>
      )}
    </div>
  );
}

interface InvoicePrintProps {
  invoice: {
    invoiceNumber: string;
    date: string;
    clientName?: string;
    supplierName?: string;
    warehouseName?: string;
    lines: {
      productName?: string;
      unit?: string;
      qty: number;
      unitPrice: number;
      lineTotal?: number;
    }[];
    subtotal: number;
    discountAmount?: number;
    grandTotal: number;
    paidAmount: number;
    remaining: number;
    status: string;
    notes?: string;
  };
  merchantName?: string;
}

export function InvoicePrint({
  invoice,
  merchantName = "Merchant Pro",
}: InvoicePrintProps) {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className="print-container">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{merchantName}</h1>
          <p className="text-sm text-gray-500 mt-1">{t("app.tagline")}</p>
        </div>
        <div className="text-end">
          <p className="text-xl font-bold text-gray-800">
            {invoice.invoiceNumber}
          </p>
          <p className="text-sm text-gray-500">{formatDate(invoice.date)}</p>
        </div>
      </div>

      {/* Client/Supplier Info */}
      <div className="grid grid-cols-2 gap-8 mb-8">
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
            {invoice.clientName
              ? t("invoices.client")
              : t("purchases.supplier")}
          </p>
          <p className="font-semibold text-gray-900">
            {invoice.clientName || invoice.supplierName}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
            {t("invoices.warehouse")}
          </p>
          <p className="font-semibold text-gray-900">{invoice.warehouseName}</p>
        </div>
      </div>

      {/* Items */}
      <table className="w-full mb-8">
        <thead>
          <tr className="bg-gray-100">
            <th className="text-start p-2 text-sm text-gray-600">
              {t("invoices.product")}
            </th>
            <th className="text-center p-2 text-sm text-gray-600">
              {t("products.unit")}
            </th>
            <th className="text-center p-2 text-sm text-gray-600">
              {t("common.quantity")}
            </th>
            <th className="text-end p-2 text-sm text-gray-600">
              {t("invoices.unitPrice")}
            </th>
            <th className="text-end p-2 text-sm text-gray-600">
              {t("invoices.lineTotal")}
            </th>
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map((item, i) => (
            <tr
              key={i}
              className="border-b border-gray-200">
              <td className="p-2 text-sm">{item.productName}</td>
              <td className="p-2 text-sm text-center">{item.unit}</td>
              <td className="p-2 text-sm text-center">{item.qty}</td>
              <td className="p-2 text-sm text-end">
                {formatCurrency(item.unitPrice)}
              </td>
              <td className="p-2 text-sm text-end">
                {formatCurrency(item.lineTotal || 0)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="flex justify-end">
        <div className="w-64">
          <div className="flex justify-between py-1">
            <span className="text-sm text-gray-600">
              {t("invoices.subtotal")}
            </span>
            <span className="text-sm font-medium">
              {formatCurrency(invoice.subtotal)}
            </span>
          </div>
          {(invoice.discountAmount ?? 0) > 0 && (
            <div className="flex justify-between py-1">
              <span className="text-sm text-gray-600">
                {t("invoices.discountAmount")}
              </span>
              <span className="text-sm font-medium text-red-600">
                -{formatCurrency(invoice.discountAmount!)}
              </span>
            </div>
          )}
          <div className="flex justify-between py-2 border-t border-gray-300 mt-1">
            <span className="font-bold text-gray-900">
              {t("invoices.grandTotal")}
            </span>
            <span className="font-bold text-gray-900">
              {formatCurrency(invoice.grandTotal)}
            </span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-sm text-gray-600">
              {t("invoices.paidAmount")}
            </span>
            <span className="text-sm font-medium text-green-700">
              {formatCurrency(invoice.paidAmount)}
            </span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-sm text-gray-600">
              {t("invoices.remainingAmount")}
            </span>
            <span className="text-sm font-medium text-red-600">
              {formatCurrency(invoice.remaining)}
            </span>
          </div>
        </div>
      </div>

      {/* Notes */}
      {invoice.notes && (
        <div className="mt-6 p-3 bg-gray-50 rounded">
          <p className="text-xs font-semibold text-gray-500 mb-1">
            {t("common.notes")}
          </p>
          <p className="text-sm text-gray-700">{invoice.notes}</p>
        </div>
      )}
    </div>
  );
}
