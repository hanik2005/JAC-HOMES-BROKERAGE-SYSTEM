import axios from "axios";
import { sessionAPI } from "./config";
import { postOperation } from "./common";

type ApiUser = {
  user_id: number | string;
  full_name?: string | null;
  name?: string | null;
  email?: string | null;
  role_name?: string | null;
  role?: string | null;
};

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type AuthResponse = {
  success?: boolean;
  message?: string;
  user?: ApiUser | null;
};

const asSessionUser = (user?: ApiUser | null): SessionUser | null => {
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

export const signIn = async (identity: string, password: string) => {
  const response = await postOperation<AuthResponse>("login.php", "login", { identity, password });
  return {
    ...response,
    user: asSessionUser(response.user),
  };
};

export const getSession = async () => {
  const response = await axios.get<AuthResponse>(sessionAPI, {
    params: { operation: "getSession" },
    withCredentials: true,
  });

  return {
    ...response.data,
    user: asSessionUser(response.data.user),
  };
};

export const signOut = () => postOperation<AuthResponse>("session.php", "logout");
