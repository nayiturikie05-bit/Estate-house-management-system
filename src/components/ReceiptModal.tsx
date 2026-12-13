import { Printer, X } from 'lucide-react';
import { formatDate, formatRwf, PAYMENT_METHOD_LABELS } from '../lib/format';
import type { Apartment, Company, Property, RentInvoice, Tenant } from '../types/estate';

interface ReceiptModalProps {
  invoice: RentInvoice;
  company: Company;
  tenant?: Tenant;
  apartment?: Apartment;
  property?: Property;
  onClose: () => void;
}

export function ReceiptModal({
  invoice,
  company,
  tenant,
  apartment,
  property,
  onClose,
}: ReceiptModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B1F3A]/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Electronic Payment Receipt"
    >
      <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full shadow-xl overflow-hidden">
        <div className="bg-[#0B1F3A] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#E8C563] font-medium">Verified Electronic Receipt</p>
            <h3 className="text-lg font-semibold mt-0.5">{company.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-300 hover:text-white rounded-md transition-colors no-print"
            aria-label="Close receipt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="text-xs text-slate-500">Receipt Number</div>
              <div className="font-mono tabular-nums text-sm font-semibold text-[#0B1F3A]">
                {invoice.receiptNumber ?? `RCPT-${invoice.invoiceNumber}`}
              </div>
              <div className="text-xs text-slate-500 mt-2">Invoice Reference</div>
              <div className="font-mono tabular-nums text-xs text-slate-700">{invoice.invoiceNumber}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">Date Verified</div>
              <div className="font-mono tabular-nums text-sm text-[#0B1F3A]">
                {formatDate(invoice.paidAt ?? invoice.dueDate)}
              </div>
              <div className="text-xs text-slate-500 mt-2">Billing Period</div>
              <div className="font-mono tabular-nums text-xs text-slate-700">{invoice.billingMonth}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">Tenant</div>
              <div className="font-medium text-[#0B1F3A]">{tenant?.fullName ?? 'Resident'}</div>
              <div className="text-xs text-slate-500">{tenant?.phone ?? ''}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Property & Unit</div>
              <div className="font-medium text-[#0B1F3A]">
                {property?.name ?? 'Residential Estate'}
              </div>
              <div className="text-xs text-slate-500">
                Unit {apartment?.apartmentNumber ?? '—'} · {apartment?.buildingName ?? ''}
              </div>
            </div>
          </div>

          <div className="bg-[#F4F6F9] border border-slate-200 rounded-md p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Payment Method</span>
              <span className="font-medium text-[#0B1F3A]">
                {invoice.paymentMethod ? PAYMENT_METHOD_LABELS[invoice.paymentMethod] : 'Verified Payment'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Provider Reference</span>
              <span className="font-mono tabular-nums text-[#0B1F3A]">{invoice.providerReference ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Confirmation Authority</span>
              <span className="text-[#0B1F3A]">{invoice.verifiedByStaff ?? 'Estate System'}</span>
            </div>
            <div className="pt-2 mt-2 border-t border-slate-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-[#0B1F3A]">Total Paid</span>
              <span className="font-mono tabular-nums text-lg font-bold text-[#15803D]">
                {formatRwf(invoice.amountPaidRwf)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 no-print">
            <p className="text-xs text-slate-500">
              {company.city}, {company.country} · {company.registrationCode}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] hover:bg-[#132D52] text-white text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Receipt
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
