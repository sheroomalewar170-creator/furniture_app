import React, { useState } from 'react';
import { Customer, Estimate, FurnitureDesign } from '../types/furniture';
import { calculateMaterialEstimate } from '../utils/materialCalculator';
import { generateQuotationPdf } from '../utils/pdfGenerator';
import { FileText, Download, Share2, Check, Save, Trash2 } from 'lucide-react';

interface QuotationViewProps {
  design: FurnitureDesign;
  customers: Customer[];
  selectedCustomerId?: string;
  savedEstimates?: Estimate[];
  onSaveEstimate?: (estimate: Estimate) => void;
  onDeleteEstimate?: (id: string) => void;
}

export const QuotationView: React.FC<QuotationViewProps> = ({
  design,
  customers,
  selectedCustomerId,
  savedEstimates = [],
  onSaveEstimate,
  onDeleteEstimate,
}) => {
  const [customerId, setCustomerId] = useState<string>(
    selectedCustomerId || (customers.length > 0 ? customers[0].id : '')
  );
  const [taxPercent, setTaxPercent] = useState<number>(18);
  const [discount, setDiscount] = useState<number>(0);
  const [advancePaid, setAdvancePaid] = useState<number>(0);
  const [savedToast, setSavedToast] = useState<boolean>(false);
  const [quotationNo, setQuotationNo] = useState<string>(
    'MFD-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000)
  );

  const customer = customers.find((c) => c.id === customerId);
  const items = calculateMaterialEstimate(design);
  const subtotal = items.reduce((acc, it) => acc + it.amount, 0);
  const taxableAmount = Math.max(0, subtotal - discount);
  const taxAmount = Math.round((taxableAmount * taxPercent) / 100);
  const totalAmount = taxableAmount + taxAmount;
  const balanceDue = Math.max(0, totalAmount - advancePaid);

  const currentEstimate: Estimate = {
    id: `est-${quotationNo}`,
    projectId: design.projectId,
    designId: design.id,
    designName: design.name,
    customerId: customerId,
    quotationNumber: quotationNo,
    date: new Date().toISOString().split('T')[0],
    validUntil: '15 Days from Date of Issue',
    items,
    subtotal,
    taxRatePercent: taxPercent,
    taxAmount,
    discountAmount: discount,
    totalAmount,
    termsAndConditions: [
      '50% advance on PO confirmation',
      '40% on delivery of factory-cut & edged panels',
      '10% upon final installation handover',
    ],
    advancePaid,
    balanceDue,
    status: 'draft',
    updatedAt: new Date().toISOString(),
  };

  const handleDownloadPdf = () => {
    generateQuotationPdf(design, currentEstimate, customer);
    if (onSaveEstimate) {
      onSaveEstimate(currentEstimate);
    }
  };

  const handleSaveEstimateLocally = () => {
    if (!onSaveEstimate) return;
    onSaveEstimate(currentEstimate);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const whatsappText =
    `*Quotation from Modern Furniture Designer*\n` +
    `Quote #: ${quotationNo}\n` +
    `Project: ${design.name} (${design.widthInches}" x ${design.heightInches}" x ${design.depthInches}")\n` +
    `Total Cost: $${totalAmount.toLocaleString()}\n` +
    `Advance Paid: $${advancePaid.toLocaleString()}\n` +
    `Balance Due: $${balanceDue.toLocaleString()}\n\n` +
    `Includes ${design.carcassBoardThickness || 18}mm carcass & ${design.backBoardThickness || 12}mm back calibrated ply, hardware, edge-banding & labor.`;

  const whatsappPhone = customer?.whatsapp ? customer.whatsapp.replace(/\D/g, '') : '';
  const whatsappUrl = whatsappPhone
    ? `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(whatsappText)}`
    : `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  return (
    <div className="space-y-4">
      {/* Top Controls Bar */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-sky-400" />
            Official Quotation & Payment Invoice
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Quote #{quotationNo} &bull; Valid for 15 Days &bull; {design.carcassBoardThickness || 18}mm Carcass / {design.backBoardThickness || 12}mm Backing Specs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {onSaveEstimate && (
            <button
              onClick={handleSaveEstimateLocally}
              className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-700/50 text-xs font-semibold px-3 py-2 rounded-lg transition"
            >
              {savedToast ? <Check className="w-4 h-4 text-emerald-400" /> : <Save className="w-4 h-4" />}
              <span>{savedToast ? 'Saved Offline' : 'Save Estimate'}</span>
            </button>
          )}
          <button
            onClick={handleDownloadPdf}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow transition"
          >
            <Download className="w-4 h-4" />
            Download PDF Quotation
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-2 rounded-lg shadow transition"
            title="Share via WhatsApp"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Client & Tax Settings */}
      <div className="bg-slate-900/80 border border-slate-700/60 p-4 rounded-xl grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <label className="block text-slate-400 mb-1 font-medium">Select Client / Customer</label>
          <select
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.city || 'Site'})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-slate-400 mb-1 font-medium">GST / Tax Rate (%)</label>
          <input
            type="number"
            value={taxPercent}
            onChange={(e) => setTaxPercent(Number(e.target.value))}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="block text-slate-400 mb-1 font-medium">Discount Amount ($)</label>
          <input
            type="number"
            value={discount}
            onChange={(e) => setDiscount(Number(e.target.value))}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="block text-slate-400 mb-1 font-medium">Advance Received ($)</label>
          <input
            type="number"
            value={advancePaid}
            onChange={(e) => setAdvancePaid(Number(e.target.value))}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* Invoice Preview Sheet */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-5">
        {/* Invoice Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-4 border-b border-slate-800">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-100">MODERN FURNITURE DESIGNER</h1>
            <p className="text-xs text-sky-400 font-medium">Modular Carpentry & Interior Systems</p>
            <p className="text-[11px] text-slate-400 mt-1">{design.carcassBoardThickness || 18}mm Calibrated Plywood &bull; {design.backBoardThickness || 12}mm Backing &bull; 2mm Edge Banding</p>
          </div>

          <div className="text-right text-xs space-y-1">
            <div className="font-bold text-slate-200">QUOTATION: {quotationNo}</div>
            <div className="text-slate-400">Date: {new Date().toLocaleDateString()}</div>
            <div className="text-slate-400">Status: <span className="text-amber-400 font-semibold">Active Quote</span></div>
          </div>
        </div>

        {/* Bill To & Project Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 text-xs">
          <div>
            <h4 className="text-[11px] font-bold text-sky-400 uppercase tracking-wider mb-1">Prepared For:</h4>
            <div className="font-semibold text-slate-200 text-sm">{customer?.name || 'Customer Name'}</div>
            <div className="text-slate-400 mt-0.5">{customer?.phone}</div>
            <div className="text-slate-400">{customer?.siteAddress}</div>
            <div className="text-slate-400">{customer?.city}</div>
          </div>

          <div>
            <h4 className="text-[11px] font-bold text-sky-400 uppercase tracking-wider mb-1">Design Specs:</h4>
            <div className="font-semibold text-slate-200 text-sm">{design.name}</div>
            <div className="text-slate-400 mt-0.5">
              Dimensions: {design.widthInches}&quot; (W) × {design.heightInches}&quot; (H) × {design.depthInches}&quot; (D)
            </div>
            <div className="text-slate-400">Finish: {design.externalFinish.replace('_', ' ').toUpperCase()}</div>
            <div className="text-slate-400">Material: {design.materialType.replace('_', ' ').toUpperCase()}</div>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-800/80 text-slate-400 uppercase text-[10px] font-semibold border-b border-slate-700">
              <tr>
                <th className="py-2 px-3">Item & Description</th>
                <th className="py-2 px-3">Category</th>
                <th className="py-2 px-3 text-right">Qty</th>
                <th className="py-2 px-3">Unit</th>
                <th className="py-2 px-3 text-right">Rate</th>
                <th className="py-2 px-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {items.map((it, idx) => (
                <tr key={idx} className="hover:bg-slate-800/40 transition">
                  <td className="py-2 px-3 font-medium text-slate-200">{it.name}</td>
                  <td className="py-2 px-3 uppercase text-[9px] text-slate-400">{it.category}</td>
                  <td className="py-2 px-3 text-right font-mono text-sky-400 font-semibold">{it.quantity}</td>
                  <td className="py-2 px-3 text-slate-400 text-[11px]">{it.unit}</td>
                  <td className="py-2 px-3 text-right font-mono text-slate-300">${it.rate.toLocaleString()}</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold text-slate-100">
                    ${it.amount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Calculation Totals */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-4 border-t border-slate-800">
          <div className="text-xs text-slate-400 space-y-1 max-w-sm">
            <h5 className="font-semibold text-slate-300">Payment Milestones:</h5>
            <p>1. 50% Advance Booking: <span className="text-slate-200 font-medium">${Math.round(totalAmount * 0.5).toLocaleString()}</span></p>
            <p>2. 40% Material Dispatch: <span className="text-slate-200 font-medium">${Math.round(totalAmount * 0.4).toLocaleString()}</span></p>
            <p>3. 10% Handover & Inspection: <span className="text-slate-200 font-medium">${Math.round(totalAmount * 0.1).toLocaleString()}</span></p>
          </div>

          <div className="w-full sm:w-72 bg-slate-950/70 p-4 rounded-xl border border-slate-800 text-xs space-y-2">
            <div className="flex justify-between text-slate-400">
              <span>Subtotal:</span>
              <span className="font-mono text-slate-200">${subtotal.toLocaleString()}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount:</span>
                <span className="font-mono">- ${discount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-400">
              <span>GST / Tax ({taxPercent}%):</span>
              <span className="font-mono text-slate-200">${taxAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between font-bold text-sm text-slate-100 pt-2 border-t border-slate-800">
              <span>Grand Total:</span>
              <span className="text-sky-400 font-mono">${totalAmount.toLocaleString()}</span>
            </div>
            {advancePaid > 0 && (
              <div className="flex justify-between text-amber-400 pt-1">
                <span>Advance Paid:</span>
                <span className="font-mono">- ${advancePaid.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-emerald-400 pt-1 border-t border-slate-800/80">
              <span>Balance Due:</span>
              <span className="font-mono text-base">${balanceDue.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Offline Estimates & Invoices */}
      {savedEstimates.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
          <h3 className="font-bold text-slate-100 flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-400" />
            <span>Saved Offline Quotations &amp; Invoices ({savedEstimates.length})</span>
          </h3>
          <div className="divide-y divide-slate-800">
            {savedEstimates.map((est) => {
              const estCust = customers.find((c) => c.id === est.customerId);
              return (
                <div key={est.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-slate-100">
                      {est.quotationNumber} &bull; {est.designName || design.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {estCust?.name || 'Client'} &bull; {est.date} &bull; Total: <strong className="text-sky-400">${est.totalAmount.toLocaleString()}</strong> &bull; Due: <strong className="text-emerald-400">${est.balanceDue.toLocaleString()}</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setQuotationNo(est.quotationNumber);
                        setCustomerId(est.customerId);
                        setTaxPercent(est.taxRatePercent);
                        setDiscount(est.discountAmount);
                        setAdvancePaid(est.advancePaid);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-sky-600 text-slate-200 hover:text-white font-semibold transition"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => generateQuotationPdf(design, est, estCust)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 font-semibold transition flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      PDF
                    </button>
                    {onDeleteEstimate && (
                      <button
                        type="button"
                        onClick={() => onDeleteEstimate(est.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-950 text-slate-400 hover:text-red-400 transition"
                        title="Delete Saved Estimate"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
