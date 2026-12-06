import { CutPiece, BoardThickness } from '../types/furniture';

export interface PlacedPiece {
  id: string;
  name: string;
  partType: string;
  category: string;
  x: number; // inches from left of sheet
  y: number; // inches from top of sheet
  width: number; // inches along 96" axis
  height: number; // inches along 48" axis
  thicknessMm: BoardThickness;
  isRotated: boolean;
  edgeBandingCode: string;
}

export interface NestedSheet {
  sheetIndex: number;
  thicknessMm: BoardThickness;
  sheetWidthInches: number; // 96
  sheetHeightInches: number; // 48
  pieces: PlacedPiece[];
  usedAreaSqInches: number;
  totalAreaSqInches: number;
  efficiencyPercent: number;
  scrapAreaSqInches: number;
}

interface FreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Optimizes cut pieces onto standard 8ft x 4ft (96" x 48") plywood sheets
 * using a 2D guillotine cutting stock algorithm with 3.2mm (1/8") saw blade kerf.
 */
export function optimizeSheetLayout(
  pieces: CutPiece[],
  thicknessMm: BoardThickness
): NestedSheet[] {
  const SHEET_W = 96.0; // 8 feet in inches
  const SHEET_H = 48.0; // 4 feet in inches
  const KERF = 0.125; // 1/8" saw blade kerf (~3.2mm)
  const TOTAL_SHEET_AREA = SHEET_W * SHEET_H; // 4608 sq in

  // Filter pieces matching thickness and expand by quantity
  const flatPieces: {
    piece: CutPiece;
    itemIndex: number;
    w: number;
    h: number;
    area: number;
  }[] = [];

  pieces
    .filter((p) => p.thicknessMm === thicknessMm)
    .forEach((p) => {
      for (let q = 0; q < p.quantity; q++) {
        const w = p.lengthInches;
        const h = p.widthInches;
        flatPieces.push({
          piece: p,
          itemIndex: q + 1,
          w,
          h,
          area: w * h,
        });
      }
    });

  if (flatPieces.length === 0) {
    return [];
  }

  // Sort pieces by max dimension descending, then area descending (Best Fit Decreasing)
  flatPieces.sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.area - a.area);

  const sheets: {
    freeRects: FreeRect[];
    placed: PlacedPiece[];
    usedArea: number;
  }[] = [];

  const openNewSheet = () => {
    sheets.push({
      freeRects: [{ x: 0, y: 0, w: SHEET_W, h: SHEET_H }],
      placed: [],
      usedArea: 0,
    });
    return sheets[sheets.length - 1];
  };

  openNewSheet();

  for (const item of flatPieces) {
    let placed = false;

    // Try to place on existing sheets first
    for (const sheet of sheets) {
      let bestRectIdx = -1;
      let bestFitScore = Number.MAX_VALUE;
      let useRotated = false;

      for (let rIdx = 0; rIdx < sheet.freeRects.length; rIdx++) {
        const fr = sheet.freeRects[rIdx];

        // Try standard orientation
        if (item.w + KERF <= fr.w + 0.001 && item.h + KERF <= fr.h + 0.001) {
          const leftoverArea = fr.w * fr.h - item.w * item.h;
          if (leftoverArea < bestFitScore) {
            bestFitScore = leftoverArea;
            bestRectIdx = rIdx;
            useRotated = false;
          }
        }

        // Try rotated 90 degrees
        if (item.h + KERF <= fr.w + 0.001 && item.w + KERF <= fr.h + 0.001) {
          const leftoverArea = fr.w * fr.h - item.h * item.w;
          if (leftoverArea < bestFitScore) {
            bestFitScore = leftoverArea;
            bestRectIdx = rIdx;
            useRotated = true;
          }
        }
      }

      if (bestRectIdx !== -1) {
        const fr = sheet.freeRects.splice(bestRectIdx, 1)[0];
        const pw = useRotated ? item.h : item.w;
        const ph = useRotated ? item.w : item.h;

        const eb = [
          item.piece.edgeBandingSides.l1 ? 'L1' : '',
          item.piece.edgeBandingSides.l2 ? 'L2' : '',
          item.piece.edgeBandingSides.w1 ? 'W1' : '',
          item.piece.edgeBandingSides.w2 ? 'W2' : '',
        ]
          .filter(Boolean)
          .join('+');

        sheet.placed.push({
          id: `${item.piece.id}-${item.itemIndex}`,
          name: `${item.piece.name} (#${item.itemIndex})`,
          partType: item.piece.partType,
          category: item.piece.category || 'carcass',
          x: Math.round(fr.x * 100) / 100,
          y: Math.round(fr.y * 100) / 100,
          width: Math.round(pw * 100) / 100,
          height: Math.round(ph * 100) / 100,
          thicknessMm,
          isRotated: useRotated,
          edgeBandingCode: eb || 'None',
        });

        sheet.usedArea += pw * ph;

        // Guillotine split free rectangle into two remaining sub-rectangles:
        // Option 1: Right strip and Bottom strip
        const rightW = fr.w - (pw + KERF);
        const bottomH = fr.h - (ph + KERF);

        if (rightW > 1.0) {
          sheet.freeRects.push({
            x: fr.x + pw + KERF,
            y: fr.y,
            w: rightW,
            h: ph,
          });
        }
        if (bottomH > 1.0) {
          sheet.freeRects.push({
            x: fr.x,
            y: fr.y + ph + KERF,
            w: fr.w,
            h: bottomH,
          });
        }

        placed = true;
        break;
      }
    }

    // If piece didn't fit on any existing sheet, open a new sheet
    if (!placed) {
      const sheet = openNewSheet();
      const fr = sheet.freeRects.pop()!;
      const canFitNormal = item.w <= SHEET_W && item.h <= SHEET_H;
      const canFitRot = item.h <= SHEET_W && item.w <= SHEET_H;
      const useRotated = !canFitNormal && canFitRot;

      const pw = useRotated ? item.h : item.w;
      const ph = useRotated ? item.w : item.h;

      const eb = [
        item.piece.edgeBandingSides.l1 ? 'L1' : '',
        item.piece.edgeBandingSides.l2 ? 'L2' : '',
        item.piece.edgeBandingSides.w1 ? 'W1' : '',
        item.piece.edgeBandingSides.w2 ? 'W2' : '',
      ]
        .filter(Boolean)
        .join('+');

      sheet.placed.push({
        id: `${item.piece.id}-${item.itemIndex}`,
        name: `${item.piece.name} (#${item.itemIndex})`,
        partType: item.piece.partType,
        category: item.piece.category || 'carcass',
        x: 0,
        y: 0,
        width: Math.round(pw * 100) / 100,
        height: Math.round(ph * 100) / 100,
        thicknessMm,
        isRotated: useRotated,
        edgeBandingCode: eb || 'None',
      });

      sheet.usedArea += pw * ph;

      const rightW = SHEET_W - (pw + KERF);
      const bottomH = SHEET_H - (ph + KERF);

      if (rightW > 1.0) {
        sheet.freeRects.push({
          x: pw + KERF,
          y: 0,
          w: rightW,
          h: ph,
        });
      }
      if (bottomH > 1.0) {
        sheet.freeRects.push({
          x: 0,
          y: ph + KERF,
          w: SHEET_W,
          h: bottomH,
        });
      }
    }
  }

  // Format into final NestedSheet results
  return sheets.map((sh, idx) => {
    const used = Math.round(sh.usedArea * 10) / 10;
    const eff = Math.min(100, Math.round((used / TOTAL_SHEET_AREA) * 1000) / 10);
    const scrap = Math.max(0, Math.round((TOTAL_SHEET_AREA - used) * 10) / 10);

    return {
      sheetIndex: idx + 1,
      thicknessMm,
      sheetWidthInches: SHEET_W,
      sheetHeightInches: SHEET_H,
      pieces: sh.placed,
      usedAreaSqInches: used,
      totalAreaSqInches: TOTAL_SHEET_AREA,
      efficiencyPercent: eff,
      scrapAreaSqInches: scrap,
    };
  });
}
