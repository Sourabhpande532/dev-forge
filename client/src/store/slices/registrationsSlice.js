import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance, { extractApiError } from "../../api/axiosInstance";

/**
 * Participant-only: Fetch all events the current participant registered for.
 */
export const fetchMyRegistrations = createAsyncThunk(
  "registrations/fetchMyRegistrations",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/registrations/my");
      return data.registrations;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Failed to load your registrations."));
    }
  }
);

/**
 * Participant-only: Register for an active event.
 */
export const registerForEvent = createAsyncThunk(
  "registrations/registerForEvent",
  async (eventId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(`/registrations/${eventId}`);
      return data.registration;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Could not complete registration."));
    }
  }
);

/**
 * Participant-only: Withdraw registration from an event.
 */
export const withdrawRegistration = createAsyncThunk(
  "registrations/withdrawRegistration",
  async (eventId, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/registrations/${eventId}`);
      return eventId;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Could not withdraw registration."));
    }
  }
);

/**
 * Organizer-only: Load attendees for an owned event.
 */
export const fetchEventAttendees = createAsyncThunk(
  "registrations/fetchEventAttendees",
  async (eventId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/registrations/event/${eventId}`);
      return data;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Failed to load event attendees."));
    }
  }
);

/**
 * Organizer-only: Accept or reject an attendee registration live without page reload.
 */
export const updateAttendeeStatus = createAsyncThunk(
  "registrations/updateAttendeeStatus",
  async ({ regId, status }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.patch(`/registrations/${regId}/status`, { status });
      return data.registration;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Failed to update attendee status."));
    }
  }
);

const initialState = {
  myRegistrations: [],
  activeEventId: null,
  activeEventTitle: "",
  activeAttendees: [],
  loading: false,
  actionLoading: false,
  attendeesLoading: false,
  updatingRegId: null,
  error: null,
};

const registrationsSlice = createSlice({
  name: "registrations",
  initialState,
  reducers: {
    clearRegistrationsState(state) {
      state.myRegistrations = [];
      state.activeAttendees = [];
      state.activeEventId = null;
      state.activeEventTitle = "";
      state.error = null;
    },
    clearRegistrationsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Participant: My Registrations
      .addCase(fetchMyRegistrations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyRegistrations.fulfilled, (state, action) => {
        state.loading = false;
        state.myRegistrations = action.payload;
      })
      .addCase(fetchMyRegistrations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Participant: Register
      .addCase(registerForEvent.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(registerForEvent.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.myRegistrations.unshift(action.payload);
      })
      .addCase(registerForEvent.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      // Participant: Withdraw
      .addCase(withdrawRegistration.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(withdrawRegistration.fulfilled, (state, action) => {
        state.actionLoading = false;
        const removedEventId = action.payload;
        state.myRegistrations = state.myRegistrations.filter((reg) => {
          const id = typeof reg.event === "string" ? reg.event : reg.event?._id;
          return id !== removedEventId;
        });
      })
      .addCase(withdrawRegistration.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      // Organizer: View Attendees
      .addCase(fetchEventAttendees.pending, (state) => {
        state.attendeesLoading = true;
        state.error = null;
      })
      .addCase(fetchEventAttendees.fulfilled, (state, action) => {
        state.attendeesLoading = false;
        state.activeEventId = action.payload.eventId;
        state.activeEventTitle = action.payload.eventTitle;
        state.activeAttendees = action.payload.attendees;
      })
      .addCase(fetchEventAttendees.rejected, (state, action) => {
        state.attendeesLoading = false;
        state.error = action.payload;
      })

      // Organizer: Accept / Reject live status update
      .addCase(updateAttendeeStatus.pending, (state, action) => {
        state.updatingRegId = action.meta.arg.regId;
        state.error = null;
      })
      .addCase(updateAttendeeStatus.fulfilled, (state, action) => {
        state.updatingRegId = null;
        const updatedReg = action.payload;
        state.activeAttendees = state.activeAttendees.map((item) =>
          item._id === updatedReg._id ? { ...item, status: updatedReg.status } : item
        );
      })
      .addCase(updateAttendeeStatus.rejected, (state, action) => {
        state.updatingRegId = null;
        state.error = action.payload;
      });
  },
});

export const { clearRegistrationsState, clearRegistrationsError } = registrationsSlice.actions;
export default registrationsSlice.reducer;
