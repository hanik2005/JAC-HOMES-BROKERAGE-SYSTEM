import InquiryDetailsDialog from './inquiry-details-dialog';
import type useInquiryController from './use-inquiry-controller';

type InquiryDialogHostProps = { controller: ReturnType<typeof useInquiryController> };

export default function InquiryDialogHost({ controller }: InquiryDialogHostProps) {
  const { selectedInquiry, setSelectedInquiry, agents, confirmStatusChange, saveInquiry } = controller;
  if (!selectedInquiry) return null;

  return (
    <InquiryDetailsDialog
      inquiry={selectedInquiry}
      agents={agents}
      onClose={() => setSelectedInquiry(null)}
      onStatusChange={(inquiry, status) => void confirmStatusChange(inquiry, status)}
      onAgentChange={(inquiry, assignedAgentId) => void saveInquiry(inquiry, { assignedAgentId })}
    />
  );
}
