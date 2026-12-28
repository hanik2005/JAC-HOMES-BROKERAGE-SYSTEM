'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Swal from 'sweetalert2';
import { apiErrorMessage } from '@/api_func_js/common';
import { getSession, signIn, signOut } from '@/api_func_js/login';
import { getInquiries, reviewInquiry as submitInquiryReview, updateInquiry } from '@/api_func_js/inquiry';
import { canCreateInquiry, statusLabels, type Agent, type Inquiry, type StaffUser } from './types';

export default function useInquiryController() {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionMessage, setSessionMessage] = useState('');
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [search, setSearch] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [loadingInquiries, setLoadingInquiries] = useState(false);

  const loadInquiries = useCallback(async () => {
    setLoadingInquiries(true);
    try {
      const result = await getInquiries();
      const nextInquiries = result.inquiries || [];
      setInquiries(nextInquiries);
      setAgents(result.agents || []);
      setSessionMessage('');
      setSelectedInquiry((current) => current
        ? nextInquiries.find((inquiry: Inquiry) => inquiry.client_inquiry_id === current.client_inquiry_id) || null
        : null);
    } catch (error) {
      const message = apiErrorMessage(error, 'Could not load inquiries from the API.');
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401) setUser(null);
      else setSessionMessage(message);
    } finally {
      setLoadingInquiries(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getSession()
      .then((result: { user: StaffUser | null }) => {
        if (!active) return;
        setUser(result.user);
        if (result.user && canCreateInquiry(result.user.role)) {
          void loadInquiries();
        } else if (result.user) {
          setSessionMessage('Accounting Officer accounts are for voucher work. Inquiry access is for the Administrator and Sales Agent roles.');
        }
      })
      .catch((error: unknown) => {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (active && status !== 401) {
          setSessionMessage(apiErrorMessage(error, 'Connect the PHP API to sign in.'));
        }
      })
      .finally(() => {
        if (active) setSessionReady(true);
      });
    return () => { active = false; };
  }, [loadInquiries]);

  const filteredInquiries = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return inquiries;
    return inquiries.filter((inquiry) => [
      inquiry.buyer_name,
      inquiry.email,
      inquiry.phone_number,
      inquiry.facebook_name || '',
      inquiry.property_name || '',
      inquiry.seller_property_type || '',
      inquiry.seller_property_location || '',
      inquiry.property_owner_name || '',
      inquiry.inquiry_type,
      inquiry.inquiry_kind,
      inquiry.assigned_agent_name || '',
      inquiry.created_by_name,
    ].join(' ').toLowerCase().includes(query));
  }, [inquiries, search]);

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSigningIn(true);
    setSessionMessage('');
    try {
      const result = await signIn(
        String(values.get('identity') || ''),
        String(values.get('password') || ''),
      );
      if (!result.success || !result.user) {
        setSessionMessage(result.message || 'The sign-in details are not valid.');
        return;
      }
      setUser(result.user);
      await loadInquiries();
    } catch (error) {
      setSessionMessage(apiErrorMessage(error, 'Could not sign in. Check the API connection and account details.'));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      setUser(null);
      setInquiries([]);
      setAgents([]);
      setSelectedInquiry(null);
    }
  };

  const saveInquiry = async (inquiry: Inquiry, changes: { status?: string; assignedAgentId?: number | null }) => {
    try {
      await updateInquiry({
        inquiryId: inquiry.client_inquiry_id,
        status: changes.status || inquiry.inquiry_status,
        assignedAgentId: changes.assignedAgentId === undefined ? inquiry.assigned_agent_id : changes.assignedAgentId,
      });
      await loadInquiries();
      await Swal.fire({
        icon: 'success',
        title: 'Inquiry updated',
        text: 'The inquiry workflow has been saved.',
        confirmButtonColor: '#557d1b',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Update failed',
        text: apiErrorMessage(error, 'Could not save this inquiry. Please try again.'),
        confirmButtonColor: '#557d1b',
      });
    }
  };

  const confirmStatusChange = async (inquiry: Inquiry, status: string) => {
    const result = await Swal.fire({
      title: 'Update inquiry stage?',
      text: `Move this inquiry to “${statusLabels[status]}”?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Save stage',
      cancelButtonText: 'Keep current stage',
      confirmButtonColor: '#557d1b',
    });
    if (result.isConfirmed) await saveInquiry(inquiry, { status });
  };

  const reviewLead = async (inquiry: Inquiry, decision: 'approved' | 'rejected') => {
    let rejectionReason = '';
    if (decision === 'rejected') {
      const result = await Swal.fire({
        title: 'Reject this inquiry?',
        input: 'textarea',
        inputLabel: 'Reason for rejection',
        inputPlaceholder: 'Explain why this inquiry is being rejected.',
        inputAttributes: { maxlength: '1000', 'aria-label': 'Reason for rejection' },
        inputValidator: (value) => value.trim() ? undefined : 'Enter a reason before rejecting this inquiry.',
        showCancelButton: true,
        confirmButtonText: 'Reject inquiry',
        cancelButtonText: 'Keep pending',
        confirmButtonColor: '#a84d42',
      });
      if (!result.isConfirmed || typeof result.value !== 'string') return;
      rejectionReason = result.value.trim();
    } else {
      const result = await Swal.fire({
        title: 'Approve this inquiry?',
        text: 'The inquiry will move into the sales workflow.',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Approve inquiry',
        cancelButtonText: 'Keep pending',
        confirmButtonColor: '#557d1b',
      });
      if (!result.isConfirmed) return;
    }

    try {
      await submitInquiryReview({
        inquiryId: inquiry.client_inquiry_id,
        decision,
        rejectionReason,
      });
      setSelectedInquiry(null);
      await loadInquiries();
      await Swal.fire({
        icon: 'success',
        title: decision === 'approved' ? 'Inquiry approved' : 'Inquiry rejected',
        text: decision === 'approved'
          ? 'The inquiry is now available in the sales workflow.'
          : 'The review decision and reason have been recorded.',
        confirmButtonColor: '#557d1b',
      });
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Could not review inquiry',
        text: apiErrorMessage(error, 'The inquiry may already have been reviewed. Refresh and try again.'),
        confirmButtonColor: '#557d1b',
      });
    }
  };

  return {
    user,
    sessionReady,
    sessionMessage,
    inquiries,
    filteredInquiries,
    agents,
    selectedInquiry,
    setSelectedInquiry,
    search,
    setSearch,
    signingIn,
    loadingInquiries,
    loadInquiries,
    handleSignIn,
    handleSignOut,
    saveInquiry,
    confirmStatusChange,
    reviewLead,
  };
}
