import axios from "axios";
import { sessionAPI } from "./config.js";
import { postOperation } from "./common.js";

const asSessionUser = (user) => {
  if (!user) {
    return null;
  }

  return {
    id: Number(user.user_id),
    name: user.full_name || user.name || "JAC Homes staff",
    email: user.email || "",
    role: user.role_name || user.role || "",
  };
};

export const signIn = async (identity, password) => {
  const response = await postOperation("login.php", "login", { identity, password });
  return {
    ...response,
    user: asSessionUser(response.user),
  };
};

export const getSession = async () => {
  const response = await axios.get(sessionAPI, {
    params: { operation: "getSession" },
    withCredentials: true,
  });

  return {
    ...response.data,
    user: asSessionUser(response.data.user),
  };
};

export const signOut = () => postOperation("session.php", "logout");
