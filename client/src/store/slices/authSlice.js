import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance, {
  clearStoredToken,
  extractApiError,
  getStoredToken,
  setStoredToken,
} from "../../api/axiosInstance";

/**
 * Authenticate an existing Participant or Organizer.
 */
export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async ({ email, password, rememberMe = true }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/auth/login", { email, password });
      setStoredToken(data.token, rememberMe);
      return data;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Invalid email or password."));
    }
  }
);

/**
 * Register a new Participant or Organizer account.
 */
export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async ({ name, email, password, role, organization, rememberMe = true }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/auth/register", {
        name,
        email,
        password,
        role,
        organization,
      });
      setStoredToken(data.token, rememberMe);
      return data;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Registration failed."));
    }
  }
);

/**
 * Re-hydrate the signed-in user session on page refresh (`F5`) using the stored JWT.
 */
export const fetchCurrentUser = createAsyncThunk(
  "auth/fetchCurrentUser",
  async (_, { rejectWithValue }) => {
    try {
      const token = getStoredToken();
      if (!token) {
        return { user: null, token: null };
      }
      const { data } = await axiosInstance.get("/auth/me");
      return { user: data.user, token };
    } catch (error) {
      clearStoredToken();
      return rejectWithValue(extractApiError(error, "Session expired."));
    }
  }
);

/**
 * Participant-only: Toggle an event in `User.bookmarks` and sync populated bookmarks.
 */
export const toggleEventBookmark = createAsyncThunk(
  "auth/toggleEventBookmark",
  async (eventId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(`/bookmarks/${eventId}`);
      return data;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Unable to update bookmark."));
    }
  }
);

/**
 * Participant-only: Fetch full populated Event objects for the Dashboard Bookmarks tab.
 */
export const fetchMyBookmarks = createAsyncThunk(
  "auth/fetchMyBookmarks",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/bookmarks");
      return data;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Unable to load bookmarks."));
    }
  }
);

const initialState = {
  user: null,
  token: getStoredToken(),
  initialized: !getStoredToken(),
  loading: false,
  bookmarkLoading: false,
  bookmarkedEvents: [],
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logoutUser(state) {
      clearStoredToken();
      state.user = null;
      state.token = null;
      state.bookmarkedEvents = [];
      state.error = null;
      state.initialized = true;
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.initialized = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Register
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.initialized = true;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Session Hydration (`/api/auth/me`)
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.initialized = true;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        state.initialized = true;
      })

      // Bookmarks Sync
      .addCase(toggleEventBookmark.pending, (state) => {
        state.bookmarkLoading = true;
      })
      .addCase(toggleEventBookmark.fulfilled, (state, action) => {
        state.bookmarkLoading = false;
        if (state.user) {
          state.user.bookmarks = action.payload.bookmarkIds;
        }
        state.bookmarkedEvents = action.payload.bookmarks;
      })
      .addCase(toggleEventBookmark.rejected, (state) => {
        state.bookmarkLoading = false;
      })
      .addCase(fetchMyBookmarks.pending, (state) => {
        state.bookmarkLoading = true;
      })
      .addCase(fetchMyBookmarks.fulfilled, (state, action) => {
        state.bookmarkLoading = false;
        state.bookmarkedEvents = action.payload.bookmarks;
        if (state.user) {
          state.user.bookmarks = action.payload.bookmarkIds;
        }
      })
      .addCase(fetchMyBookmarks.rejected, (state) => {
        state.bookmarkLoading = false;
      });
  },
});

export const { logoutUser, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
