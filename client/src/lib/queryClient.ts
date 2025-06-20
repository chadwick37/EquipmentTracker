import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

// Ensure all API requests go to the correct server URL
// This is critical for both development and production environments
const getApiUrl = (path: string) => {
  // Make sure path starts with /
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  
  // Use relative URLs in all environments - this ensures we always
  // hit the current server, not a hard-coded domain
  return normalizedPath;
};

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  // Normalize the URL to ensure we're always accessing the current server
  const apiUrl = getApiUrl(url);
  
  console.log(`API Request: ${method} ${apiUrl}`);
  
  const res = await fetch(apiUrl, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  return res;
}

// Legacy function for backwards compatibility with existing code
export async function apiRequestLegacy(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<any> {
  const res = await apiRequest(method, url, data);

  // Special handling for Gmail API which may return a successful status
  // but have issues with JSON parsing
  if (url === '/api/gmail/send' && res.status >= 200 && res.status < 300) {
    console.log('Gmail API successful response:', res.status);
    
    // Try to parse JSON, but if it fails, just return a success object
    try {
      return await res.json();
    } catch (error) {
      console.log('Could not parse Gmail response as JSON, but status was OK');
      return { success: true, message: "Email sent successfully" };
    }
  }

  // For all other APIs, use standard error handling
  await throwIfResNotOk(res);
  
  // Check if there's content to parse
  if (res.status === 204) { // No Content
    return null;
  }
  
  // Parse JSON response
  try {
    return await res.json();
  } catch (error) {
    console.error("Error parsing JSON response:", error);
    return res;
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    // Use the same URL normalization as apiRequest
    const apiUrl = getApiUrl(queryKey[0] as string);
    console.log(`Query request: GET ${apiUrl}`);
    
    const res = await fetch(apiUrl, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      console.log(`Received 401 for ${apiUrl}, returning null as configured`);
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
