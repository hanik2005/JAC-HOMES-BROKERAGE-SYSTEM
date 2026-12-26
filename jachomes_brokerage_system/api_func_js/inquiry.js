import axios from "axios";
import { baseAPI } from "./config.js";
import { postOperation } from "./common.js";

export const createInquiry = (inquiry) =>
  postOperation("inquiries.php", "createInquiry", inquiry);

export const getInquiries = async () => {
  const response = await axios.get(`${baseAPI}/inquiries.php`, {
    params: { operation: "getInquiries" },
    withCredentials: true,
  });

  return response.data;
};

export const updateInquiry = (inquiry) =>
  postOperation("inquiries.php", "updateInquiry", inquiry);
