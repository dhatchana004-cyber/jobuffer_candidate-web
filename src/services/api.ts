import axios, { AxiosInstance } from 'axios';

// Server Endpoint Options (Matching Candidate Mobile App)
export const PRODUCTION_CLOUD_URL = 'https://api.jobuffer.com/api';
export const LOCAL_SERVER_PORT_5008 = 'http://127.0.0.1:5008/api';
export const LOCAL_SERVER_PORT_5000 = 'http://127.0.0.1:5000/api';

// Candidate URLs in priority order
export const getCandidateUrls = (): string[] => {
  return [
    '/api',
    LOCAL_SERVER_PORT_5008,
    'http://localhost:5008/api',
    PRODUCTION_CLOUD_URL,
  ];
};

// Get stored server URL or default
export const getInitialServerUrl = (): string => {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    // On localhost dev, relative '/api' forwards via Vite dev proxy directly to backend
    if (host === 'localhost' || host === '127.0.0.1') {
      return '/api';
    }
    const saved = localStorage.getItem('jobuffer_custom_server_url');
    if (saved && (saved.startsWith('http://') || saved.startsWith('https://') || saved.startsWith('/'))) {
      return saved;
    }
  }
  return import.meta.env.VITE_API_BASE_URL || '/api';
};

export let activeBaseUrl = getInitialServerUrl();

export const setActiveServerUrl = (url: string) => {
  activeBaseUrl = url.trim();
  localStorage.setItem('jobuffer_custom_server_url', activeBaseUrl);
  api.defaults.baseURL = activeBaseUrl;
};

export const api: AxiosInstance = axios.create({
  baseURL: activeBaseUrl,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach Bearer Token & Server URL
api.interceptors.request.use(
  (config) => {
    config.baseURL = activeBaseUrl;
    config.headers['bypass-tunnel-reminder'] = 'true';

    const token = localStorage.getItem('jobuffer_candidate_token');
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Auto-Heal & Discovery on Network Error
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isNetworkError =
      error.code === 'ERR_NETWORK' ||
      error.code === 'ECONNREFUSED' ||
      error.code === 'ECONNABORTED' ||
      error.message?.includes('Network Error') ||
      error.response?.status === 502 ||
      error.response?.status === 530;

    if (originalRequest && isNetworkError && !originalRequest._autoHealed) {
      originalRequest._autoHealed = true;
      try {
        console.warn(`[Candidate API] Request failed on ${originalRequest.baseURL}. Auto-checking backup servers...`);
        const liveServer = await discoverFastestServer();
        if (liveServer && liveServer !== activeBaseUrl) {
          console.log(`[Candidate API Auto-Heal] Auto-switched to live server: ${liveServer}`);
          setActiveServerUrl(liveServer);
          originalRequest.baseURL = liveServer;
          return api(originalRequest);
        }
      } catch (e) {
        console.error('[Candidate API Auto-Heal] Discovery failed:', e);
      }
    }
    return Promise.reject(error);
  }
);

// Discover fastest live server (prioritizing local proxy when running on localhost dev)
export const discoverFastestServer = async (): Promise<string> => {
  const probeUrl = (url: string) => {
    const healthUrl = url.endsWith('/api') ? `${url}/health` : `${url}/api/health`;
    return axios
      .get(healthUrl, { timeout: 2000 })
      .then((res) => (res.status >= 200 && res.status < 400 ? url : Promise.reject()))
      .catch(() =>
        axios
          .get(`${url}/jobs?limit=1`, { timeout: 2000 })
          .then((res) => (res.status >= 200 && res.status < 400 ? url : Promise.reject()))
      );
  };

  const isLocalHost =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);

  const candidates = getCandidateUrls();
  if (isLocalHost) {
    const localCandidates = candidates.filter((url) => url !== PRODUCTION_CLOUD_URL);
    try {
      const localWinner = await Promise.any(localCandidates.map(probeUrl));
      if (localWinner) {
        setActiveServerUrl(localWinner);
        return localWinner;
      }
    } catch {}
  }

  try {
    const fastest = await Promise.any(candidates.map(probeUrl));
    if (fastest) {
      setActiveServerUrl(fastest);
      return fastest;
    }
  } catch {
    console.warn('[Candidate API] Ping check failed, staying on:', activeBaseUrl);
  }
  return activeBaseUrl;
};

// Connection test helper
export const testServerConnection = async (
  testUrl?: string
): Promise<{ success: boolean; latencyMs: number; message: string }> => {
  const target = testUrl || activeBaseUrl;
  const start = Date.now();
  try {
    const healthUrl = target.endsWith('/api') ? `${target}/health` : `${target}/api/health`;
    let res;
    try {
      res = await axios.get(healthUrl, { timeout: 3000 });
    } catch {
      res = await axios.get(`${target}/jobs?limit=1`, { timeout: 3000 });
    }
    const latencyMs = Date.now() - start;
    return {
      success: res.status >= 200 && res.status < 400,
      latencyMs,
      message: `Connected successfully (${latencyMs}ms)`,
    };
  } catch (err: any) {
    const latencyMs = Date.now() - start;
    return {
      success: false,
      latencyMs,
      message: err.response?.status
        ? `Server responded with status ${err.response.status}`
        : 'Cannot reach server. Verify backend is running.',
    };
  }
};

export default api;
