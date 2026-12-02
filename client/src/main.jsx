import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import App from './App';
import './index.css';

// 1. Axios 전역 설정: 토큰 자동 주입 및 에러 처리
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token && token !== 'null' && token !== 'undefined') {
      config.headers = config.headers || {};
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    
    // 💡 [서버 콜드스타트 대비 재시도 장치]
    // 502, 503, 504 응답 또는 네트워크 연결 유실(Failed to connect)의 경우 최대 3회 재시도(2.5초 간격)
    if (config) {
      config.__retryCount = config.__retryCount || 0;
      const isRetryableStatus = error.response && (error.response.status === 502 || error.response.status === 503 || error.response.status === 504);
      const isNetworkError = !error.response;

      if ((isRetryableStatus || isNetworkError) && config.__retryCount < 3) {
        config.__retryCount += 1;
        console.log(`[Axios Retry] ${config.url} 연결 실패로 재시도 중... (${config.__retryCount}/3)`);
        await new Promise(resolve => setTimeout(resolve, 2500));
        return axios(config);
      }
    }

    if (error.response) {
      if (error.response.status === 401) {
        // 세션 만료 처리 (로그인 세션 만료 창 유도)
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('current_meeting_id');
        localStorage.removeItem('current_meeting_name');
        window.location.reload(); // 리로드 시 ProtectedRoute가 SessionExpiredModal을 띄움
      } else if (error.response.status === 403) {
        // 권한 불일치 에러 (접근 권한 없음 페이지로 이동)
        if (window.location.pathname !== '/forbidden') {
          window.location.href = '/forbidden';
        }
      } else if (error.response.status >= 500 && error.response.status < 600) {
        if (window.location.pathname !== '/error') {
          sessionStorage.setItem('prevPath', window.location.pathname);
          window.location.href = '/error';
        }
      }
    } else {
      // 네트워크 등 응답이 없는 에러
      if (window.location.pathname !== '/error') {
        sessionStorage.setItem('prevPath', window.location.pathname);
        window.location.href = '/error';
      }
    }
    return Promise.reject(error);
  }
);

// 2. native fetch 전역 래핑: 토큰 자동 주입 및 에러 처리
const originalFetch = window.fetch;
window.fetch = async (input, init = {}) => {
  const token = localStorage.getItem('token');
  let newInit = { ...init };

  let ignoreError = false;
  if (newInit.headers) {
    if (newInit.headers instanceof Headers) {
      if (newInit.headers.get('X-Ignore-Error') === 'true' || newInit.headers.get('x-ignore-error') === 'true') {
        ignoreError = true;
        const cleanHeaders = new Headers(newInit.headers);
        cleanHeaders.delete('X-Ignore-Error');
        cleanHeaders.delete('x-ignore-error');
        newInit.headers = cleanHeaders;
      }
    } else if (Array.isArray(newInit.headers)) {
      const cleanHeaders = [...newInit.headers];
      const index = cleanHeaders.findIndex(([k, v]) => k.toLowerCase() === 'x-ignore-error' && v === 'true');
      if (index !== -1) {
        ignoreError = true;
        cleanHeaders.splice(index, 1);
      }
      newInit.headers = cleanHeaders;
    } else {
      const cleanHeaders = { ...newInit.headers };
      if (cleanHeaders['X-Ignore-Error'] === 'true' || cleanHeaders['x-ignore-error'] === 'true') {
        ignoreError = true;
        delete cleanHeaders['X-Ignore-Error'];
        delete cleanHeaders['x-ignore-error'];
      }
      newInit.headers = cleanHeaders;
    }
  }

  if (token && token !== 'null' && token !== 'undefined') {
    const headers = newInit.headers ? { ...newInit.headers } : {};
    if (headers instanceof Headers) {
      headers.set('Authorization', `Bearer ${token}`);
    } else if (Array.isArray(headers)) {
      headers.push(['Authorization', `Bearer ${token}`]);
    } else {
      headers['Authorization'] = `Bearer ${token}`;
    }
    newInit.headers = headers;
  }

  try {
    // 💡 [서버 콜드스타트 대비 재시도 장치]
    // 502, 503, 504 응답 또는 네트워크 연결 유실 시 최대 3회 재시도(2.5초 간격)
    const fetchWithRetry = async (attempt = 1, maxAttempts = 3) => {
      try {
        const response = await originalFetch(input, newInit);
        const isRetryableStatus = response.status === 502 || response.status === 503 || response.status === 504;
        
        if (isRetryableStatus && attempt < maxAttempts) {
          const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : 'API');
          console.log(`[Fetch Retry] ${urlStr} (상태코드: ${response.status}) 재시도 중... (${attempt}/${maxAttempts})`);
          await new Promise(resolve => setTimeout(resolve, 2500));
          return fetchWithRetry(attempt + 1, maxAttempts);
        }
        return response;
      } catch (error) {
        if (attempt < maxAttempts) {
          const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : 'API');
          console.log(`[Fetch Retry] ${urlStr} 네트워크 에러로 재시도 중... (${attempt}/${maxAttempts})`);
          await new Promise(resolve => setTimeout(resolve, 2500));
          return fetchWithRetry(attempt + 1, maxAttempts);
        }
        throw error;
      }
    };

    const response = await fetchWithRetry();
    
    // 세션 만료 및 권한 에러 처리
    if (response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('current_meeting_id');
      localStorage.removeItem('current_meeting_name');
      window.location.reload();
    } else if (response.status === 403) {
      if (window.location.pathname !== '/forbidden') {
        window.location.href = '/forbidden';
      }
    } else if (response.status >= 500 && response.status < 600) {
      // 서버 응답이 500번대 에러인 경우 (Ignore if ignoreError is true)
      if (!ignoreError && window.location.pathname !== '/error') {
        sessionStorage.setItem('prevPath', window.location.pathname);
        window.location.href = '/error';
      }
    }
    return response;
  } catch (error) {
    // 네트워크 연결 자체가 안되거나 꺼져있는 경우 (Failed to fetch)
    // OCR API 요청 중 발생한 에러는 모달 자체에서 얼럿창을 띄우므로 강제 페이지 전환을 하지 않습니다.
    const requestUrl = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    const isOcrRequest = typeof requestUrl === 'string' && requestUrl.includes('/api/ocr');
    
    if (!ignoreError && !isOcrRequest && window.location.pathname !== '/error') {
      sessionStorage.setItem('prevPath', window.location.pathname);
      window.location.href = '/error';
    }
    throw error;
  }
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
