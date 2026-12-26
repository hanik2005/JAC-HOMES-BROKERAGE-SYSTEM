import axios from "axios";
import { baseAPI } from "./config.js";

export const getPublicProperties = async () => {
  const response = await axios.get(`${baseAPI}/properties.php`, {
    params: { operation: "getPublicProperties" },
  });

  return response.data;
};
