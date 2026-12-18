import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import eventsReducer from "./slices/eventsSlice";
import registrationsReducer from "./slices/registrationsSlice";

/**
 * Central Redux Toolkit Store
 *
 * Interview Tip:
 * Redux Toolkit (`configureStore` + `createSlice`) separates domain state into
 * three predictable slices (`auth`, `events`, `registrations`) with automatic
 * Immer immutability and loading/error tracking per async thunk.
 */
const store = configureStore({
  reducer: {
    auth: authReducer,
    events: eventsReducer,
    registrations: registrationsReducer,
  },
});

export default store;
