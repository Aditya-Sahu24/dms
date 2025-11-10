import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../../utils/Url';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UserDetail {
  useR_ID: string;
  suR_NAME: string;
  firsT_NAME: string;
  email: string;
  departmentId?: number;
  department_Name?: string | null;
}

interface AuthState {
  isLoading: boolean;
  isInitialLoading: boolean;
  isAuthenticated: boolean;
  error: string;
  user: UserDetail | null;
  token: string | null;
}

const initialState: AuthState = {
  isLoading: false,
  isInitialLoading: true,
  isAuthenticated: false,
  error: '',
  user: null,
  token: null,
};

// 🔹 Login API call
export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (
    payload: { userId: string; password: string },
    thunkAPI,
  ): Promise<any> => {
    try {
      const response = await api.post('USER/USERLOGIN', {
        useR_ID: payload.userId,
        password: payload.password,
      });

      if (response.data.isSuccess) {
        const loginData = response.data.data[0];
        const token = loginData.token;
        const user = loginData.userdetail[0];

        // Persist token + user
        await AsyncStorage.setItem('token', token);
        await AsyncStorage.setItem('user', JSON.stringify(user));

        return { token, user };
      } else {
        return thunkAPI.rejectWithValue(response.data.mesg);
      }
    } catch (error: any) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.mesg || 'Network error',
      );
    }
  },
);

// 🔹 Load token + user from AsyncStorage
export const loadAuth = createAsyncThunk('auth/loadAuth', async () => {
  const token = await AsyncStorage.getItem('token');
  const user = await AsyncStorage.getItem('user');

  return {
    token,
    user: user ? JSON.parse(user) : null,
  };
});

// 🔹 Logout API call
export const logoutUser = createAsyncThunk(
  'auth/logoutUser',
  async (_, thunkAPI) => {
    try {
      const state: any = thunkAPI.getState();
      const userId = state.auth.user?.useR_ID;

      if (userId) {
        await api.post(`USER/USERLOGOUT?userId=${userId}`);
      }

      // Clear AsyncStorage
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');

      return true;
    } catch (error) {
      console.error('Logout API error:', error);
      // still clear session
      await AsyncStorage.clear();
      return true;
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: state => {
      state.error = '';
    },
  },
  extraReducers: builder => {
    // login
    builder
      .addCase(loginUser.pending, state => {
        state.isLoading = true;
        state.error = '';
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isInitialLoading = false;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.isInitialLoading = false;
      });

    // load persisted
    builder
      .addCase(loadAuth.pending, state => {
        state.isInitialLoading = true;
      })
      .addCase(loadAuth.fulfilled, (state, action) => {
        state.isInitialLoading = false;
        if (action.payload.token) {
          state.token = action.payload.token;
          state.user = action.payload.user;
          state.isAuthenticated = true;
        }
      })
      .addCase(loadAuth.rejected, state => {
        state.isInitialLoading = false;
      });

    // logout
    builder.addCase(logoutUser.fulfilled, state => {
      state.isAuthenticated = false;
      state.user = null;
      state.token = null;
      state.error = '';
      state.isInitialLoading = false;
    });
  },
});

export const { clearError } = authSlice.actions;
export default authSlice.reducer;
