import { Customer, Estimate, FurnitureDesign, Project } from '../types/furniture';
import { generateCuttingList } from './cuttingListEngine';

const PROJECTS_KEY = 'mfd_projects_v1';
const CUSTOMERS_KEY = 'mfd_customers_v1';
const ESTIMATES_KEY = 'mfd_estimates_v1';
const ACTIVE_PROJECT_KEY = 'mfd_active_project_id';

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 'cust-1',
    name: 'Rajesh Sharma',
    phone: '+91 98201 54321',
    whatsapp: '+919820154321',
    email: 'rajesh.sharma@example.com',
    siteAddress: 'Villa 14, Palm Meadows, Whitefield',
    city: 'Bengaluru',
    notes: 'Prefers BWR marine plywood and soft-close Blum/Hettich fittings.',
    status: 'designing',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cust-2',
    name: 'Priya Mehra',
    phone: '+91 98765 12345',
    whatsapp: '+919876512345',
    email: 'priya.mehra@example.com',
    siteAddress: 'Flat 804, Skyline Towers',
    city: 'Mumbai',
    notes: 'Modular kitchen acrylic finish and wardrobe with internal dresser.',
    status: 'quoted',
    createdAt: new Date().toISOString(),
  },
];

const sampleWardrobe: FurnitureDesign = {
  id: 'des-wardrobe-1',
  projectId: 'proj-1',
  name: 'Master Bed 3-Door Sliding Wardrobe',
  type: 'wardrobe',
  widthInches: 72,
  heightInches: 84,
  depthInches: 24,
  carcassBoardThickness: 18,
  backBoardThickness: 12,
  edgeBandingThickness: 2.0,
  materialType: 'bwr_marine_ply',
  externalFinish: 'matt_laminate',
  colorCode: '#4a332a',
  wardrobeConfig: {
    sections: 3,
    doorsType: 'hinged',
    hasLoft: false,
    loftHeightInches: 18,
    drawersCount: 2,
    hangingRodsCount: 2,
    shelvesCount: 6,
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
sampleWardrobe.cuttingList = generateCuttingList(sampleWardrobe);

const sampleKitchen: FurnitureDesign = {
  id: 'des-kitchen-1',
  projectId: 'proj-1',
  name: 'L-Shaped Modular Kitchen Base & Wall',
  type: 'kitchen',
  widthInches: 96,
  heightInches: 34,
  depthInches: 24,
  carcassBoardThickness: 18,
  backBoardThickness: 12,
  edgeBandingThickness: 1.0,
  materialType: 'bwr_marine_ply',
  externalFinish: 'acrylic',
  colorCode: '#0284c7',
  kitchenConfig: {
    layoutType: 'l_shaped',
    wingLeftLengthInches: 72,
    wingRightLengthInches: 72,
    countertopHeightInches: 34,
    hasLowerCabinets: true,
    lowerShuttersCount: 6,
    lowerShelvesCount: 4,
    hasWallCabinets: true,
    wallCabinetHeightInches: 28,
    wallCabinetDepthInches: 13,
    upperShuttersCount: 6,
    upperShelvesCount: 4,
    tandemDrawersCount: 3,
    sinkUnitWidthInches: 32,
    cooktopUnitWidthInches: 36,
    shutterFinish: 'acrylic',
    upperColorCode: '#f8fafc',
    countertopFinish: 'black_galaxy',
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
sampleKitchen.cuttingList = generateCuttingList(sampleKitchen);

const sampleTvUnit: FurnitureDesign = {
  id: 'des-tv-1',
  projectId: 'proj-1',
  name: 'Architectural Fluted Slat TV Unit',
  type: 'tv_unit',
  widthInches: 84,
  heightInches: 72,
  depthInches: 14,
  carcassBoardThickness: 18,
  backBoardThickness: 12,
  edgeBandingThickness: 1.0,
  materialType: 'hdhmr',
  externalFinish: 'matt_laminate',
  colorCode: '#8a5a36',
  tvUnitConfig: {
    backPanelWidthInches: 84,
    backPanelHeightInches: 72,
    baseConsoleWidthInches: 72,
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
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
sampleTvUnit.cuttingList = generateCuttingList(sampleTvUnit);

const sampleCabinet: FurnitureDesign = {
  id: 'des-cab-1',
  projectId: 'proj-1',
  name: 'Modern Study Bookshelf & Cabinet',
  type: 'cabinet_shelf',
  widthInches: 48,
  heightInches: 78,
  depthInches: 16,
  carcassBoardThickness: 18,
  backBoardThickness: 12,
  edgeBandingThickness: 1.0,
  materialType: 'commercial_ply',
  externalFinish: 'matt_laminate',
  colorCode: '#334155',
  cabinetConfig: {
    columnsCount: 2,
    rowsCount: 4,
    doorsCoverage: 'bottom_closed',
    adjustableShelves: true,
    skirtingHeightInches: 3.0,
    drawersCount: 2,
    shelvesCount: 6,
    doorsCount: 2,
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
sampleCabinet.cuttingList = generateCuttingList(sampleCabinet);

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    name: 'Sharma Residence Interior Fit-out',
    customerId: 'cust-1',
    description: 'Complete 3BHK woodwork: Master wardrobe, Modular kitchen, TV unit and Bookshelf',
    designs: [sampleWardrobe, sampleKitchen, sampleTvUnit, sampleCabinet],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export function normalizeDesign(d: FurnitureDesign): FurnitureDesign {
  return {
    ...d,
    carcassBoardThickness: d.carcassBoardThickness === 12 ? 12 : 18,
    backBoardThickness: d.backBoardThickness === 6 ? 6 : 12,
    colorCode: d.colorCode || '#4a332a',
  };
}

export function getProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) {
      saveProjects(INITIAL_PROJECTS);
      return INITIAL_PROJECTS;
    }
    const parsed = JSON.parse(raw) as Project[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_PROJECTS;
    }
    return parsed.map((proj) => ({
      ...proj,
      designs: Array.isArray(proj.designs) && proj.designs.length > 0
        ? proj.designs.map(normalizeDesign)
        : [sampleWardrobe],
    }));
  } catch {
    return INITIAL_PROJECTS;
  }
}

export function saveProjects(projects: Project[]): void {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch (e) {
    console.error('Failed to save projects to localStorage', e);
  }
}

export function getCustomers(): Customer[] {
  try {
    const raw = localStorage.getItem(CUSTOMERS_KEY);
    if (!raw) {
      saveCustomers(INITIAL_CUSTOMERS);
      return INITIAL_CUSTOMERS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_CUSTOMERS;
  }
}

export function saveCustomers(customers: Customer[]): void {
  try {
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
  } catch (e) {
    console.error('Failed to save customers', e);
  }
}

export function getEstimates(): Estimate[] {
  try {
    const raw = localStorage.getItem(ESTIMATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEstimates(estimates: Estimate[]): void {
  try {
    localStorage.setItem(ESTIMATES_KEY, JSON.stringify(estimates));
  } catch (e) {
    console.error('Failed to save estimates', e);
  }
}

export function getActiveProjectId(): string {
  return localStorage.getItem(ACTIVE_PROJECT_KEY) || 'proj-1';
}

export function setActiveProjectId(id: string): void {
  localStorage.setItem(ACTIVE_PROJECT_KEY, id);
}
