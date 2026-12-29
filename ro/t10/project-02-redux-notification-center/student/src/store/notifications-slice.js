import { createAsyncThunk, createEntityAdapter, createSlice } from "@reduxjs/toolkit";

const REFRESH_ERROR = "Notificările nu au putut fi reîmprospătate";
const MARK_ERROR = "Notificarea nu a putut fi marcată drept citită";
const idleMark = Object.freeze({ status: "idle", error: null });

export const notificationsAdapter = createEntityAdapter({
  sortComparer: (first, second) => second.createdAt.localeCompare(first.createdAt),
});

export const refreshNotifications = createAsyncThunk(
  "notifications/refresh",
  async (_, { extra, rejectWithValue }) => {
    try {
      return await extra.notificationsApi.list();
    } catch {
      return rejectWithValue(REFRESH_ERROR);
    }
  }
);

export const markNotificationRead = createAsyncThunk(
  "notifications/markRead",
  async (id, { extra, rejectWithValue }) => {
    try {
      return await extra.notificationsApi.markRead(id);
    } catch {
      return rejectWithValue(MARK_ERROR);
    }
  },
  {
    condition: (id, { getState }) => selectMarkStatus(getState(), id).status !== "loading",
  }
);

const initialState = notificationsAdapter.getInitialState({
  refreshStatus: "idle",
  refreshError: null,
  refreshRequestId: null,
  markById: {},
});

const notificationsSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    resetNotifications: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(refreshNotifications.pending, (state, action) => {
        state.refreshStatus = "loading";
        state.refreshError = null;
        state.refreshRequestId = action.meta.requestId;
      })
      .addCase(refreshNotifications.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.refreshRequestId) return;
        notificationsAdapter.setAll(state, action.payload);
        state.refreshStatus = "succeeded";
      })
      .addCase(refreshNotifications.rejected, (state, action) => {
        if (action.meta.requestId !== state.refreshRequestId) return;
        state.refreshStatus = "failed";
        state.refreshError = REFRESH_ERROR;
      })
      .addCase(markNotificationRead.pending, (state, action) => {
        state.markById[action.meta.arg] = { status: "loading", error: null };
      })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        notificationsAdapter.upsertOne(state, action.payload);
        state.markById[action.meta.arg] = { status: "succeeded", error: null };
      })
      .addCase(markNotificationRead.rejected, (state, action) => {
        state.markById[action.meta.arg] = { status: "failed", error: MARK_ERROR };
      });
  },
});

export const { resetNotifications } = notificationsSlice.actions;
export const notificationsReducer = notificationsSlice.reducer;

const adapterSelectors = notificationsAdapter.getSelectors((state) => state.notifications);

export const selectNotifications = adapterSelectors.selectAll;
export const selectNotificationById = (state, id) =>
  Object.hasOwn(state.notifications.entities, id) ? state.notifications.entities[id] : undefined;
export const selectUnreadCount = (state) => selectNotifications(state).filter((item) => !item.read).length;
export const selectRefreshStatus = (state) => state.notifications.refreshStatus;
export const selectRefreshError = (state) => state.notifications.refreshError;
export const selectMarkStatus = (state, id) =>
  Object.hasOwn(state.notifications.markById, id) ? state.notifications.markById[id] : idleMark;