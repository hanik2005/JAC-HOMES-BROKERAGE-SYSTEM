import { postOperation } from './common';
import type { MasterFileKey } from './master-files';

export const updateMasterRecord = (masterKey: MasterFileKey, recordId: number, values: Record<string, unknown>) =>
  postOperation<{ success: boolean; recordId: number }>('master-files.php', 'updateMasterRecord', { masterKey, recordId, values });
