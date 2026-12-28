import axios from "axios";
import { baseAPI } from "./config";

export const postOperation = async <T = Record<string, unknown>>(
  endpoint: string,
  operation: string,
  values: Record<string, unknown> = {},
): Promise<T> => {
  const formData = new FormData();
  formData.append("operation", operation);
  formData.append("json", JSON.stringify(values));

  const response = await axios({
    url: `${baseAPI}/${endpoint}`,
    method: "POST",
    data: formData,
    withCredentials: true,
  });

  return response.data as T;
};

type ApiErrorResponse = { message?: string };

export const apiErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const message = error.response?.data?.message;
    if (message) return message;

    if (!error.response) {
      return "Cannot reach the PHP API. Check that the PHP server is running and the API address is correct.";
    }
  }

  return fallback;
};
