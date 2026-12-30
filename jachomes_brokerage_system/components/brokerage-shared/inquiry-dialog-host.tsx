import { useState } from 'react';
import InquiryDetailsDialog from './inquiry-details-dialog';
import ListingConversionDialog from './listing-conversion-dialog';
import type useInquiryController from './brokerage-scripts/use-inquiry-controller';
import { isBrokerRole, isSalesAgentRole, type Inquiry } from './brokerage-scripts/types';

type InquiryDialogHostProps = { controller: ReturnType<typeof useInquiryController> };

export default function InquiryDialogHost({ controller }: InquiryDialogHostProps) {
  const { user, selectedInquiry, setSelectedInquiry, agents, saveInquiry, reviewLead } = controller;
  const [convertingInquiry, setConvertingInquiry] = useState<Inquiry | null>(null);
  if (!user) return null;

  return (
    <>
      {selectedInquiry && (
        <InquiryDetailsDialog
          inquiry={selectedInquiry}
          agents={agents}
          canReview={isBrokerRole(user.role)}
          canAssign={isBrokerRole(user.role) && selectedInquiry.can_edit && selectedInquiry.approval_status === 'approved' && selectedInquiry.assigned_agent_id === null}
          canConvertToListing={(isBrokerRole(user.role) || isSalesAgentRole(user.role)) && selectedInquiry.can_edit}
          onClose={() => setSelectedInquiry(null)}
          onConvertToListing={(inquiry) => {
            setSelectedInquiry(null);
            setConvertingInquiry(inquiry);
          }}
          onAgentChange={(inquiry, assignedAgentId) => void saveInquiry(inquiry, { assignedAgentId })}
          onDecision={(inquiry, decision) => void reviewLead(inquiry, decision)}
        />
      )}
      {convertingInquiry && (
        <ListingConversionDialog
          inquiry={convertingInquiry}
          user={user}
          agents={agents}
          onClose={() => setConvertingInquiry(null)}
          onCreated={() => {
            setConvertingInquiry(null);
            void controller.loadInquiries();
          }}
        />
      )}
    </>
  );
}
