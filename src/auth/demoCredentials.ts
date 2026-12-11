import type { AuthUser } from './types';

export interface DemoAccount {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  email: string;
  password: string;
  accentColor: string;
  user: AuthUser;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'demo-super-admin',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    description: 'Full municipal oversight across all departments, officers & escalations',
    email: 'admin@nagarsetu.gov.in',
    password: 'Admin@123',
    accentColor: 'indigo',
    user: {
      id: 'usr-admin-01',
      name: 'Arvind Deshmukh',
      email: 'admin@nagarsetu.gov.in',
      role: 'super_admin',
      roleLabel: 'Municipal Commissioner (Super Admin)',
      departmentId: null,
      departmentName: 'All Municipal Departments',
      badgeId: 'NS-ADM-001',
      avatarInitials: 'AD',
    },
  },
  {
    id: 'demo-road',
    label: 'Road Department',
    shortLabel: 'Roads',
    description: 'Scoped to Road Department complaints, potholes & carriageway repairs',
    email: 'road.officer@nagarsetu.gov.in',
    password: 'Road@123',
    accentColor: 'amber',
    user: {
      id: 'usr-road-01',
      name: 'Rajesh Kulkarni',
      email: 'road.officer@nagarsetu.gov.in',
      role: 'department_officer',
      roleLabel: 'Department Officer',
      departmentId: 'road',
      departmentName: 'Road Department',
      badgeId: 'NS-RD-104',
      avatarInitials: 'RK',
    },
  },
  {
    id: 'demo-water',
    label: 'Water Department',
    shortLabel: 'Water',
    description: 'Scoped to Waterlogging, pipeline leaks & drainage complaints',
    email: 'water.officer@nagarsetu.gov.in',
    password: 'Water@123',
    accentColor: 'sky',
    user: {
      id: 'usr-water-01',
      name: 'Meera Nair',
      email: 'water.officer@nagarsetu.gov.in',
      role: 'department_officer',
      roleLabel: 'Department Officer',
      departmentId: 'water',
      departmentName: 'Water Department',
      badgeId: 'NS-WT-208',
      avatarInitials: 'MN',
    },
  },
  {
    id: 'demo-electricity',
    label: 'Electricity Department',
    shortLabel: 'Electricity',
    description: 'Scoped to Streetlights, transformer faults & electrical hazards',
    email: 'electricity.officer@nagarsetu.gov.in',
    password: 'Power@123',
    accentColor: 'violet',
    user: {
      id: 'usr-elec-01',
      name: 'Vikram Sharma',
      email: 'electricity.officer@nagarsetu.gov.in',
      role: 'department_officer',
      roleLabel: 'Department Officer',
      departmentId: 'electricity',
      departmentName: 'Electricity Department',
      badgeId: 'NS-EL-312',
      avatarInitials: 'VS',
    },
  },
  {
    id: 'demo-sanitation',
    label: 'Sanitation Department',
    shortLabel: 'Sanitation',
    description: 'Scoped to Waste collection, overflowing bins & civic cleanliness',
    email: 'sanitation.officer@nagarsetu.gov.in',
    password: 'Clean@123',
    accentColor: 'emerald',
    user: {
      id: 'usr-san-01',
      name: 'Priya Patel',
      email: 'sanitation.officer@nagarsetu.gov.in',
      role: 'department_officer',
      roleLabel: 'Department Officer',
      departmentId: 'sanitation',
      departmentName: 'Sanitation Department',
      badgeId: 'NS-SN-419',
      avatarInitials: 'PP',
    },
  },
];
