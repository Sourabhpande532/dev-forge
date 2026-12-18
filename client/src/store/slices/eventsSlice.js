import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance, { extractApiError } from "../../api/axiosInstance";

/**
 * Fetch filtered & sorted events for `/events` discovery page.
 */
export const fetchEvents = createAsyncThunk(
  "events/fetchEvents",
  async (params = {}, { rejectWithValue }) => {
    try {
      const cleanParams = {};
      if (params.search?.trim()) cleanParams.search = params.search.trim();
      if (params.category) cleanParams.category = params.category;
      if (params.mode) cleanParams.mode = params.mode;
      if (params.maxFee !== undefined && params.maxFee !== "") {
        cleanParams.maxFee = params.maxFee;
      }
      if (params.sort) cleanParams.sort = params.sort;

      const { data } = await axiosInstance.get("/events", { params: cleanParams });
      return data;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Failed to load events."));
    }
  }
);

/**
 * Fetch featured/latest events for Landing page (`/`).
 */
export const fetchFeaturedEvents = createAsyncThunk(
  "events/fetchFeaturedEvents",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/events", { params: { sort: "latest" } });
      return data.events;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Failed to load featured events."));
    }
  }
);

/**
 * Fetch full details for a single event (`/events/:id`).
 */
export const fetchEventById = createAsyncThunk(
  "events/fetchEventById",
  async (eventId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/events/${eventId}`);
      return data.event;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Failed to load event details."));
    }
  }
);

/**
 * Organizer-only: Fetch the organizer's own events + registration statistics.
 */
export const fetchMyEvents = createAsyncThunk(
  "events/fetchMyEvents",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/events/my");
      return data;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Failed to load your organized events."));
    }
  }
);

/**
 * Organizer-only: Publish a new event.
 */
export const createNewEvent = createAsyncThunk(
  "events/createNewEvent",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/events", payload);
      return data.event;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Failed to create event."));
    }
  }
);

/**
 * Organizer-only (owner check enforced on server): Update or archive an event.
 */
export const updateExistingEvent = createAsyncThunk(
  "events/updateExistingEvent",
  async ({ eventId, updates }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.patch(`/events/${eventId}`, updates);
      return data.event;
    } catch (error) {
      return rejectWithValue(extractApiError(error, "Failed to update event."));
    }
  }
);

const initialState = {
  items: [],
  total: 0,
  featuredItems: [],
  selectedEvent: null,
  myEvents: [],
  summary: { activeEvents: 0, archivedEvents: 0, totalRegistrations: 0 },
  loading: false,
  featuredLoading: false,
  detailLoading: false,
  myEventsLoading: false,
  submitting: false,
  error: null,
  detailError: null,
};

const eventsSlice = createSlice({
  name: "events",
  initialState,
  reducers: {
    clearSelectedEvent(state) {
      state.selectedEvent = null;
      state.detailError = null;
    },
    clearEventsError(state) {
      state.error = null;
      state.detailError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Discovery List
      .addCase(fetchEvents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEvents.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.events;
        state.total = action.payload.total;
      })
      .addCase(fetchEvents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Featured Events
      .addCase(fetchFeaturedEvents.pending, (state) => {
        state.featuredLoading = true;
      })
      .addCase(fetchFeaturedEvents.fulfilled, (state, action) => {
        state.featuredLoading = false;
        state.featuredItems = action.payload;
      })
      .addCase(fetchFeaturedEvents.rejected, (state, action) => {
        state.featuredLoading = false;
        state.error = action.payload;
      })

      // Single Event Detail
      .addCase(fetchEventById.pending, (state) => {
        state.detailLoading = true;
        state.detailError = null;
      })
      .addCase(fetchEventById.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selectedEvent = action.payload;
      })
      .addCase(fetchEventById.rejected, (state, action) => {
        state.detailLoading = false;
        state.detailError = action.payload;
      })

      // Organizer Events
      .addCase(fetchMyEvents.pending, (state) => {
        state.myEventsLoading = true;
        state.error = null;
      })
      .addCase(fetchMyEvents.fulfilled, (state, action) => {
        state.myEventsLoading = false;
        state.myEvents = action.payload.events;
        state.summary = action.payload.summary;
      })
      .addCase(fetchMyEvents.rejected, (state, action) => {
        state.myEventsLoading = false;
        state.error = action.payload;
      })

      // Create Event
      .addCase(createNewEvent.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createNewEvent.fulfilled, (state, action) => {
        state.submitting = false;
        state.myEvents.unshift({ ...action.payload, registrationCount: 0 });
      })
      .addCase(createNewEvent.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      })

      // Update / Archive Event
      .addCase(updateExistingEvent.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(updateExistingEvent.fulfilled, (state, action) => {
        state.submitting = false;
        const updated = action.payload;
        state.selectedEvent = updated;

        state.myEvents = state.myEvents.map((ev) =>
          ev._id === updated._id ? { ...ev, ...updated } : ev
        );
        // Recompute activeEvents summary count immediately when status toggles
        state.summary.activeEvents = state.myEvents.filter((ev) => ev.status === "active").length;
        state.summary.archivedEvents = state.myEvents.filter(
          (ev) => ev.status === "archived"
        ).length;
      })
      .addCase(updateExistingEvent.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      });
  },
});

export const { clearSelectedEvent, clearEventsError } = eventsSlice.actions;
export default eventsSlice.reducer;
