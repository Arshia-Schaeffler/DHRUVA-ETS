import { useCallback, useEffect, useState } from "react";
import axiosInstance from "../components/common/AxiosInstance";

const ENDPOINTS = {
  checkIn: "/empTimesheet/attendance/check-in",
  checkOut: "/empTimesheet/attendance/check-out",
  startBreak: "/empTimesheet/attendance/break/start",
  endBreak: "/empTimesheet/attendance/break/end",
};

export default function useAttendance(enabled = true) {
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!enabled) return;
    try {
      const response = await axiosInstance.get("/empTimesheet/attendance/today");
      setAttendance(response.data?.attendance || null);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Attendance could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return undefined;
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => window.clearInterval(timer);
  }, [enabled, refresh]);

  const perform = useCallback(async (action) => {
    const endpoint = ENDPOINTS[action];
    if (!endpoint) throw new Error("Unknown attendance action.");
    setSaving(true);
    setError("");
    try {
      const response = await axiosInstance.post(endpoint);
      setAttendance(response.data?.attendance || null);
      return response.data;
    } catch (requestError) {
      const message = requestError.response?.data?.message || "Attendance could not be updated.";
      setError(message);
      throw new Error(message);
    } finally {
      setSaving(false);
    }
  }, []);

  return { attendance, loading, saving, error, refresh, perform };
}
