import { postOperation } from './common';
import type { MasterFileKey } from './master-files';

export const addMasterRecord = (masterKey: MasterFileKey, values: Record<string, unknown>) =>
  postOperation<{ success: boolean; recordId: number }>('master-files.php', 'addMasterRecord', { masterKey, values });
