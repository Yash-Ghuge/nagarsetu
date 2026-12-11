import type { DepartmentId } from './types';

export interface DepartmentMeta {
  id: DepartmentId;
  name: string;
  shortName: string;
  description: string;
  slaHours: number;
  accentClass: string;
  badgeClass: string;
}

export const DEPARTMENTS: Record<DepartmentId, DepartmentMeta> = {
  road: {
    id: 'road',
    name: 'Road Department',
    shortName: 'Roads',
    description: 'Potholes, damaged carriageways, footpaths, and road signage.',
    slaHours: 48,
    accentClass: 'text-amber-700 bg-amber-50 border-amber-200',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  water: {
    id: 'water',
    name: 'Water Department',
    shortName: 'Water',
    description: 'Waterlogging, burst pipelines, drainage blockages, and supply leaks.',
    slaHours: 24,
    accentClass: 'text-sky-700 bg-sky-50 border-sky-200',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  electricity: {
    id: 'electricity',
    name: 'Electricity Department',
    shortName: 'Electricity',
    description: 'Broken streetlights, exposed wiring, transformer faults, and outages.',
    slaHours: 18,
    accentClass: 'text-violet-700 bg-violet-50 border-violet-200',
    badgeClass: 'bg-violet-100 text-violet-800 border-violet-200',
  },
  sanitation: {
    id: 'sanitation',
    name: 'Sanitation Department',
    shortName: 'Sanitation',
    description: 'Overflowing bins, illegal dumping, street sweeping, and waste pickup.',
    slaHours: 24,
    accentClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
};

export const ALL_DEPARTMENT_IDS: DepartmentId[] = [
  'road',
  'water',
  'electricity',
  'sanitation',
];
