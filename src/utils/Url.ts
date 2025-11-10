import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../redux/store';
import { logoutUser } from '../redux/slices/authSlice';

export const api = axios.create({
  baseURL: 'https://csadmsapi.mssplonline.org/api/',
  headers: {
    'Content-Type': 'application/json',
    Referer: 'https://csadms.mssplonline.org',
  },
});

// 🔹 Request interceptor → attach token
api.interceptors.request.use(
  async config => {
    // Try to get token from Redux store first
    const state: any = store.getState();
    let token = state.auth?.token;

    // If no token in Redux, try AsyncStorage (for initial app load)
    if (!token) {
      try {
        token = await AsyncStorage.getItem('token');
      } catch (error) {
        console.warn('Failed to get token from AsyncStorage:', error);
      }
    }

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  error => Promise.reject(error),
);

// Request logging with payload
api.interceptors.request.use(
  request => {
    console.log('🚀 Starting Request:', {
      url: request.url,
      method: request.method,
      hasToken: !!request.headers?.Authorization,
    });

    // Log request payload if it exists
    console.log('req data', request.data);
    if (request.data) {
      console.log('📦 Request Payload:', {
        data: request.data,
        dataType: typeof request.data,
        dataLength:
          request.data instanceof Object
            ? Object.keys(request.data).length
            : 'N/A',
      });
    } else {
      console.log('📦 Request Payload: No payload data');
    }

    return request;
  },
  error => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  },
);

// Response interceptor with detailed logging
api.interceptors.response.use(
  response => {
    console.log('✅ Response Success:', {
      status: response.status,
      url: response.config.url,
    });

    // Log response data structure
    if (response.data) {
      console.log('Res Data', response.data);
      console.log('📨 Response Data:', {
        hasData: !!response.data,
        dataKeys:
          response.data instanceof Object ? Object.keys(response.data) : 'N/A',
        isSuccess:
          response.data.isSuccess !== undefined
            ? response.data.isSuccess
            : 'N/A',
        message: response.data.mesg || response.data.message || 'No message',
        dataLength:
          response.data.data instanceof Array
            ? response.data.data.length
            : 'N/A',
      });

      // For debugging: log a sample of the data if it's an array
      if (
        response.data.data instanceof Array &&
        response.data.data.length > 0
      ) {
        console.log(
          '📊 Sample Data (first item):',
          JSON.stringify(response.data.data[0], null, 2),
        );
      }
    }

    return response;
  },
  async error => {
    console.error('❌ Response Error:', {
      status: error.response?.status,
      message: error.message,
      url: error.config?.url,
    });

    // Log error response data if available
    if (error.response?.data) {
      console.log('💥 Error Response Data:', {
        errorData: error.response.data,
        errorMessage:
          error.response.data.mesg ||
          error.response.data.message ||
          'No error message',
      });
    }

    if (error.response?.status === 401) {
      console.warn('⚠️ Unauthorized - token expired or invalid');
      store.dispatch(logoutUser() as any);
    }

    return Promise.reject(error);
  },
);

// 🔹 Response interceptor → handle global 401
api.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      console.warn('⚠️ Unauthorized - token expired');
      store.dispatch(logoutUser() as any);
    }
    return Promise.reject(error);
  },
);

// import axios from 'axios';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import { store } from '../redux/store';
// import { logoutUser } from '../redux/features/auth/authSlice';

// export const api = axios.create({
//   baseURL: 'https://csadmsapi.mssplonline.com/api/',
//   headers: {
//     'Content-Type': 'application/json',
//     Referer: 'https://csadms.mssplonline.com',
//   },
// });

// // 🔹 Request interceptor → attach token
// api.interceptors.request.use(
//   async config => {
//     // Try to get token from Redux store first
//     const state: any = store.getState();
//     let token = state.auth?.token;

//     // If no token in Redux, try AsyncStorage (for initial app load)
//     if (!token) {
//       try {
//         token = await AsyncStorage.getItem('token');
//       } catch (error) {
//         console.warn('Failed to get token from AsyncStorage:', error);
//       }
//     }

//     if (token && config.headers) {
//       config.headers.Authorization = `Bearer ${token}`;
//     }

//     return config;
//   },
//   error => Promise.reject(error),
// );

// // Request logging
// api.interceptors.request.use(
//   request => {
//     console.log('🚀 Starting Request:', {
//       url: request.url,
//       method: request.method,
//       hasToken: !!request.headers?.Authorization,
//     });
//     return request;
//   },
//   error => {
//     console.error('❌ Request Error:', error);
//     return Promise.reject(error);
//   },
// );

// // Response interceptor
// api.interceptors.response.use(
//   response => {
//     console.log('✅ Response Success:', {
//       status: response.status,
//       url: response.config.url,
//     });
//     return response;
//   },
//   async error => {
//     console.error('❌ Response Error:', {
//       status: error.response?.status,
//       message: error.message,
//       url: error.config?.url,
//     });

//     if (error.response?.status === 401) {
//       console.warn('⚠️ Unauthorized - token expired or invalid');
//       store.dispatch(logoutUser() as any);
//     }

//     return Promise.reject(error);
//   },
// );

// // 🔹 Response interceptor → handle global 401
// api.interceptors.response.use(
//   response => response,
//   async error => {
//     if (error.response?.status === 401) {
//       console.warn('⚠️ Unauthorized - token expired');
//       store.dispatch(logoutUser() as any);
//     }
//     return Promise.reject(error);
//   },
// );
