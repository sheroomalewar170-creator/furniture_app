import { jsPDF } from 'jspdf';
import { Customer, Estimate, FurnitureDesign, CutPiece } from '../types/furniture';
import { formatInches, calculateSheetYield } from './cuttingListEngine';
import { calculateMaterialEstimate } from './materialCalculator';

const PRIMARY_COLOR = [30, 41, 59]; // slate-800
const ACCENT_COLOR = [2, 132, 199]; // sky-600
const LIGHT_BG = [248, 250, 252]; // slate-50

/**
 * 1. Customer Quotation & Invoice PDF
 */
export function generateQuotationPdf(
  design: FurnitureDesign,
  estimate: Estimate,
  customer?: Customer
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Header Band
  doc.setFillColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.rect(0, 0, 210, 36, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('MODERN FURNITURE DESIGNER', 14, 15);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Custom Modular Furniture & Architectural Carpentry Solutions', 14, 22);
  doc.text('Official Quotation & Payment Invoice', 14, 27);

  // Quote Metadata
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`QUOTATION #: ${estimate.quotationNumber || 'MFD-' + Date.now().toString().slice(-6)}`, 140, 15);
  doc.setFont('helvetica', 'normal');
  doc.text(`Date: ${estimate.date || new Date().toISOString().split('T')[0]}`, 140, 21);
  doc.text(`Valid Till: ${estimate.validUntil || '15 Days'}`, 140, 27);

  // Client Details Box
  doc.setFillColor(LIGHT_BG[0], LIGHT_BG[1], LIGHT_BG[2]);
  doc.rect(14, 42, 182, 30, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, 42, 182, 30, 'S');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text('CLIENT DETAILS', 18, 48);
  doc.text('FURNITURE SPECIFICATIONS', 110, 48);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(`Name: ${customer?.name || 'Valued Client'}`, 18, 54);
  doc.text(`Contact: ${customer?.phone || 'N/A'}`, 18, 59);
  doc.text(`Site: ${customer?.siteAddress || 'Site Location'}`, 18, 64);

  doc.text(`Item: ${design.name}`, 110, 54);
  doc.text(`Size: ${formatInches(design.widthInches)} (W) × ${formatInches(design.heightInches)} (H) × ${formatInches(design.depthInches)} (D)`, 110, 59);
  doc.text(`Boards: ${design.carcassBoardThickness || 18}mm Carcass / ${design.backBoardThickness}mm Back Panel`, 110, 64);

  // Table
  let y = 80;
  doc.setFillColor(ACCENT_COLOR[0], ACCENT_COLOR[1], ACCENT_COLOR[2]);
  doc.rect(14, y, 182, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('#', 16, y + 5.5);
  doc.text('Material / Description', 24, y + 5.5);
  doc.text('Category', 115, y + 5.5);
  doc.text('Qty / Unit', 140, y + 5.5);
  doc.text('Rate', 165, y + 5.5);
  doc.text('Amount', 185, y + 5.5);

  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);

  estimate.items.forEach((item, index) => {
    if (index % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, 182, 6.5, 'F');
    }
    doc.setTextColor(30, 41, 59);
    doc.text(`${index + 1}`, 16, y + 4.5);
    const cleanName = item.name.length > 50 ? item.name.substring(0, 48) + '...' : item.name;
    doc.text(cleanName, 24, y + 4.5);
    doc.text(item.category.toUpperCase(), 115, y + 4.5);
    doc.text(`${item.quantity} ${item.unit}`, 140, y + 4.5);
    doc.text(`$${item.rate.toLocaleString()}`, 165, y + 4.5);
    doc.text(`$${item.amount.toLocaleString()}`, 185, y + 4.5);
    y += 6.5;
  });

  // Totals
  y += 3;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, y, 196, y);
  y += 5;

  const rx = 135;
  doc.setFontSize(8.5);
  doc.text('Subtotal:', rx, y);
  doc.text(`$${estimate.subtotal.toLocaleString()}`, 185, y);
  y += 5;

  if (estimate.discountAmount > 0) {
    doc.text('Discount:', rx, y);
    doc.text(`- $${estimate.discountAmount.toLocaleString()}`, 185, y);
    y += 5;
  }

  doc.text(`GST / Tax (${estimate.taxRatePercent}%):`, rx, y);
  doc.text(`$${estimate.taxAmount.toLocaleString()}`, 185, y);
  y += 6;

  doc.setFillColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.rect(rx - 4, y - 4, 65, 8.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('GRAND TOTAL:', rx, y + 1.5);
  doc.text(`$${estimate.totalAmount.toLocaleString()}`, 185, y + 1.5);

  y += 12;
  if (estimate.advancePaid > 0) {
    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', 'normal');
    doc.text(`Advance Received: $${estimate.advancePaid.toLocaleString()}`, rx, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(2, 132, 199);
    doc.text(`Balance Due: $${estimate.balanceDue.toLocaleString()}`, rx, y + 5);
    y += 10;
  }

  // Terms
  doc.setTextColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text('PAYMENT TERMS & WARRANTY', 14, y);
  y += 5;
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const terms = [
    '1. 50% Advance booking deposit upon PO approval to initiate board cutting.',
    '2. 40% on dispatch of factory-edge-banded modules to site.',
    '3. 10% final balance upon installation handover and client inspection.',
    '4. 5-Year replacement warranty on all soft-close hydraulic hinges.',
  ];
  terms.forEach((t) => {
    doc.text(t, 14, y);
    y += 4;
  });

  doc.save(`${design.name.replace(/\s+/g, '_')}_Quotation.pdf`);
}

/**
 * 2. Factory Cutting List Job-Card PDF (for panel saw & CNC workshop)
 */
export function generateCuttingListPdf(design: FurnitureDesign): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pieces = design.cuttingList || [];
  const yieldData = calculateSheetYield(pieces);

  // Header
  doc.setFillColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('FACTORY CUTTING LIST & FABRICATION JOB-CARD', 14, 15);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Project Unit: ${design.name} (${formatInches(design.widthInches)} × ${formatInches(design.heightInches)} × ${formatInches(design.depthInches)})`, 14, 22);
  doc.text(`Date: ${new Date().toLocaleDateString()} | Tolerance: ±0.5mm`, 14, 27);

  // Sheet Summary KPI Bar
  doc.setFillColor(LIGHT_BG[0], LIGHT_BG[1], LIGHT_BG[2]);
  doc.rect(14, 38, 182, 16, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(14, 38, 182, 16, 'S');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text(`18mm Plywood: ${yieldData.sheets18mm} Sheets (8×4)`, 18, 45);
  doc.text(`12mm Plywood: ${yieldData.sheets12mm} Sheets (8×4)`, 80, 45);
  doc.text(`6mm Plywood: ${yieldData.sheets6mm} Sheets (8×4)`, 142, 45);

  doc.setFont('helvetica', 'normal');
  doc.text(`Total Pieces: ${pieces.reduce((a, b) => a + b.quantity, 0)}`, 18, 50);
  doc.text(`Edge Banding: ${yieldData.edgeBandingRunningMeters}m (${yieldData.edgeBandingRunningFeet} ft)`, 80, 50);
  doc.text(`Blade Kerf: 3.2mm (1/8")`, 142, 50);

  // Cutting Table
  let y = 60;
  doc.setFillColor(ACCENT_COLOR[0], ACCENT_COLOR[1], ACCENT_COLOR[2]);
  doc.rect(14, y, 182, 7.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('#', 16, y + 5);
  doc.text('Part Description', 24, y + 5);
  doc.text('Thick', 95, y + 5);
  doc.text('Length (in)', 112, y + 5);
  doc.text('Width (in)', 132, y + 5);
  doc.text('Metric (mm)', 152, y + 5);
  doc.text('Qty', 175, y + 5);
  doc.text('Edge Band', 183, y + 5);

  y += 7.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);

  pieces.forEach((p, i) => {
    if (i % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, 182, 6, 'F');
    }
    doc.setTextColor(30, 41, 59);
    doc.text(`${i + 1}`, 16, y + 4.2);
    doc.text(p.name.length > 42 ? p.name.substring(0, 40) + '..' : p.name, 24, y + 4.2);
    doc.text(`${p.thicknessMm}mm`, 95, y + 4.2);
    doc.text(`${p.lengthInches}"`, 112, y + 4.2);
    doc.text(`${p.widthInches}"`, 132, y + 4.2);
    doc.text(`${p.lengthMm}×${p.widthMm}`, 152, y + 4.2);
    doc.text(`${p.quantity}`, 176, y + 4.2);

    const eb = [
      p.edgeBandingSides.l1 ? 'L1' : '',
      p.edgeBandingSides.l2 ? 'L2' : '',
      p.edgeBandingSides.w1 ? 'W1' : '',
      p.edgeBandingSides.w2 ? 'W2' : '',
    ].filter(Boolean).join('+');
    doc.text(eb || '-', 183, y + 4.2);

    y += 6;
    if (y > 275) {
      doc.addPage();
      y = 15;
    }
  });

  doc.save(`${design.name.replace(/\s+/g, '_')}_Cutting_List.pdf`);
}

/**
 * 3. Material Estimate & BOM PDF
 */
export function generateMaterialEstimatePdf(design: FurnitureDesign): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const items = calculateMaterialEstimate(design);
  const total = items.reduce((a, b) => a + b.amount, 0);

  doc.setFillColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('MATERIAL ESTIMATE & BILL OF MATERIALS (BOM)', 14, 16);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Unit: ${design.name} | Date: ${new Date().toLocaleDateString()}`, 14, 23);

  let y = 42;
  doc.setFillColor(ACCENT_COLOR[0], ACCENT_COLOR[1], ACCENT_COLOR[2]);
  doc.rect(14, y, 182, 7.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('#', 16, y + 5);
  doc.text('Material / Component', 24, y + 5);
  doc.text('Category', 115, y + 5);
  doc.text('Qty / Unit', 140, y + 5);
  doc.text('Rate', 165, y + 5);
  doc.text('Amount', 185, y + 5);

  y += 7.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);

  items.forEach((it, i) => {
    if (i % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, 182, 6, 'F');
    }
    doc.setTextColor(30, 41, 59);
    doc.text(`${i + 1}`, 16, y + 4.2);
    doc.text(it.name.length > 50 ? it.name.substring(0, 48) + '..' : it.name, 24, y + 4.2);
    doc.text(it.category.toUpperCase(), 115, y + 4.2);
    doc.text(`${it.quantity} ${it.unit}`, 140, y + 4.2);
    doc.text(`$${it.rate.toLocaleString()}`, 165, y + 4.2);
    doc.text(`$${it.amount.toLocaleString()}`, 185, y + 4.2);
    y += 6;
  });

  y += 4;
  doc.setFillColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.rect(125, y, 71, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL ESTIMATE:', 130, y + 5.5);
  doc.text(`$${total.toLocaleString()}`, 185, y + 5.5);

  doc.save(`${design.name.replace(/\s+/g, '_')}_Material_BOM.pdf`);
}

/**
 * 4. Furniture Design Report PDF
 */
export function generateProjectDesignReportPdf(design: FurnitureDesign, customer?: Customer): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('FURNITURE ARCHITECTURAL DESIGN REPORT', 14, 16);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Design: ${design.name} | Type: ${design.type.toUpperCase()}`, 14, 23);

  let y = 42;
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('1. GENERAL SPECIFICATIONS', 14, y);
  y += 6;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`• Width: ${formatInches(design.widthInches)} (${Math.round(design.widthInches * 25.4)} mm)`, 16, y);
  y += 5;
  doc.text(`• Height: ${formatInches(design.heightInches)} (${Math.round(design.heightInches * 25.4)} mm)`, 16, y);
  y += 5;
  doc.text(`• Depth: ${formatInches(design.depthInches)} (${Math.round(design.depthInches * 25.4)} mm)`, 16, y);
  y += 5;
  doc.text(`• Carcass Board: ${design.carcassBoardThickness || 18}mm Calibrated Plywood (Grade: ${design.materialType.replace('_', ' ').toUpperCase()})`, 16, y);
  y += 5;
  doc.text(`• Backing / Internal Board: ${design.backBoardThickness}mm Core Board`, 16, y);
  y += 5;
  doc.text(`• External Finish: ${design.externalFinish.replace('_', ' ').toUpperCase()}`, 16, y);
  y += 5;
  doc.text(`• Edge Banding: ${design.edgeBandingThickness}mm PVC High-Impact Tape`, 16, y);

  y += 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('2. CARPENTRY ASSEMBLY STANDARDS', 14, y);
  y += 6;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  const standards = [
    '• Joint Construction: Dowel + Confirmat Screw / Minifix Cam lock joinery.',
    '• Rebate / Groove: 8mm depth groove for back panel rebate with 2mm clearance.',
    '• Hinge Positioning: 100mm from top and bottom edges; 3rd hinge equidistant on doors > 1800mm.',
    '• Drawer Channel Allowance: 12.7mm (1/2 inch) side clearance per side for telescopic runners.',
  ];
  standards.forEach((s) => {
    doc.text(s, 16, y);
    y += 5;
  });

  if (customer) {
    y += 8;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('3. SITE & CLIENT NOTES', 14, y);
    y += 6;
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`Client: ${customer.name} | Phone: ${customer.phone}`, 16, y);
    y += 5;
    doc.text(`Site Address: ${customer.siteAddress}`, 16, y);
  }

  doc.save(`${design.name.replace(/\s+/g, '_')}_Design_Report.pdf`);
}

/**
 * 5. Export Project Data to CSV
 */
export function exportProjectCsv(design: FurnitureDesign): void {
  const pieces = design.cuttingList || [];
  const items = calculateMaterialEstimate(design);

  const lines: string[] = [];
  lines.push(`--- CUTTING LIST FOR ${design.name.toUpperCase()} ---`);
  lines.push('Part Name,Category,Thickness (mm),Length (in),Width (in),Length (mm),Width (mm),Quantity,Edge Banding,Notes');

  pieces.forEach((p) => {
    const eb = [
      p.edgeBandingSides.l1 ? 'L1' : '',
      p.edgeBandingSides.l2 ? 'L2' : '',
      p.edgeBandingSides.w1 ? 'W1' : '',
      p.edgeBandingSides.w2 ? 'W2' : '',
    ].filter(Boolean).join('+');

    lines.push(
      `"${p.name}","${p.category || 'carcass'}",${p.thicknessMm},${p.lengthInches},${p.widthInches},${p.lengthMm},${p.widthMm},${p.quantity},"${eb || 'None'}","${p.notes || ''}"`
    );
  });

  lines.push('');
  lines.push(`--- BILL OF MATERIALS FOR ${design.name.toUpperCase()} ---`);
  lines.push('Item Description,Category,Quantity,Unit,Unit Rate ($),Total Amount ($)');

  items.forEach((it) => {
    lines.push(
      `"${it.name}","${it.category}",${it.quantity},"${it.unit}",${it.rate},${it.amount}`
    );
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${design.name.replace(/\s+/g, '_')}_Data_Export.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
