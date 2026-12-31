'use client';

import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { apiErrorMessage } from '@/api_func_js/common';
import { getListingCollaborationData, requestListingCollaboration, respondToListingCollaboration } from '@/api_func_js/inquiry';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import type { CollaborationRequest, ListingOpportunity } from '@/components/brokerage-shared/brokerage-scripts/types';
import { displayDate, isBrokerRole, isSalesAgentRole, viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';

export default function CollaborationsPage() {
  const page = useInquiryController();
  const [opportunities, setOpportunities] = useState<ListingOpportunity[]>([]);
  const [requests, setRequests] = useState<CollaborationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const copy = viewTitles.collaborations;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getListingCollaborationData();
      setOpportunities(data.opportunities || []);
      setRequests(data.requests || []);
      setMessage('');
    } catch (error) {
      setMessage(apiErrorMessage(error, 'Could not load listing partnerships.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!page.user || (!isSalesAgentRole(page.user.role) && !isBrokerRole(page.user.role))) return;
    let active = true;
    getListingCollaborationData()
      .then((data) => {
        if (!active) return;
        setOpportunities(data.opportunities || []);
        setRequests(data.requests || []);
        setMessage('');
      })
      .catch((error) => {
        if (active) setMessage(apiErrorMessage(error, 'Could not load listing partnerships.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page.user]);

  const requestJoin = async (opportunity: ListingOpportunity) => {
    const confirmation = await Swal.fire({
      title: 'Request to co-list this property?',
      text: `The assigned listing agent, ${opportunity.primary_agent_name}, will decide whether you can join.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Send request',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#557d1b',
    });
    if (!confirmation.isConfirmed) return;
    try {
      await requestListingCollaboration(opportunity.client_inquiry_id);
      await loadData();
      await Swal.fire({ icon: 'success', title: 'Request sent', text: 'The assigned listing agent will review your request.', confirmButtonColor: '#557d1b' });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Could not send request', text: apiErrorMessage(error, 'Please refresh and try again.'), confirmButtonColor: '#557d1b' });
    }
  };

  const respond = async (request: CollaborationRequest, decision: 'approved' | 'rejected') => {
    const confirmation = await Swal.fire({
      title: decision === 'approved' ? 'Approve this agent to co-list?' : 'Decline this co-listing request?',
      text: `${request.requester_name} requested to join ${request.seller_property_type} in ${request.seller_property_location}.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: decision === 'approved' ? 'Approve agent' : 'Decline request',
      cancelButtonText: 'Cancel',
      confirmButtonColor: decision === 'approved' ? '#557d1b' : '#a84d42',
    });
    if (!confirmation.isConfirmed) return;
    try {
      await respondToListingCollaboration(request.collaboration_id, decision);
      await loadData();
      await Swal.fire({ icon: 'success', title: decision === 'approved' ? 'Agent added to the listing' : 'Request declined', confirmButtonColor: '#557d1b' });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Could not save decision', text: apiErrorMessage(error, 'Refresh and try again.'), confirmButtonColor: '#557d1b' });
    }
  };

  if (!page.sessionReady) return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in…</main>;
  if (!page.user) return <LoginRedirect />;
  if (!isSalesAgentRole(page.user.role) && !isBrokerRole(page.user.role)) return <main className="workspace-access-denied" role="alert">Listing partnerships are available to Broker, Administrator, and Sales Agent accounts.</main>;

  return (
    <InquirySectionLayout
      section="collaborations"
      title={copy.title}
      description={copy.description}
      user={page.user}
      agents={page.agents}
      message={message || page.sessionMessage}
      loading={loading}
      onRefresh={() => void loadData()}
      onSignOut={() => void page.handleSignOut()}
    >
      <section className="collaboration-section">
        <div className="section-card-heading"><div><span className="workspace-eyebrow">YOUR LISTINGS</span><h2>Requests to join your seller leads</h2></div><span className="collaboration-count">{requests.length} pending</span></div>
        {requests.length ? (
          <div className="collaboration-card-grid">
            {requests.map((request) => (
              <article className="collaboration-card" key={request.collaboration_id}>
                <span className="inquiry-kind inquiry-kind-seller">Seller listing</span>
                <h3>{request.seller_property_type}</h3>
                <p>{request.seller_property_location}</p>
                <div className="collaboration-meta"><span><b>Agent requesting</b>{request.requester_name}</span><span><b>Requested</b>{displayDate(request.requested_at)}</span></div>
                <div className="collaboration-actions"><button className="workspace-secondary-button" type="button" onClick={() => void respond(request, 'rejected')}>Decline</button><button className="workspace-primary-button" type="button" onClick={() => void respond(request, 'approved')}>Approve co-listing</button></div>
              </article>
            ))}
          </div>
        ) : <div className="collaboration-empty"><b>No pending co-listing requests</b><span>Other agents’ requests for your approved listings will appear here.</span></div>}
      </section>

      <section className="collaboration-section">
        <div className="section-card-heading"><div><span className="workspace-eyebrow">APPROVED SELLER LEADS</span><h2>Request to co-list a property</h2></div></div>
        <div className="collaboration-card-grid">
          {opportunities.map((opportunity) => (
            <article className="collaboration-card" key={opportunity.client_inquiry_id}>
              <span className="inquiry-kind inquiry-kind-seller">{opportunity.property_owner_type === 'developer' ? 'Developer property' : 'Individual property'}</span>
              <h3>{opportunity.seller_property_type}</h3>
              <p>{opportunity.seller_property_location}</p>
              <div className="collaboration-meta"><span><b>Assigned listing agent</b>{opportunity.primary_agent_name}</span><span><b>Approved</b>{displayDate(opportunity.inquiry_date)}</span></div>
              {opportunity.request_status === 'pending' ? <button className="workspace-secondary-button" type="button" disabled>Request pending</button> : opportunity.request_status === 'approved' ? <button className="workspace-secondary-button" type="button" disabled>Co-listing approved</button> : <button className="workspace-primary-button" type="button" onClick={() => void requestJoin(opportunity)}>{opportunity.request_status === 'rejected' ? 'Request again' : 'Request to co-list'}</button>}
            </article>
          ))}
          {!opportunities.length && <div className="collaboration-empty"><b>{loading ? 'Loading approved seller leads…' : 'No approved seller leads available'}</b><span>Approved listings owned by another agent will appear here. Contact details stay hidden until that agent approves your request.</span></div>}
        </div>
      </section>
    </InquirySectionLayout>
  );
}
