import axios from "axios";
import { baseAPI } from "./config";

export const getPublicProperties = async (): Promise<Record<string, unknown>[]> => {
  const response = await axios.get<Record<string, unknown>[]>(`${baseAPI}/properties.php`, {
    params: { operation: "getPublicProperties" },
  });

  return response.data;
};
