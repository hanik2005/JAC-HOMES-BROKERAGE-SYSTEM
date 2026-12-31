import axios from 'axios';
import { baseAPI } from './config';
import { postOperation } from './common';
import type { AccountsPayableItem } from '@/components/brokerage-shared/brokerage-scripts/types';

export const getAccountsPayable = async (): Promise<AccountsPayableItem[]> => {
  const response = await axios.get<AccountsPayableItem[]>(`${baseAPI}/accounts-payable.php`, {
    params: { operation: 'getAccountsPayable' },
    withCredentials: true,
  });
  return response.data;
};

export const createAccountsPayable = (payable: {
  payeeType: AccountsPayableItem['payee_type'];
  payeeName: string;
  propertyReference?: string;
  description: string;
  amountDue: string;
  dueDate: string;
}) => postOperation<{ success: boolean; payableId: number }>(
  'accounts-payable.php',
  'createAccountsPayable',
  payable,
);

export const recordAccountsPayablePayment = (payment: {
  payableId: number;
  amountPaid: string;
  paidDate: string;
  paymentReference?: string;
  paymentNotes?: string;
}) => postOperation<{
  success: boolean;
  payableId: number;
  payableStatus: 'partial' | 'paid';
  balanceDue: string;
}>(
  'accounts-payable.php',
  'recordAccountsPayablePayment',
  payment,
);
