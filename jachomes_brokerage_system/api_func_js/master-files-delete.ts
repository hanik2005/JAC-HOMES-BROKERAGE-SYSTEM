import { postOperation } from './common';
import type { MasterFileKey } from './master-files';

export const deleteMasterRecord = (masterKey: MasterFileKey, recordId: number) =>
  postOperation<{ success: boolean; action: 'deleted' | 'deactivated' }>('master-files.php', 'deleteMasterRecord', { masterKey, recordId });
