const apiOrigin = (process.env.NEXT_PUBLIC_API_ORIGIN || "http://localhost").replace(/\/+$/, "");

export const baseUrl = `${apiOrigin}/jachomes_brokerage_system`;
export const baseAPI = `${baseUrl}/api`;
export const sessionAPI = `${baseAPI}/session.php`;
