import axios from "axios";
import { baseAPI } from "./config";
import { postOperation } from "./common";
import type { Agent, CollaborationRequest, Inquiry, ListingOpportunity, PaymentFrequency, PaymentScheduleItem, Reservation, ReservationProperty } from "@/components/brokerage-shared/brokerage-scripts/types";

export const createInquiry = (inquiry: Record<string, unknown>) =>
  postOperation("inquiries.php", "createInquiry", inquiry);

export const createPublicInquiry = (inquiry: Record<string, unknown>) =>
  postOperation("inquiries.php", "createPublicInquiry", inquiry);

type InquiryListResponse = { inquiries: Inquiry[]; agents: Agent[] };

export const getInquiries = async () => {
  const response = await axios.get<InquiryListResponse>(`${baseAPI}/inquiries.php`, {
    params: { operation: "getInquiries" },
    withCredentials: true,
  });

  return response.data;
};

export const updateInquiry = (inquiry: {
  inquiryId: number;
  assignedAgentId: number | null;
}) =>
  postOperation("inquiries.php", "updateInquiry", inquiry);

export const reviewInquiry = (inquiry: {
  inquiryId: number;
  decision: 'approved' | 'rejected';
  rejectionReason?: string;
}) => postOperation("inquiries.php", "reviewInquiry", inquiry);

export const convertSellerLeadToListing = (listing: {
  inquiryId: number;
  sellerPropertyOfferId: number;
  listingTitle: string;
  propertyType: string;
  location: string;
  listPrice: string;
  description?: string;
  assignedAgentId?: number;
}) => postOperation<{
  success: boolean;
  alreadyConverted: boolean;
  propertyId: number;
  propertyCode: string;
  propertyName: string;
}>("inquiries.php", "convertSellerLeadToListing", listing);

export const getReservationProperties = async (): Promise<ReservationProperty[]> => {
  const response = await axios.get<ReservationProperty[]>(`${baseAPI}/reservations.php`, {
    params: { operation: "getReservationProperties" },
    withCredentials: true,
  });
  return response.data;
};

export const getReservationAgents = async (): Promise<Agent[]> => {
  const response = await axios.get<Agent[]>(`${baseAPI}/reservations.php`, {
    params: { operation: "getReservationAgents" },
    withCredentials: true,
  });
  return response.data;
};

export const getReservations = async (): Promise<Reservation[]> => {
  const response = await axios.get<Reservation[]>(`${baseAPI}/reservations.php`, {
    params: { operation: "getReservations" },
    withCredentials: true,
  });
  return response.data;
};

export const createReservation = (reservation: {
  inquiryId?: number;
  propertyId: number;
  name?: string;
  email?: string;
  phone?: string;
  facebookName?: string;
  reservationAmount?: string;
  expiryDate?: string;
  contractType: 'contract_to_sell' | 'contract_of_sale' | 'pending';
  contractPrice?: string;
  installmentAmount?: string;
  installmentCount?: string;
  firstPaymentDueDate?: string;
  paymentFrequency?: PaymentFrequency;
  secondMonthlyPaymentDay?: string;
  remarks?: string;
}) => postOperation("reservations.php", "createReservation", reservation);

export const getPaymentSchedules = async (): Promise<PaymentScheduleItem[]> => {
  const response = await axios.get<PaymentScheduleItem[]>(`${baseAPI}/reservations.php`, {
    params: { operation: "getPaymentSchedules" },
    withCredentials: true,
  });
  return response.data;
};

export const recordInstallmentPayment = (payment: {
  scheduleId: number;
  amountReceived: string;
  paidDate: string;
  paymentReference?: string;
  paymentNotes?: string;
}) => postOperation<{ success: boolean; scheduleId: number; paymentStatus: 'partial' | 'paid'; balanceDue: string }>("reservations.php", "recordInstallmentPayment", payment);

export const getMonthlyPayments = getPaymentSchedules;
export const recordMonthlyPayment = recordInstallmentPayment;

export const getListingCollaborationData = async () => {
  const response = await axios.get<{ opportunities: ListingOpportunity[]; requests: CollaborationRequest[] }>(`${baseAPI}/listing-collaboration.php`, {
    params: { operation: "getData" },
    withCredentials: true,
  });
  return response.data;
};

export const requestListingCollaboration = (inquiryId: number) =>
  postOperation("listing-collaboration.php", "requestCollaboration", { inquiryId });

export const respondToListingCollaboration = (collaborationId: number, decision: 'approved' | 'rejected') =>
  postOperation("listing-collaboration.php", "respondToCollaboration", { collaborationId, decision });
