import axios from 'axios';
import { baseAPI } from './config';

export type MasterFileKey =
  | 'roles'
  | 'accounts'
  | 'agents'
  | 'buyers'
  | 'owners'
  | 'developers'
  | 'projects'
  | 'properties'
  | 'teams'
  | 'position-ranks'
  | 'commission-rates'
  | 'recruitment-requirements'
  | 'staff';

export type MasterFileField = {
  label: string;
  type: 'text' | 'email' | 'password' | 'textarea' | 'number' | 'date' | 'select' | 'checkbox';
  required?: boolean;
  default?: boolean | string;
  max?: number;
  min?: number;
  step?: string;
  virtual?: boolean;
  options?: string;
  choices?: Array<{ value: string; label: string }>;
};

export type MasterFileColumn = { key: string; label: string };
export type MasterFileOption = { id: number; label: string };
export type MasterFileChoice = { value: string; label: string };
export type MasterFileItem = { id: number; [key: string]: unknown };
export type MasterFileData = {
  master: {
    key: MasterFileKey;
    label: string;
    description: string;
    columns: MasterFileColumn[];
    fields: Record<string, MasterFileField>;
    deactivateInsteadOfDelete: boolean;
  };
  records: MasterFileItem[];
  options: Record<string, MasterFileOption[]>;
};

export const masterFileNavigation: Array<{ key: MasterFileKey; label: string; href: string }> = [
  { key: 'properties', label: 'Properties', href: '/master-files/properties' },
  { key: 'owners', label: 'Property owners', href: '/master-files/owners' },
  { key: 'developers', label: 'Developers', href: '/master-files/developers' },
  { key: 'projects', label: 'Projects', href: '/master-files/projects' },
  { key: 'buyers', label: 'Buyers', href: '/master-files/buyers' },
  { key: 'agents', label: 'Sales agents', href: '/master-files/agents' },
  { key: 'teams', label: 'Teams', href: '/master-files/teams' },
  { key: 'position-ranks', label: 'Position ranks', href: '/master-files/position-ranks' },
  { key: 'commission-rates', label: 'Commission rates', href: '/master-files/commission-rates' },
  { key: 'recruitment-requirements', label: 'Recruitment requirements', href: '/master-files/recruitment-requirements' },
  { key: 'staff', label: 'Staff profiles', href: '/master-files/staff' },
  { key: 'accounts', label: 'Staff accounts', href: '/master-files/accounts' },
  { key: 'roles', label: 'Roles', href: '/master-files/roles' },
];

export const getMasterFileData = async (masterKey: MasterFileKey): Promise<MasterFileData> => {
  const response = await axios.get(`${baseAPI}/master-files.php`, {
    params: { operation: 'getMasterFileData', json: JSON.stringify({ masterKey }) },
    withCredentials: true,
  });
  return response.data as MasterFileData;
};
