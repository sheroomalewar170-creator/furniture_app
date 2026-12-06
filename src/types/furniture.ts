/**
 * Types and models for Modern Furniture Designer
 */

export type FurnitureType =
  | 'wardrobe'
  | 'kitchen'
  | 'tv_unit'
  | 'cabinet'
  | 'cabinet_shelf'
  | 'bed'
  | 'bookshelf'
  | 'table';

export type BoardThickness = 18 | 12 | 6; // in mm (18mm/12mm carcass & doors, 12mm drawers/partitions, 6mm back/drawer bottoms)

export type EdgeBandingThickness = 0.8 | 1.0 | 2.0; // in mm

export type PartCategory = 'carcass' | 'shutter' | 'back_panel' | 'drawer' | 'shelf' | 'misc';

export interface CutPiece {
  id: string;
  name: string;
  category: PartCategory;
  partType:
    | 'carcass_side'
    | 'carcass_top_bottom'
    | 'shelf'
    | 'divider'
    | 'back_panel'
    | 'door'
    | 'drawer_front'
    | 'drawer_side'
    | 'drawer_bottom'
    | 'skirting'
    | 'slat'
    | 'headboard'
    | 'bed_rail'
    | 'bed_support'
    | 'table_top'
    | 'table_leg'
    | 'table_apron'
    | 'custom';
  lengthInches: number;
  widthInches: number;
  thicknessMm: BoardThickness;
  quantity: number;
  lengthMm: number;
  widthMm: number;
  edgeBandingSides: {
    l1: boolean; // Length side 1
    l2: boolean; // Length side 2
    w1: boolean; // Width side 1
    w2: boolean; // Width side 2
  };
  notes?: string;
  isCustom?: boolean;
}

export interface WardrobeConfig {
  sections: number; // 2, 3, or 4 sections
  doorsType: 'hinged' | 'sliding';
  hasLoft: boolean;
  loftHeightInches: number;
  drawersCount: number;
  hangingRodsCount: number;
  shelvesCount: number;
  mirrorDoorIndex?: number;
}

export interface KitchenConfig {
  layoutType: 'straight' | 'l_shaped' | 'u_shaped' | 'parallel';
  wingLeftLengthInches?: number; // L-shape return or U-shape left wing (in inches)
  wingRightLengthInches?: number; // U-shape right wing (in inches)
  countertopHeightInches: number; // usually 34-36
  hasLowerCabinets?: boolean; // default true
  lowerShuttersCount?: number; // configurable base shutters
  lowerShelvesCount?: number; // configurable base shelves
  hasWallCabinets: boolean;
  wallCabinetHeightInches: number; // usually 24-30
  wallCabinetDepthInches: number; // usually 12-14
  upperShuttersCount?: number; // configurable upper shutters
  upperShelvesCount?: number; // configurable upper shelves
  tandemDrawersCount: number;
  sinkUnitWidthInches: number;
  cooktopUnitWidthInches: number;
  shutterFinish: 'acrylic' | 'laminate' | 'pu_lacquer' | 'glass';
  upperColorCode?: string; // separate color for upper wall cabinets
  countertopFinish?: 'black_galaxy' | 'carrara_white' | 'quartz_grey' | 'warm_beige';
}

export interface TvUnitConfig {
  backPanelWidthInches: number;
  backPanelHeightInches: number;
  baseConsoleWidthInches: number;
  baseConsoleHeightInches: number;
  baseConsoleDepthInches: number;
  hasSlatPanels: boolean;
  slatWidthInches: number;
  openLedgesCount: number;
  ledProfileGrooves: boolean;
  tvSizeInches: number; // 43, 55, 65, 75
  drawersCount?: number;
  doorsCount?: number;
  partitionsCount?: number;
}

export interface CabinetConfig {
  columnsCount: number;
  rowsCount: number;
  doorsCoverage: 'fully_open' | 'bottom_closed' | 'fully_closed' | 'glass_doors';
  adjustableShelves: boolean;
  skirtingHeightInches: number;
  drawersCount?: number;
  shelvesCount?: number;
  doorsCount?: number;
}

export interface BedConfig {
  bedSize: 'king' | 'queen' | 'single';
  headboardHeightInches: number; // usually 42-48
  hasHydraulicStorage: boolean;
  hasDrawersStorage: boolean;
  drawersCount: number; // 0, 2, or 4
  hasCushionedHeadboard: boolean;
  sideTablesCount: number; // 0, 1, 2
  shelvesCount?: number; // optional headboard storage shelves
  partitionsCount?: number; // internal storage box partitions
}

export interface BookshelfConfig {
  columnsCount: number; // 2, 3, 4
  shelvesCount: number; // 4, 6, 8
  hasBottomCabinet: boolean;
  bottomCabinetHeightInches: number;
  hasGlassDoors: boolean;
  hasAsymmetricLayout: boolean;
}

export interface TableConfig {
  tableStyle: 'dining' | 'study' | 'office' | 'coffee';
  partitionsCount: number; // 0, 1, 2
  drawersCount: number; // 0, 1, 2, 3
  doorsCount: number; // 0, 1, 2
  shelvesCount: number; // 0, 1, 2, 3
  hasLowerShelf: boolean;
  legStyle: 'panel' | 'four_leg' | 'pedestal';
}

export interface FurnitureDesign {
  id: string;
  projectId: string;
  name: string;
  type: FurnitureType;
  // Dimensions in inches
  widthInches: number;
  heightInches: number;
  depthInches: number;
  // Material specs
  carcassBoardThickness: 18 | 12;
  backBoardThickness: 12 | 6;
  edgeBandingThickness: EdgeBandingThickness;
  materialType: 'commercial_ply' | 'bwr_marine_ply' | 'hdhmr' | 'mdf' | 'particle_board';
  externalFinish: 'matt_laminate' | 'gloss_laminate' | 'acrylic' | 'veneer' | 'paint';
  colorCode: string; // hex
  accentColorCode?: string; // optional secondary hex
  // Type-specific configurations
  wardrobeConfig?: WardrobeConfig;
  kitchenConfig?: KitchenConfig;
  tvUnitConfig?: TvUnitConfig;
  cabinetConfig?: CabinetConfig;
  bedConfig?: BedConfig;
  bookshelfConfig?: BookshelfConfig;
  tableConfig?: TableConfig;
  // Generated cutting list (supports manual customization)
  cuttingList?: CutPiece[];
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  whatsapp: string;
  email?: string;
  siteAddress: string;
  city: string;
  notes?: string;
  status: 'lead' | 'designing' | 'quoted' | 'approved' | 'in_production' | 'installed' | 'completed';
  createdAt: string;
  updatedAt?: string;
}

export interface MaterialCostItem {
  name: string;
  category: 'plywood' | 'laminate' | 'hardware' | 'edge_band' | 'labor' | 'misc';
  unit: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Estimate {
  id: string;
  projectId: string;
  designId?: string;
  designName?: string;
  customerId: string;
  quotationNumber: string;
  date: string;
  validUntil: string;
  items: MaterialCostItem[];
  subtotal: number;
  taxRatePercent: number; // e.g. 18% GST
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  termsAndConditions: string[];
  advancePaid: number;
  balanceDue: number;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'paid';
  updatedAt?: string;
}

export interface DesignImageAsset {
  id: string;
  projectId: string;
  designId: string;
  name: string;
  dataUrl: string;
  source: 'uploaded' | 'ai_concept' | 'snapshot_3d';
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  customerId?: string;
  description: string;
  designs: FurnitureDesign[];
  estimate?: Estimate;
  createdAt: string;
  updatedAt: string;
}
