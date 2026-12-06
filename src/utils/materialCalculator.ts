import { FurnitureDesign, MaterialCostItem } from '../types/furniture';
import { generateCuttingList, calculateSheetYield, getKitchenLinearRunInches } from './cuttingListEngine';

export interface MaterialRates {
  plywood18mmPerSheet: number; // e.g. 2450 per 8x4 sheet
  plywood12mmPerSheet: number; // e.g. 1750 per 8x4 sheet
  plywood6mmPerSheet: number; // e.g. 950 per 8x4 sheet
  laminateExternalPerSheet: number; // e.g. 1600 per 8x4 sheet
  laminateInternalPerSheet: number; // e.g. 650 per 8x4 sheet
  edgeBandRoll50m: number; // e.g. 650 per 50m roll
  autoHingesPair: number; // e.g. 380 per pair
  telescopicChannelPair: number; // e.g. 480 per pair
  designerHandlePiece: number; // e.g. 220 per piece
  fevicolAdhesiveKg: number; // e.g. 280 per kg
  screwsAndHardwareLumpSum: number; // e.g. 1200
  carpentryLaborPerSqFt: number; // e.g. 350 per sq.ft of front elevation
  bedHydraulicKit: number; // e.g. 3800 per pair
}

export const DEFAULT_RATES: MaterialRates = {
  plywood18mmPerSheet: 2450,
  plywood12mmPerSheet: 1750,
  plywood6mmPerSheet: 950,
  laminateExternalPerSheet: 1600,
  laminateInternalPerSheet: 650,
  edgeBandRoll50m: 650,
  autoHingesPair: 380,
  telescopicChannelPair: 480,
  designerHandlePiece: 220,
  fevicolAdhesiveKg: 280,
  screwsAndHardwareLumpSum: 1200,
  carpentryLaborPerSqFt: 350,
  bedHydraulicKit: 3800,
};

export function calculateMaterialEstimate(
  design: FurnitureDesign,
  rates: MaterialRates = DEFAULT_RATES
): MaterialCostItem[] {
  const cuttingList =
    design.cuttingList && design.cuttingList.length > 0
      ? design.cuttingList
      : generateCuttingList(design);

  const yieldData = calculateSheetYield(cuttingList);
  const items: MaterialCostItem[] = [];

  // 1. Plywood 18mm
  if (yieldData.sheets18mm > 0) {
    items.push({
      name: `18mm Calibrated Plywood (8ft x 4ft sheets)`,
      category: 'plywood',
      unit: 'Sheet (8x4)',
      quantity: yieldData.sheets18mm,
      rate: rates.plywood18mmPerSheet,
      amount: yieldData.sheets18mm * rates.plywood18mmPerSheet,
    });
  }

  // 2. Plywood 12mm
  if (yieldData.sheets12mm > 0) {
    items.push({
      name: `12mm Core Plywood (8ft x 4ft sheets)`,
      category: 'plywood',
      unit: 'Sheet (8x4)',
      quantity: yieldData.sheets12mm,
      rate: rates.plywood12mmPerSheet,
      amount: yieldData.sheets12mm * rates.plywood12mmPerSheet,
    });
  }

  // 3. Plywood 6mm
  if (yieldData.sheets6mm > 0) {
    items.push({
      name: `6mm Backing / Drawer Bottom Plywood (8ft x 4ft sheets)`,
      category: 'plywood',
      unit: 'Sheet (8x4)',
      quantity: yieldData.sheets6mm,
      rate: rates.plywood6mmPerSheet,
      amount: yieldData.sheets6mm * rates.plywood6mmPerSheet,
    });
  }

  // 4. Laminates (handles both 18mm and 12mm primary carcass boards)
  const totalPlySheets = yieldData.sheets18mm + yieldData.sheets12mm + yieldData.sheets6mm;
  const primarySheets = design.carcassBoardThickness === 12
    ? yieldData.sheets12mm
    : yieldData.sheets18mm || yieldData.sheets12mm;
  const exteriorLaminateSheets = Math.max(1, Math.ceil(primarySheets * 0.7));
  const internalLinerSheets = Math.max(1, Math.ceil(totalPlySheets * 0.6));

  items.push({
    name: `External Decorative Finish (${design.externalFinish.replace('_', ' ').toUpperCase()})`,
    category: 'laminate',
    unit: 'Sheet (8x4)',
    quantity: exteriorLaminateSheets,
    rate: rates.laminateExternalPerSheet,
    amount: exteriorLaminateSheets * rates.laminateExternalPerSheet,
  });

  items.push({
    name: `Internal 0.8mm Liner Off-White Laminate`,
    category: 'laminate',
    unit: 'Sheet (8x4)',
    quantity: internalLinerSheets,
    rate: rates.laminateInternalPerSheet,
    amount: internalLinerSheets * rates.laminateInternalPerSheet,
  });

  // 5. PVC Edge Banding Tape
  const rollsRequired = Math.max(1, Math.ceil(yieldData.edgeBandingRunningMeters / 50));
  items.push({
    name: `PVC Edge Banding Tape (50m roll, ${design.edgeBandingThickness}mm thick)`,
    category: 'edge_band',
    unit: 'Roll (50m)',
    quantity: rollsRequired,
    rate: rates.edgeBandRoll50m,
    amount: rollsRequired * rates.edgeBandRoll50m,
  });

  // 6. Hardware Fittings
  const doorPieces = cuttingList.filter((p) => p.partType === 'door');
  const totalDoors = doorPieces.reduce((acc, p) => acc + p.quantity, 0);
  const hingesPairs = Math.max(totalDoors > 0 ? 2 : 0, totalDoors * 2);

  if (hingesPairs > 0) {
    items.push({
      name: `Soft-Close Concealed Auto Hinges (0 Crank / Hydraulic)`,
      category: 'hardware',
      unit: 'Pair',
      quantity: hingesPairs,
      rate: rates.autoHingesPair,
      amount: hingesPairs * rates.autoHingesPair,
    });
  }

  // Drawers
  const drawerPieces = cuttingList.filter((p) => p.partType === 'drawer_front');
  const totalDrawers = drawerPieces.reduce((acc, p) => acc + p.quantity, 0);
  if (totalDrawers > 0) {
    items.push({
      name: `Heavy-Duty Telescopic Ball Bearing Drawer Slides (45kg)`,
      category: 'hardware',
      unit: 'Pair',
      quantity: totalDrawers,
      rate: rates.telescopicChannelPair,
      amount: totalDrawers * rates.telescopicChannelPair,
    });
  }

  // Bed Hydraulic Kit (if Bed with hydraulic storage)
  if (design.type === 'bed' && design.bedConfig?.hasHydraulicStorage) {
    items.push({
      name: `Heavy-Duty Gas-Spring Hydraulic Bed Lift Mechanism Kit (150kg)`,
      category: 'hardware',
      unit: 'Set',
      quantity: 1,
      rate: rates.bedHydraulicKit,
      amount: rates.bedHydraulicKit,
    });
  }

  // Handles
  const handlesCount = totalDoors + totalDrawers;
  if (handlesCount > 0) {
    items.push({
      name: `Architectural Profile Edge / Pull Handles`,
      category: 'hardware',
      unit: 'Pcs',
      quantity: handlesCount,
      rate: rates.designerHandlePiece,
      amount: handlesCount * rates.designerHandlePiece,
    });
  }

  // Adhesive & Fasteners
  const glueKg = Math.max(2, Math.ceil(totalPlySheets * 1.5));
  items.push({
    name: `Synthetic Resin Adhesive (Fevicol Marine/Pro)`,
    category: 'misc',
    unit: 'Kg',
    quantity: glueKg,
    rate: rates.fevicolAdhesiveKg,
    amount: glueKg * rates.fevicolAdhesiveKg,
  });

  items.push({
    name: `Fasteners (1.5" & 2" Star Screws, Brackets, Buffer Legs)`,
    category: 'misc',
    unit: 'Lump Sum',
    quantity: 1,
    rate: rates.screwsAndHardwareLumpSum,
    amount: rates.screwsAndHardwareLumpSum,
  });

  // 7. Carpentry Labor (handles multi-wing kitchens & tables accurately)
  const effectiveW = design.type === 'kitchen' ? getKitchenLinearRunInches(design) : design.widthInches;
  const effectiveH =
    design.type === 'kitchen'
      ? (design.kitchenConfig?.hasLowerCabinets !== false ? design.heightInches : 0) +
        (design.kitchenConfig?.hasWallCabinets ? (design.kitchenConfig.wallCabinetHeightInches || 28) : 0)
      : design.type === 'table'
      ? Math.max(design.depthInches, design.heightInches)
      : design.heightInches;

  const frontElevationSqFt = Math.max(
    10,
    Math.round(((effectiveW * effectiveH) / 144) * 10) / 10
  );
  items.push({
    name: `Skilled Carpentry Fabrication, Edge-Banding & Site Erection`,
    category: 'labor',
    unit: 'Sq.Ft (Elevation)',
    quantity: frontElevationSqFt,
    rate: rates.carpentryLaborPerSqFt,
    amount: Math.round(frontElevationSqFt * rates.carpentryLaborPerSqFt),
  });

  return items;
}
