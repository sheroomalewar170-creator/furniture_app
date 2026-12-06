import { CutPiece, FurnitureDesign, BoardThickness } from '../types/furniture';

const THICK_18_INCH = 18 / 25.4; // ~0.7087 in
const THICK_12_INCH = 12 / 25.4; // ~0.4724 in
const THICK_6_INCH = 6 / 25.4; // ~0.2362 in

export function inchToMm(inch: number): number {
  return Math.round(inch * 25.4 * 10) / 10;
}

export function formatInches(val: number): string {
  const rounded = Math.round(val * 100) / 100;
  return `${rounded}"`;
}

/**
 * Helper to compute effective linear run width (in inches) for modular kitchens
 */
export function getKitchenLinearRunInches(design: FurnitureDesign): number {
  const W = Math.max(24, design.widthInches || 96);
  const baseD = Math.max(18, design.depthInches || 24);
  const cfg = design.kitchenConfig;
  if (!cfg) return W;

  if (cfg.layoutType === 'l_shaped') {
    const leg = Math.max(24, cfg.wingLeftLengthInches ?? 72);
    return W + Math.max(12, leg - baseD);
  }
  if (cfg.layoutType === 'u_shaped') {
    const leftLeg = Math.max(24, cfg.wingLeftLengthInches ?? 72);
    const rightLeg = Math.max(24, cfg.wingRightLengthInches ?? 72);
    return W + Math.max(12, leftLeg - baseD) + Math.max(12, rightLeg - baseD);
  }
  if (cfg.layoutType === 'parallel') {
    const opp = Math.max(24, cfg.wingLeftLengthInches ?? W);
    return W + opp;
  }
  return W;
}

/**
 * Generate automatic carpentry cutting list for a furniture design
 */
export function generateCuttingList(design: FurnitureDesign): CutPiece[] {
  const pieces: CutPiece[] = [];
  const { widthInches: W, heightInches: H, depthInches: D, type } = design;
  const carcassThickness: BoardThickness = design.carcassBoardThickness === 12 ? 12 : 18;
  const THICK_CARCASS = carcassThickness === 12 ? THICK_12_INCH : THICK_18_INCH;
  const backThickness: BoardThickness = design.backBoardThickness === 6 ? 6 : 12;

  if (type === 'wardrobe') {
    const config = design.wardrobeConfig || {
      sections: 3,
      doorsType: 'hinged',
      hasLoft: false,
      loftHeightInches: 18,
      drawersCount: 2,
      hangingRodsCount: 2,
      shelvesCount: 6,
    };

    const skirtingH = 3.0; // 3 inches skirting
    const effectiveH = Math.max(18, H - skirtingH);
    const internalW = Math.max(12, W - 2 * THICK_CARCASS);
    const sections = Math.max(1, config.sections || 3);
    const sectionW = (internalW - (sections - 1) * THICK_CARCASS) / sections;

    // 1. Carcass Sides (Left & Right)
    pieces.push({
      id: 'w-side-lr',
      name: `Carcass Side Panels (Left & Right, ${carcassThickness}mm)`,
      category: 'carcass',
      partType: 'carcass_side',
      lengthInches: H,
      widthInches: D,
      thicknessMm: carcassThickness,
      quantity: 2,
      lengthMm: inchToMm(H),
      widthMm: inchToMm(D),
      edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      notes: `Front edge banded with ${design.edgeBandingThickness || 2}mm PVC tape`,
    });

    // 2. Carcass Top & Bottom Panels
    pieces.push({
      id: 'w-top-bottom',
      name: 'Carcass Top & Bottom Panels',
      category: 'carcass',
      partType: 'carcass_top_bottom',
      lengthInches: internalW,
      widthInches: D,
      thicknessMm: carcassThickness,
      quantity: 2,
      lengthMm: inchToMm(internalW),
      widthMm: inchToMm(D),
      edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      notes: 'Front edge banded',
    });

    // 3. Skirting Kickboards
    pieces.push({
      id: 'w-skirting',
      name: 'Base Skirting Kickboards',
      category: 'carcass',
      partType: 'skirting',
      lengthInches: internalW,
      widthInches: skirtingH,
      thicknessMm: carcassThickness,
      quantity: 2,
      lengthMm: inchToMm(internalW),
      widthMm: inchToMm(skirtingH),
      edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
    });

    // 4. Vertical Partition Dividers
    if (sections > 1) {
      const dividerH = effectiveH - 2 * THICK_CARCASS;
      pieces.push({
        id: 'w-divider',
        name: `Vertical Dividers (${sections} Sections)`,
        category: 'carcass',
        partType: 'divider',
        lengthInches: dividerH,
        widthInches: Math.max(8, D - 0.75),
        thicknessMm: carcassThickness,
        quantity: sections - 1,
        lengthMm: inchToMm(dividerH),
        widthMm: inchToMm(Math.max(8, D - 0.75)),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
        notes: 'Front edge banded',
      });
    }

    // 5. Internal Shelves
    if ((config.shelvesCount || 0) > 0) {
      pieces.push({
        id: 'w-shelves',
        name: 'Internal Storage Shelves',
        category: 'shelf',
        partType: 'shelf',
        lengthInches: sectionW,
        widthInches: Math.max(8, D - 1.0),
        thicknessMm: carcassThickness,
        quantity: config.shelvesCount,
        lengthMm: inchToMm(sectionW),
        widthMm: inchToMm(Math.max(8, D - 1.0)),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
        notes: 'Front visible edge banded with PVC',
      });
    }

    // 6. Back Panel (12mm or 6mm Plywood)
    pieces.push({
      id: 'w-back',
      name: `Carcass Back Panel (${backThickness}mm Ply in rebate)`,
      category: 'back_panel',
      partType: 'back_panel',
      lengthInches: effectiveH - 0.25,
      widthInches: W - 0.25,
      thicknessMm: backThickness,
      quantity: 1,
      lengthMm: inchToMm(effectiveH - 0.25),
      widthMm: inchToMm(W - 0.25),
      edgeBandingSides: { l1: false, l2: false, w1: false, w2: false },
      notes: `${backThickness}mm board grooved into rebate`,
    });

    // 7. Shutters / Doors
    const doorGap = 0.125;
    const doorW = W / sections - doorGap;
    const doorH = effectiveH - 0.25;
    pieces.push({
      id: 'w-doors',
      name: config.doorsType === 'sliding' ? 'Sliding Wardrobe Shutters' : 'Hinged Wardrobe Shutters',
      category: 'shutter',
      partType: 'door',
      lengthInches: doorH,
      widthInches: doorW,
      thicknessMm: carcassThickness,
      quantity: sections,
      lengthMm: inchToMm(doorH),
      widthMm: inchToMm(doorW),
      edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      notes: 'All 4 edges banded with 2mm PVC tape',
    });

    // 8. Internal Drawers
    if ((config.drawersCount || 0) > 0) {
      const drawerFrontW = Math.max(6, sectionW - 0.5);
      const drawerDepth = Math.max(10, D - 3.0);
      const drawerSideH = 5.5;

      pieces.push({
        id: 'w-drawer-front',
        name: 'Internal Drawer Front Shutters',
        category: 'drawer',
        partType: 'drawer_front',
        lengthInches: drawerFrontW,
        widthInches: 7.0,
        thicknessMm: carcassThickness,
        quantity: config.drawersCount,
        lengthMm: inchToMm(drawerFrontW),
        widthMm: inchToMm(7.0),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });

      pieces.push({
        id: 'w-drawer-sides',
        name: 'Drawer Box Left & Right Sides',
        category: 'drawer',
        partType: 'drawer_side',
        lengthInches: drawerDepth,
        widthInches: drawerSideH,
        thicknessMm: 12,
        quantity: config.drawersCount * 2,
        lengthMm: inchToMm(drawerDepth),
        widthMm: inchToMm(drawerSideH),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });

      const drawerBackW = Math.max(5, sectionW - 2.0);
      pieces.push({
        id: 'w-drawer-back',
        name: 'Drawer Box Back Panel',
        category: 'drawer',
        partType: 'drawer_side',
        lengthInches: drawerBackW,
        widthInches: drawerSideH,
        thicknessMm: 12,
        quantity: config.drawersCount,
        lengthMm: inchToMm(drawerBackW),
        widthMm: inchToMm(drawerSideH),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });

      pieces.push({
        id: 'w-drawer-bottom',
        name: 'Drawer Bottom Base Plate',
        category: 'drawer',
        partType: 'drawer_bottom',
        lengthInches: drawerBackW,
        widthInches: drawerDepth,
        thicknessMm: backThickness === 6 ? 6 : 12,
        quantity: config.drawersCount,
        lengthMm: inchToMm(drawerBackW),
        widthMm: inchToMm(drawerDepth),
        edgeBandingSides: { l1: false, l2: false, w1: false, w2: false },
      });
    }
  } else if (type === 'kitchen') {
    const config = design.kitchenConfig || {
      layoutType: 'l_shaped',
      wingLeftLengthInches: 72,
      wingRightLengthInches: 72,
      countertopHeightInches: 34,
      hasLowerCabinets: true,
      lowerShuttersCount: 4,
      lowerShelvesCount: 4,
      hasWallCabinets: true,
      wallCabinetHeightInches: 28,
      wallCabinetDepthInches: 13,
      upperShuttersCount: 4,
      upperShelvesCount: 4,
      tandemDrawersCount: 3,
      sinkUnitWidthInches: 32,
      cooktopUnitWidthInches: 36,
      shutterFinish: 'acrylic',
    };

    const effectiveRunW = getKitchenLinearRunInches(design);
    const baseH = Math.max(20, (config.countertopHeightInches || H || 34) - 1.5 - 4.0);
    const baseD = Math.max(16, D || 22.5);
    const hasLower = config.hasLowerCabinets !== false;
    const baseBays = Math.max(2, Math.round(effectiveRunW / 24));
    const lowerShutters = Math.max(0, config.lowerShuttersCount ?? Math.max(2, Math.round(effectiveRunW / 18)));
    const lowerShelves = Math.max(0, config.lowerShelvesCount ?? 4);
    const drawerCount = Math.max(0, config.tandemDrawersCount ?? 3);

    if (hasLower) {
      // Base Carcass End & Bay Partition Panels
      pieces.push({
        id: 'k-base-sides',
        name: `Base Unit End & Bay Panels (${config.layoutType.replace('_', '-').toUpperCase()})`,
        category: 'carcass',
        partType: 'carcass_side',
        lengthInches: baseH,
        widthInches: baseD,
        thicknessMm: carcassThickness,
        quantity: baseBays + 1,
        lengthMm: inchToMm(baseH),
        widthMm: inchToMm(baseD),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
        notes: `BWR/Marine Grade ${carcassThickness}mm recommended for moisture`,
      });

      // Base Carcass Bottom Bed
      const baseNetLen = Math.max(12, effectiveRunW - 2 * THICK_CARCASS);
      pieces.push({
        id: 'k-base-bottom',
        name: 'Base Unit Bottom Deck Panels',
        category: 'carcass',
        partType: 'carcass_top_bottom',
        lengthInches: baseNetLen,
        widthInches: baseD,
        thicknessMm: carcassThickness,
        quantity: 1,
        lengthMm: inchToMm(baseNetLen),
        widthMm: inchToMm(baseD),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });

      // Base Top Rails / Stretchers
      pieces.push({
        id: 'k-base-rails',
        name: 'Base Top Countertop Support Rails',
        category: 'carcass',
        partType: 'carcass_top_bottom',
        lengthInches: baseNetLen,
        widthInches: 4.5,
        thicknessMm: carcassThickness,
        quantity: 2,
        lengthMm: inchToMm(baseNetLen),
        widthMm: inchToMm(4.5),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });

      // Lower Internal Shelves
      if (lowerShelves > 0) {
        const shelfW = Math.max(12, baseNetLen / baseBays - 0.5);
        pieces.push({
          id: 'k-base-shelves',
          name: 'Lower Base Cabinet Internal Shelves',
          category: 'shelf',
          partType: 'shelf',
          lengthInches: shelfW,
          widthInches: Math.max(10, baseD - 1.5),
          thicknessMm: carcassThickness,
          quantity: lowerShelves,
          lengthMm: inchToMm(shelfW),
          widthMm: inchToMm(Math.max(10, baseD - 1.5)),
          edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
        });
      }

      // Base Back Panel
      pieces.push({
        id: 'k-base-back',
        name: 'Base Unit Back Protection Panel',
        category: 'back_panel',
        partType: 'back_panel',
        lengthInches: baseH,
        widthInches: effectiveRunW - 0.25,
        thicknessMm: backThickness,
        quantity: 1,
        lengthMm: inchToMm(baseH),
        widthMm: inchToMm(effectiveRunW - 0.25),
        edgeBandingSides: { l1: false, l2: false, w1: false, w2: false },
      });

      // Base Shutters
      if (lowerShutters > 0) {
        const shutterW = Math.max(10, (effectiveRunW * 0.72) / lowerShutters - 0.125);
        pieces.push({
          id: 'k-base-shutters',
          name: `Lower Base Shutters (${config.shutterFinish.toUpperCase()})`,
          category: 'shutter',
          partType: 'door',
          lengthInches: baseH - 0.25,
          widthInches: shutterW,
          thicknessMm: carcassThickness,
          quantity: lowerShutters,
          lengthMm: inchToMm(baseH - 0.25),
          widthMm: inchToMm(shutterW),
          edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
        });
      }

      // Tandem / Modular Kitchen Drawers
      if (drawerCount > 0) {
        const drawerStackW = Math.min(36, Math.max(18, config.cooktopUnitWidthInches || 30));
        const drawerH = Math.max(5.5, (baseH - 1.0) / Math.min(4, drawerCount));
        const drawerDepth = Math.max(14, baseD - 2.5);

        pieces.push({
          id: 'k-drawer-fronts',
          name: 'Base Tandem Drawer Fronts',
          category: 'drawer',
          partType: 'drawer_front',
          lengthInches: drawerStackW - 0.25,
          widthInches: drawerH,
          thicknessMm: carcassThickness,
          quantity: drawerCount,
          lengthMm: inchToMm(drawerStackW - 0.25),
          widthMm: inchToMm(drawerH),
          edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
        });

        pieces.push({
          id: 'k-drawer-sides',
          name: 'Kitchen Drawer Box Sides (12mm)',
          category: 'drawer',
          partType: 'drawer_side',
          lengthInches: drawerDepth,
          widthInches: Math.max(4.5, drawerH - 1.25),
          thicknessMm: 12,
          quantity: drawerCount * 2,
          lengthMm: inchToMm(drawerDepth),
          widthMm: inchToMm(Math.max(4.5, drawerH - 1.25)),
          edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
        });

        pieces.push({
          id: 'k-drawer-bottoms',
          name: 'Kitchen Drawer Bottom Bases',
          category: 'drawer',
          partType: 'drawer_bottom',
          lengthInches: drawerStackW - 2.0,
          widthInches: drawerDepth,
          thicknessMm: backThickness === 6 ? 6 : 12,
          quantity: drawerCount,
          lengthMm: inchToMm(drawerStackW - 2.0),
          widthMm: inchToMm(drawerDepth),
          edgeBandingSides: { l1: false, l2: false, w1: false, w2: false },
        });
      }
    }

    // Wall Cabinets (Upper)
    if (config.hasWallCabinets) {
      const wallH = config.wallCabinetHeightInches || 28;
      const wallD = config.wallCabinetDepthInches || 13;
      const upperShutters = Math.max(0, config.upperShuttersCount ?? Math.max(2, Math.round(effectiveRunW / 18)));
      const upperShelves = Math.max(0, config.upperShelvesCount ?? 4);
      const wallNetLen = Math.max(12, effectiveRunW - 2 * THICK_CARCASS);

      pieces.push({
        id: 'k-wall-sides',
        name: 'Upper Wall Cabinet Side & Partition Panels',
        category: 'carcass',
        partType: 'carcass_side',
        lengthInches: wallH,
        widthInches: wallD,
        thicknessMm: carcassThickness,
        quantity: baseBays + 1,
        lengthMm: inchToMm(wallH),
        widthMm: inchToMm(wallD),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });

      pieces.push({
        id: 'k-wall-top-bottom',
        name: 'Upper Wall Overhead Top & Bottom Plates',
        category: 'carcass',
        partType: 'carcass_top_bottom',
        lengthInches: wallNetLen,
        widthInches: wallD,
        thicknessMm: carcassThickness,
        quantity: 2,
        lengthMm: inchToMm(wallNetLen),
        widthMm: inchToMm(wallD),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });

      if (upperShelves > 0) {
        const uShelfW = Math.max(10, wallNetLen / Math.max(2, Math.round(upperShutters / 2)) - 0.5);
        pieces.push({
          id: 'k-wall-shelves',
          name: 'Upper Wall Overhead Adjustable Shelves',
          category: 'shelf',
          partType: 'shelf',
          lengthInches: uShelfW,
          widthInches: Math.max(8, wallD - 1.0),
          thicknessMm: carcassThickness,
          quantity: upperShelves,
          lengthMm: inchToMm(uShelfW),
          widthMm: inchToMm(Math.max(8, wallD - 1.0)),
          edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
        });
      }

      pieces.push({
        id: 'k-wall-back',
        name: 'Upper Wall Overhead Back Panel',
        category: 'back_panel',
        partType: 'back_panel',
        lengthInches: wallH,
        widthInches: effectiveRunW - 0.25,
        thicknessMm: backThickness,
        quantity: 1,
        lengthMm: inchToMm(wallH),
        widthMm: inchToMm(effectiveRunW - 0.25),
        edgeBandingSides: { l1: false, l2: false, w1: false, w2: false },
      });

      if (upperShutters > 0) {
        const uShutterW = Math.max(10, effectiveRunW / upperShutters - 0.125);
        pieces.push({
          id: 'k-wall-shutters',
          name: 'Upper Wall Overhead Shutters',
          category: 'shutter',
          partType: 'door',
          lengthInches: wallH - 0.25,
          widthInches: uShutterW,
          thicknessMm: carcassThickness,
          quantity: upperShutters,
          lengthMm: inchToMm(wallH - 0.25),
          widthMm: inchToMm(uShutterW),
          edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
        });
      }
    }
  } else if (type === 'table') {
    const tCfg = design.tableConfig || {
      tableStyle: 'study',
      partitionsCount: 1,
      drawersCount: 2,
      doorsCount: 1,
      shelvesCount: 1,
      hasLowerShelf: true,
      legStyle: 'panel',
    };

    const drawersCount = Math.max(0, tCfg.drawersCount ?? 0);
    const doorsCount = Math.max(0, tCfg.doorsCount ?? 0);
    const shelvesCount = Math.max(0, tCfg.shelvesCount ?? (tCfg.hasLowerShelf ? 1 : 0));
    const partitionsCount = Math.max(0, tCfg.partitionsCount ?? 0);
    const legH = Math.max(12, H - THICK_CARCASS);

    // 1. Table Top Slab
    pieces.push({
      id: 'tbl-top',
      name: `Table Top Slab (${(tCfg.tableStyle || 'study').toUpperCase()} — ${carcassThickness}mm)`,
      category: 'carcass',
      partType: 'table_top',
      lengthInches: W,
      widthInches: D,
      thicknessMm: carcassThickness,
      quantity: 1,
      lengthMm: inchToMm(W),
      widthMm: inchToMm(D),
      edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      notes: 'All 4 edges chamfered & banded with 2mm PVC',
    });

    // 2. Table Legs / Side Panels
    if (tCfg.legStyle === 'four_leg') {
      pieces.push({
        id: 'tbl-legs-4',
        name: 'Table Vertical Pillar Legs (Laminated Double-Up)',
        category: 'carcass',
        partType: 'table_leg',
        lengthInches: legH,
        widthInches: 3.5,
        thicknessMm: carcassThickness,
        quantity: 4,
        lengthMm: inchToMm(legH),
        widthMm: inchToMm(3.5),
        edgeBandingSides: { l1: true, l2: true, w1: false, w2: false },
      });
    } else {
      pieces.push({
        id: 'tbl-side-panels',
        name: 'Table Side Leg Panels (Left & Right)',
        category: 'carcass',
        partType: 'table_leg',
        lengthInches: legH,
        widthInches: Math.max(12, D - 2),
        thicknessMm: carcassThickness,
        quantity: 2,
        lengthMm: inchToMm(legH),
        widthMm: inchToMm(Math.max(12, D - 2)),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: false },
      });
    }

    // 3. Modesty Back / Apron Rails
    const internalW = Math.max(12, W - 4);
    pieces.push({
      id: 'tbl-apron',
      name: 'Under-Top Modesty & Apron Support Rails',
      category: 'carcass',
      partType: 'table_apron',
      lengthInches: internalW,
      widthInches: 7.5,
      thicknessMm: carcassThickness,
      quantity: 2,
      lengthMm: inchToMm(internalW),
      widthMm: inchToMm(7.5),
      edgeBandingSides: { l1: true, l2: true, w1: false, w2: false },
    });

    // 4. Vertical Partitions
    if (partitionsCount > 0) {
      const partH = Math.max(10, legH - 2);
      pieces.push({
        id: 'tbl-partitions',
        name: 'Table Pedestal Vertical Partitions',
        category: 'carcass',
        partType: 'divider',
        lengthInches: partH,
        widthInches: Math.max(10, D - 2.5),
        thicknessMm: carcassThickness,
        quantity: partitionsCount,
        lengthMm: inchToMm(partH),
        widthMm: inchToMm(Math.max(10, D - 2.5)),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });
    }

    // 5. Lower / Storage Shelves
    if (shelvesCount > 0) {
      const shelfSpan = doorsCount > 0 || partitionsCount > 0 ? Math.max(14, W * 0.35) : internalW;
      pieces.push({
        id: 'tbl-shelves',
        name: 'Table Storage / Lower Tier Shelves',
        category: 'shelf',
        partType: 'shelf',
        lengthInches: shelfSpan,
        widthInches: Math.max(10, D - 3.0),
        thicknessMm: carcassThickness,
        quantity: shelvesCount,
        lengthMm: inchToMm(shelfSpan),
        widthMm: inchToMm(Math.max(10, D - 3.0)),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });
    }

    // 6. Pedestal Doors
    if (doorsCount > 0) {
      const pedW = Math.max(12, Math.min(20, W * 0.3));
      const doorH = Math.max(12, legH - 9);
      pieces.push({
        id: 'tbl-doors',
        name: 'Table Pedestal Cabinet Shutters',
        category: 'shutter',
        partType: 'door',
        lengthInches: doorH,
        widthInches: pedW - 0.25,
        thicknessMm: carcassThickness,
        quantity: doorsCount,
        lengthMm: inchToMm(doorH),
        widthMm: inchToMm(pedW - 0.25),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });
    }

    // 7. Table Drawers
    if (drawersCount > 0) {
      const drawerW = Math.max(12, Math.min(22, (W - 6) / Math.max(1, drawersCount)));
      const drawerD = Math.max(10, D - 4);
      pieces.push({
        id: 'tbl-drawer-front',
        name: 'Table Drawer Front Facias',
        category: 'drawer',
        partType: 'drawer_front',
        lengthInches: drawerW,
        widthInches: 5.5,
        thicknessMm: carcassThickness,
        quantity: drawersCount,
        lengthMm: inchToMm(drawerW),
        widthMm: inchToMm(5.5),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });
      pieces.push({
        id: 'tbl-drawer-sides',
        name: 'Table Drawer Box Sides (12mm)',
        category: 'drawer',
        partType: 'drawer_side',
        lengthInches: drawerD,
        widthInches: 4.5,
        thicknessMm: 12,
        quantity: drawersCount * 2,
        lengthMm: inchToMm(drawerD),
        widthMm: inchToMm(4.5),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });
      pieces.push({
        id: 'tbl-drawer-bottom',
        name: 'Table Drawer Bottom Plates',
        category: 'drawer',
        partType: 'drawer_bottom',
        lengthInches: drawerW - 1.5,
        widthInches: drawerD,
        thicknessMm: backThickness === 6 ? 6 : 12,
        quantity: drawersCount,
        lengthMm: inchToMm(drawerW - 1.5),
        widthMm: inchToMm(drawerD),
        edgeBandingSides: { l1: false, l2: false, w1: false, w2: false },
      });
    }
  } else if (type === 'tv_unit') {
    const config = design.tvUnitConfig || {
      backPanelWidthInches: W,
      backPanelHeightInches: H,
      baseConsoleWidthInches: Math.round(W * 0.85),
      baseConsoleHeightInches: 12,
      baseConsoleDepthInches: 14,
      hasSlatPanels: true,
      slatWidthInches: 1.5,
      openLedgesCount: 2,
      ledProfileGrooves: true,
      tvSizeInches: 55,
      drawersCount: 2,
      doorsCount: 2,
      partitionsCount: 2,
    };

    pieces.push({
      id: 'tv-back-panel',
      name: 'Main Wall Paneling Plywood Base',
      category: 'carcass',
      partType: 'back_panel',
      lengthInches: H,
      widthInches: W,
      thicknessMm: carcassThickness,
      quantity: 1,
      lengthMm: inchToMm(H),
      widthMm: inchToMm(W),
      edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
    });

    const consoleW = Math.min(W, config.baseConsoleWidthInches || Math.round(W * 0.85));
    const consoleH = config.baseConsoleHeightInches || 12;
    const consoleD = Math.max(10, D || config.baseConsoleDepthInches || 14);

    pieces.push({
      id: 'tv-console-top-bottom',
      name: 'Floating Console Top & Bottom Slabs',
      category: 'carcass',
      partType: 'carcass_top_bottom',
      lengthInches: consoleW,
      widthInches: consoleD,
      thicknessMm: carcassThickness,
      quantity: 2,
      lengthMm: inchToMm(consoleW),
      widthMm: inchToMm(consoleD),
      edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
    });

    const consoleInternalH = Math.max(6, consoleH - 2 * THICK_CARCASS);
    const partitionsCount = Math.max(1, config.partitionsCount ?? 2);
    pieces.push({
      id: 'tv-console-sides',
      name: 'Floating Console Sides & Internal Dividers',
      category: 'carcass',
      partType: 'carcass_side',
      lengthInches: consoleInternalH,
      widthInches: consoleD,
      thicknessMm: carcassThickness,
      quantity: 2 + partitionsCount,
      lengthMm: inchToMm(consoleInternalH),
      widthMm: inchToMm(consoleD),
      edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
    });

    pieces.push({
      id: 'tv-console-back',
      name: 'Floating Console Internal Back Plate',
      category: 'back_panel',
      partType: 'back_panel',
      lengthInches: consoleInternalH,
      widthInches: Math.max(12, consoleW - 2 * THICK_CARCASS),
      thicknessMm: backThickness,
      quantity: 1,
      lengthMm: inchToMm(consoleInternalH),
      widthMm: inchToMm(Math.max(12, consoleW - 2 * THICK_CARCASS)),
      edgeBandingSides: { l1: false, l2: false, w1: false, w2: false },
    });

    const doorsCount = config.doorsCount ?? 2;
    const drawersCount = config.drawersCount ?? 1;
    const totalBays = Math.max(1, doorsCount + drawersCount);
    const bayW = (consoleW - 0.5) / totalBays;

    if (doorsCount > 0) {
      pieces.push({
        id: 'tv-console-shutters',
        name: 'Console Flap Shutters (Soft-Close)',
        category: 'shutter',
        partType: 'door',
        lengthInches: consoleH - 0.2,
        widthInches: bayW,
        thicknessMm: carcassThickness,
        quantity: doorsCount,
        lengthMm: inchToMm(consoleH - 0.2),
        widthMm: inchToMm(bayW),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });
    }

    if (drawersCount > 0) {
      pieces.push({
        id: 'tv-console-drawer-fronts',
        name: 'Console Media Drawer Fronts',
        category: 'drawer',
        partType: 'drawer_front',
        lengthInches: bayW,
        widthInches: consoleH - 0.2,
        thicknessMm: carcassThickness,
        quantity: drawersCount,
        lengthMm: inchToMm(bayW),
        widthMm: inchToMm(consoleH - 0.2),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });
      pieces.push({
        id: 'tv-console-drawer-sides',
        name: 'Console Drawer Sides (12mm)',
        category: 'drawer',
        partType: 'drawer_side',
        lengthInches: Math.max(8, consoleD - 2.5),
        widthInches: Math.max(4.5, consoleH - 2.5),
        thicknessMm: 12,
        quantity: drawersCount * 2,
        lengthMm: inchToMm(Math.max(8, consoleD - 2.5)),
        widthMm: inchToMm(Math.max(4.5, consoleH - 2.5)),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });
    }

    if ((config.openLedgesCount || 0) > 0) {
      pieces.push({
        id: 'tv-ledges',
        name: 'Floating Display Ledge Shelves',
        category: 'shelf',
        partType: 'shelf',
        lengthInches: Math.round(W * 0.4),
        widthInches: 7.0,
        thicknessMm: carcassThickness,
        quantity: config.openLedgesCount,
        lengthMm: inchToMm(Math.round(W * 0.4)),
        widthMm: inchToMm(7.0),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });
    }

    if (config.hasSlatPanels) {
      const slatCount = Math.max(4, Math.round((W * 0.35) / ((config.slatWidthInches || 1.5) + 0.75)));
      pieces.push({
        id: 'tv-slats',
        name: `Acoustic Wall Slats (${config.slatWidthInches || 1.5}" width)`,
        category: 'carcass',
        partType: 'slat',
        lengthInches: H,
        widthInches: config.slatWidthInches || 1.5,
        thicknessMm: carcassThickness,
        quantity: slatCount,
        lengthMm: inchToMm(H),
        widthMm: inchToMm(config.slatWidthInches || 1.5),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });
    }
  } else if (type === 'bed') {
    const bedCfg = design.bedConfig || {
      bedSize: 'king',
      headboardHeightInches: 48,
      hasHydraulicStorage: true,
      hasDrawersStorage: false,
      drawersCount: 2,
      hasCushionedHeadboard: false,
      sideTablesCount: 2,
    };

    const bedL = D || 82;
    const headH = bedCfg.headboardHeightInches || 48;
    const boxH = H || 16;

    // 1. Headboard
    pieces.push({
      id: 'bed-headboard',
      name: `Bed Headboard (${W}" × ${headH}")`,
      category: 'carcass',
      partType: 'headboard',
      lengthInches: W,
      widthInches: headH,
      thicknessMm: carcassThickness,
      quantity: 1,
      lengthMm: inchToMm(W),
      widthMm: inchToMm(headH),
      edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      notes: 'Main headboard panel',
    });

    // 2. Bed Outer Side Rails
    pieces.push({
      id: 'bed-side-rails',
      name: 'Bed Outer Side Rails',
      category: 'carcass',
      partType: 'bed_rail',
      lengthInches: bedL,
      widthInches: boxH,
      thicknessMm: carcassThickness,
      quantity: 2,
      lengthMm: inchToMm(bedL),
      widthMm: inchToMm(boxH),
      edgeBandingSides: { l1: true, l2: false, w1: true, w2: true },
    });

    // 3. Bed Footboard Panel
    pieces.push({
      id: 'bed-footboard',
      name: 'Bed Footboard Panel',
      category: 'carcass',
      partType: 'bed_rail',
      lengthInches: W,
      widthInches: boxH,
      thicknessMm: carcassThickness,
      quantity: 1,
      lengthMm: inchToMm(W),
      widthMm: inchToMm(boxH),
      edgeBandingSides: { l1: true, l2: false, w1: true, w2: true },
    });

    // 4. Internal Longitudinal & Cross Center Ribs
    const partitionsCount = Math.max(1, bedCfg.partitionsCount ?? 2);
    pieces.push({
      id: 'bed-center-ribs',
      name: 'Bed Internal Center Support Spine & Partitions',
      category: 'carcass',
      partType: 'bed_support',
      lengthInches: bedL - 2 * THICK_CARCASS,
      widthInches: Math.max(8, boxH - 1.5),
      thicknessMm: carcassThickness,
      quantity: partitionsCount,
      lengthMm: inchToMm(bedL - 2 * THICK_CARCASS),
      widthMm: inchToMm(Math.max(8, boxH - 1.5)),
      edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
    });

    // 5. Mattress Top Platform Bed Boards
    pieces.push({
      id: 'bed-top-platform',
      name: 'Mattress Support Top Slabs (Lift-up Panels)',
      category: 'shutter',
      partType: 'bed_support',
      lengthInches: bedL - 1.0,
      widthInches: (W - 2.0) / 2,
      thicknessMm: carcassThickness,
      quantity: 2,
      lengthMm: inchToMm(bedL - 1.0),
      widthMm: inchToMm((W - 2.0) / 2),
      edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      notes: 'Finger pull cut-out holes for hydraulic lift',
    });

    // 6. Bed Storage Bottom Floor Plate
    pieces.push({
      id: 'bed-bottom-floor',
      name: `Bed Storage Floor Base (${backThickness}mm)`,
      category: 'back_panel',
      partType: 'back_panel',
      lengthInches: bedL - 1.0,
      widthInches: W - 1.0,
      thicknessMm: backThickness,
      quantity: 1,
      lengthMm: inchToMm(bedL - 1.0),
      widthMm: inchToMm(W - 1.0),
      edgeBandingSides: { l1: false, l2: false, w1: false, w2: false },
    });

    // 7. Underbed / Headboard Shelves
    if ((bedCfg.shelvesCount || 0) > 0) {
      pieces.push({
        id: 'bed-headboard-shelves',
        name: 'Headboard Display & Storage Shelves',
        category: 'shelf',
        partType: 'shelf',
        lengthInches: W * 0.45,
        widthInches: 6.5,
        thicknessMm: carcassThickness,
        quantity: bedCfg.shelvesCount!,
        lengthMm: inchToMm(W * 0.45),
        widthMm: inchToMm(6.5),
        edgeBandingSides: { l1: true, l2: false, w1: true, w2: true },
      });
    }

    // 8. Underbed Drawers (if enabled)
    if (bedCfg.hasDrawersStorage && (bedCfg.drawersCount || 0) > 0) {
      pieces.push({
        id: 'bed-under-drawers',
        name: 'Underbed Pull-Out Drawer Fronts',
        category: 'drawer',
        partType: 'drawer_front',
        lengthInches: 28,
        widthInches: Math.max(8, boxH - 3),
        thicknessMm: carcassThickness,
        quantity: bedCfg.drawersCount,
        lengthMm: inchToMm(28),
        widthMm: inchToMm(Math.max(8, boxH - 3)),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });
    }

    // 9. Side Tables
    if ((bedCfg.sideTablesCount || 0) > 0) {
      const stW = 18.0;
      const stH = 18.0;
      const stD = 16.0;

      pieces.push({
        id: 'bed-st-carcass',
        name: `Side Table Outer Shells (${bedCfg.sideTablesCount} units)`,
        category: 'carcass',
        partType: 'carcass_side',
        lengthInches: stH,
        widthInches: stD,
        thicknessMm: carcassThickness,
        quantity: bedCfg.sideTablesCount * 2,
        lengthMm: inchToMm(stH),
        widthMm: inchToMm(stD),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });

      pieces.push({
        id: 'bed-st-drawers',
        name: 'Side Table Drawer Fronts',
        category: 'drawer',
        partType: 'drawer_front',
        lengthInches: stW - 0.5,
        widthInches: 7.0,
        thicknessMm: carcassThickness,
        quantity: bedCfg.sideTablesCount * 2,
        lengthMm: inchToMm(stW - 0.5),
        widthMm: inchToMm(7.0),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });
    }
  } else if (type === 'bookshelf') {
    const bsCfg = design.bookshelfConfig || {
      columnsCount: 3,
      shelvesCount: 6,
      hasBottomCabinet: true,
      bottomCabinetHeightInches: 24,
      hasGlassDoors: false,
      hasAsymmetricLayout: false,
    };

    const cols = Math.max(1, bsCfg.columnsCount || 3);
    const internalW = Math.max(12, W - 2 * THICK_CARCASS);
    const colW = (internalW - (cols - 1) * THICK_CARCASS) / cols;

    pieces.push({
      id: 'bs-sides',
      name: 'Bookshelf Outer Vertical Columns',
      category: 'carcass',
      partType: 'carcass_side',
      lengthInches: H,
      widthInches: D,
      thicknessMm: carcassThickness,
      quantity: 2,
      lengthMm: inchToMm(H),
      widthMm: inchToMm(D),
      edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
    });

    pieces.push({
      id: 'bs-top-bottom',
      name: 'Bookshelf Top & Bottom Slabs',
      category: 'carcass',
      partType: 'carcass_top_bottom',
      lengthInches: internalW,
      widthInches: D,
      thicknessMm: carcassThickness,
      quantity: 2,
      lengthMm: inchToMm(internalW),
      widthMm: inchToMm(D),
      edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
    });

    if (cols > 1) {
      pieces.push({
        id: 'bs-dividers',
        name: 'Bookshelf Vertical Divider Columns',
        category: 'carcass',
        partType: 'divider',
        lengthInches: H - 2 * THICK_CARCASS,
        widthInches: Math.max(8, D - 0.5),
        thicknessMm: carcassThickness,
        quantity: cols - 1,
        lengthMm: inchToMm(H - 2 * THICK_CARCASS),
        widthMm: inchToMm(Math.max(8, D - 0.5)),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });
    }

    const totalShelves = Math.max(cols, bsCfg.shelvesCount || 6);
    pieces.push({
      id: 'bs-shelves',
      name: 'Bookshelf Adjustable Tier Shelves',
      category: 'shelf',
      partType: 'shelf',
      lengthInches: colW,
      widthInches: Math.max(8, D - 0.75),
      thicknessMm: carcassThickness,
      quantity: totalShelves,
      lengthMm: inchToMm(colW),
      widthMm: inchToMm(Math.max(8, D - 0.75)),
      edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
    });

    pieces.push({
      id: 'bs-back',
      name: `Bookshelf Full Back Lining (${backThickness}mm)`,
      category: 'back_panel',
      partType: 'back_panel',
      lengthInches: H - 0.25,
      widthInches: W - 0.25,
      thicknessMm: backThickness,
      quantity: 1,
      lengthMm: inchToMm(H - 0.25),
      widthMm: inchToMm(W - 0.25),
      edgeBandingSides: { l1: false, l2: false, w1: false, w2: false },
    });

    if (bsCfg.hasBottomCabinet) {
      const cabH = bsCfg.bottomCabinetHeightInches || 24;
      pieces.push({
        id: 'bs-shutters',
        name: 'Bottom Storage Cabinet Shutters',
        category: 'shutter',
        partType: 'door',
        lengthInches: cabH - 0.25,
        widthInches: W / cols - 0.125,
        thicknessMm: carcassThickness,
        quantity: cols,
        lengthMm: inchToMm(cabH - 0.25),
        widthMm: inchToMm(W / cols - 0.125),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });
    }
  } else {
    // cabinet / cabinet_shelf
    const config = design.cabinetConfig || {
      columnsCount: 2,
      rowsCount: 4,
      doorsCoverage: 'bottom_closed',
      adjustableShelves: true,
      skirtingHeightInches: 3.0,
      drawersCount: 0,
      shelvesCount: 6,
      doorsCount: 2,
    };

    const cols = Math.max(1, config.columnsCount || 2);
    const skirtingH = config.skirtingHeightInches || 3.0;
    const effectiveH = Math.max(14, H - skirtingH);
    const internalW = Math.max(12, W - 2 * THICK_CARCASS);
    const colW = (internalW - (cols - 1) * THICK_CARCASS) / cols;

    pieces.push({
      id: 'cab-sides',
      name: 'Cabinet Outer Carcass Sides',
      category: 'carcass',
      partType: 'carcass_side',
      lengthInches: H,
      widthInches: D,
      thicknessMm: carcassThickness,
      quantity: 2,
      lengthMm: inchToMm(H),
      widthMm: inchToMm(D),
      edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
    });

    pieces.push({
      id: 'cab-top-bottom',
      name: 'Cabinet Carcass Top & Bottom',
      category: 'carcass',
      partType: 'carcass_top_bottom',
      lengthInches: internalW,
      widthInches: D,
      thicknessMm: carcassThickness,
      quantity: 2,
      lengthMm: inchToMm(internalW),
      widthMm: inchToMm(D),
      edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
    });

    if (cols > 1) {
      pieces.push({
        id: 'cab-col-dividers',
        name: 'Vertical Column Partitions',
        category: 'carcass',
        partType: 'divider',
        lengthInches: effectiveH - 2 * THICK_CARCASS,
        widthInches: Math.max(8, D - 0.5),
        thicknessMm: carcassThickness,
        quantity: cols - 1,
        lengthMm: inchToMm(effectiveH - 2 * THICK_CARCASS),
        widthMm: inchToMm(Math.max(8, D - 0.5)),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });
    }

    const totalShelves = config.shelvesCount ?? cols * Math.max(1, (config.rowsCount || 4) - 1);
    if (totalShelves > 0) {
      pieces.push({
        id: 'cab-shelves',
        name: 'Adjustable Storage Shelves',
        category: 'shelf',
        partType: 'shelf',
        lengthInches: colW,
        widthInches: Math.max(8, D - 0.75),
        thicknessMm: carcassThickness,
        quantity: totalShelves,
        lengthMm: inchToMm(colW),
        widthMm: inchToMm(Math.max(8, D - 0.75)),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });
    }

    pieces.push({
      id: 'cab-back',
      name: `Cabinet Full Back Panel (${backThickness}mm)`,
      category: 'back_panel',
      partType: 'back_panel',
      lengthInches: effectiveH,
      widthInches: W - 0.25,
      thicknessMm: backThickness,
      quantity: 1,
      lengthMm: inchToMm(effectiveH),
      widthMm: inchToMm(W - 0.25),
      edgeBandingSides: { l1: false, l2: false, w1: false, w2: false },
    });

    const drawersCount = config.drawersCount || 0;
    if (drawersCount > 0) {
      const drawerDepth = Math.max(10, D - 3);
      pieces.push({
        id: 'cab-drawer-fronts',
        name: 'Cabinet Drawer Fronts',
        category: 'drawer',
        partType: 'drawer_front',
        lengthInches: colW - 0.5,
        widthInches: 6.5,
        thicknessMm: carcassThickness,
        quantity: drawersCount,
        lengthMm: inchToMm(colW - 0.5),
        widthMm: inchToMm(6.5),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });
      pieces.push({
        id: 'cab-drawer-sides',
        name: 'Cabinet Drawer Box Sides (12mm)',
        category: 'drawer',
        partType: 'drawer_side',
        lengthInches: drawerDepth,
        widthInches: 5.0,
        thicknessMm: 12,
        quantity: drawersCount * 2,
        lengthMm: inchToMm(drawerDepth),
        widthMm: inchToMm(5.0),
        edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      });
    }

    const doorsCount = config.doorsCoverage === 'fully_open' ? 0 : (config.doorsCount ?? cols);
    if (doorsCount > 0) {
      const doorH = config.doorsCoverage === 'bottom_closed' ? effectiveH * 0.45 : effectiveH - 0.25;
      pieces.push({
        id: 'cab-doors',
        name: config.doorsCoverage === 'glass_doors' ? 'Glass Profile Doors' : 'Cabinet Shutters',
        category: 'shutter',
        partType: 'door',
        lengthInches: doorH,
        widthInches: W / doorsCount - 0.125,
        thicknessMm: carcassThickness,
        quantity: doorsCount,
        lengthMm: inchToMm(doorH),
        widthMm: inchToMm(W / doorsCount - 0.125),
        edgeBandingSides: { l1: true, l2: true, w1: true, w2: true },
      });
    }
  }

  return pieces;
}

export interface SheetCalculationResult {
  sheets18mm: number;
  sheets12mm: number;
  sheets6mm: number;
  totalArea18mmSqFt: number;
  totalArea12mmSqFt: number;
  totalArea6mmSqFt: number;
  edgeBandingRunningMeters: number;
  edgeBandingRunningFeet: number;
  bladeKerfAllowanceMm: number;
  wastagePercentage: number;
}

/**
 * Calculates plywood sheets required (standard 8ft x 4ft = 96" x 48" = 32 sq.ft)
 * with 12% cutting blade kerf and nesting wastage allowance.
 */
export function calculateSheetYield(cuttingList: CutPiece[]): SheetCalculationResult {
  const SHEET_AREA_SQ_INCHES = 96 * 48; // 4608 sq. inches = 32 sq.ft
  const WASTAGE_MULTIPLIER = 1.12; // 12% standard carpentry cut allowance

  let totalArea18mm = 0;
  let totalArea12mm = 0;
  let totalArea6mm = 0;
  let totalEdgeBandingInches = 0;

  for (const piece of cuttingList) {
    const area = piece.lengthInches * piece.widthInches * piece.quantity;
    if (piece.thicknessMm === 18) {
      totalArea18mm += area;
    } else if (piece.thicknessMm === 12) {
      totalArea12mm += area;
    } else if (piece.thicknessMm === 6) {
      totalArea6mm += area;
    }

    // Calculate edge-banding perimeter
    let bandedPerimeter = 0;
    if (piece.edgeBandingSides.l1) bandedPerimeter += piece.lengthInches;
    if (piece.edgeBandingSides.l2) bandedPerimeter += piece.lengthInches;
    if (piece.edgeBandingSides.w1) bandedPerimeter += piece.widthInches;
    if (piece.edgeBandingSides.w2) bandedPerimeter += piece.widthInches;

    totalEdgeBandingInches += bandedPerimeter * piece.quantity;
  }

  const sheets18mm = totalArea18mm > 0 ? Math.max(1, Math.ceil((totalArea18mm * WASTAGE_MULTIPLIER) / SHEET_AREA_SQ_INCHES)) : 0;
  const sheets12mm = totalArea12mm > 0 ? Math.max(1, Math.ceil((totalArea12mm * WASTAGE_MULTIPLIER) / SHEET_AREA_SQ_INCHES)) : 0;
  const sheets6mm = totalArea6mm > 0 ? Math.max(1, Math.ceil((totalArea6mm * WASTAGE_MULTIPLIER) / SHEET_AREA_SQ_INCHES)) : 0;

  const edgeBandingRunningFeet = Math.round((totalEdgeBandingInches / 12) * 1.1);
  const edgeBandingRunningMeters = Math.round(edgeBandingRunningFeet * 0.3048);

  return {
    sheets18mm,
    sheets12mm,
    sheets6mm,
    totalArea18mmSqFt: Math.round((totalArea18mm / 144) * 10) / 10,
    totalArea12mmSqFt: Math.round((totalArea12mm / 144) * 10) / 10,
    totalArea6mmSqFt: Math.round((totalArea6mm / 144) * 10) / 10,
    edgeBandingRunningMeters,
    edgeBandingRunningFeet,
    bladeKerfAllowanceMm: 3.2,
    wastagePercentage: 12,
  };
}
