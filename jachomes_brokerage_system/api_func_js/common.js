import axios from "axios";
import { baseAPI } from "./config.js";

export const postOperation = async (endpoint, operation, values = {}) => {
  const formData = new FormData();
  formData.append("operation", operation);
  formData.append("json", JSON.stringify(values));

  const response = await axios({
    url: `${baseAPI}/${endpoint}`,
    method: "POST",
    data: formData,
    withCredentials: true,
  });

  return response.data;
};

export const apiErrorMessage = (error, fallback) => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (!error?.response) {
    return "Cannot reach the PHP API. Start Apache in XAMPP and confirm the brokerage API folder is under htdocs.";
  }

  return fallback;
};
