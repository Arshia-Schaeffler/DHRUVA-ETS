import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
  UsersIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/solid";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import DataTable from "../../../components/common/DataTable";
import StatCard from "../../../components/common/StatCard";
import { teamColumns } from "./TeamColumns";
import axiosInstance from "../../../components/common/AxiosInstance";

/* ---------- helpers ---------- */

// "on leave" / "ON_LEAVE" / "On Leave" -> "On Leave"; "idle" -> "Idle"
const normalizeStatus = (s = "") => {
  const k = String(s).trim().toLowerCase().replace(/[\s_-]+/g, " ");
  if (k === "active") return "Active";
  if (k === "idle") return "Idle";
  if (k === "on leave" || k === "leave") return "On Leave";
  return s ? String(s) : "Idle";
};

// Backends often send snake_case / PascalCase / nested objects. Normalise once, here,
// so the table's collapsible row never shows "—" because of a key mismatch.
const pick = (obj, keys, fallback = "") => {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return fallback;
};

const toText = (v) => {
  if (Array.isArray(v)) return v.map(toText).filter(Boolean).join(", ");
  if (v && typeof v === "object") return v.name || v.title || v.label || "";
  return v ?? "";
};

const normalizeEmployee = (e, i) => ({
  ...e,
  id: pick(e, ["id", "_id", "employeeId", "employee_id"], i),
  status: normalizeStatus(pick(e, ["status", "Status"])),
  designation: pick(e, ["designation", "Designation", "role"]),
  address: toText(pick(e, ["address", "Address", "location"])),
  experience: toText(pick(e, ["experience", "Experience", "yearsOfExperience", "years_of_experience"])),
  skills: toText(pick(e, ["skills", "Skills", "skillSet", "skill_set"])),
  projectName: toText(
    pick(e, ["projectName", "project_name", "project", "projects", "currentProject"])
  ),
});

const pct = (n, total) =>
  total ? `${Math.round((n / total) * 100)}% of team` : "No members yet";

// "it" -> "IT", "sales" -> "Sales"
const formatTeamName = (team) =>
  !team ? "" : team.length <= 3 ? team.toUpperCase() : team[0].toUpperCase() + team.slice(1);

/* ---------- page ---------- */

const TeamPage = () => {
  const { team } = useParams(); // sales / it / project / design / other
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const controllerRef = useRef(null);

  const teamName = formatTeamName(team);

  const fetchTeam = useCallback(async () => {
    // cancel any in-flight request (fast sidebar switching / double refresh)
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    setError("");
    try {
      const res = await axiosInstance.get(`/employee/teams/${team}`, {
        signal: controller.signal,
      });
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setEmployees(list.map(normalizeEmployee));
      setUpdatedAt(new Date());
    } catch (err) {
      if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") return;
      console.error("Failed to fetch team", err);
      setError(
        err?.response?.data?.message ||
          `Couldn't load the ${teamName || "team"} members. Check your connection and try again.`
      );
    } finally {
      if (controllerRef.current === controller) setLoading(false);
    }
  }, [team, teamName]);

  useEffect(() => {
    setEmployees([]); // don't show the previous team's people while the next team loads
    fetchTeam();
    return () => controllerRef.current?.abort();
  }, [fetchTeam]);

  useEffect(() => {
    document.title = `${teamName} team · Schaeffler Admin`;
  }, [teamName]);

  const stats = useMemo(() => {
    const total = employees.length;
    const count = (s) => employees.filter((e) => e.status === s).length;
    return { total, active: count("Active"), idle: count("Idle"), leave: count("On Leave") };
  }, [employees]);

  const filterMeta = useMemo(
    () => ({
      status: {
        type: "select",
        label: "Status",
        options: [
          { label: "Active", value: "Active" },
          { label: "Idle", value: "Idle" },
          { label: "On Leave", value: "On Leave" },
        ],
      },
      designation: { label: "Designation", placeholder: "Search designation" },
    }),
    []
  );

  const handleAddMember = useCallback(() => {
    // TODO: open <AddMemberModal team={team} onSaved={fetchTeam} />
    console.log("Add member to", team);
  }, [team]);

  return (
    <div className="space-y-5">
      {/* Header: inline so it never depends on PageHeader's prop shape */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
            {teamName} team
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage and monitor your team members
          </p>
        </div>

        <div className="flex items-center gap-3">
          {updatedAt && (
            <span className="hidden text-xs text-gray-500 sm:block dark:text-gray-400">
              Updated{" "}
              {updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <button
            type="button"
            onClick={fetchTeam}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <ArrowPathIcon className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Error banner with retry */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
        >
          <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="flex-1">{error}</div>
          <button
            type="button"
            onClick={fetchTeam}
            className="font-medium underline underline-offset-2 hover:no-underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total members" value={stats.total} accent="blue" icon={<UsersIcon className="h-5 w-5" />} hint="In this team" />
        <StatCard title="Active" value={stats.active} accent="green" icon={<CheckCircleIcon className="h-5 w-5" />} hint={pct(stats.active, stats.total)} />
        <StatCard title="Idle" value={stats.idle} accent="yellow" icon={<ClockIcon className="h-5 w-5" />} hint={pct(stats.idle, stats.total)} />
        <StatCard title="On leave" value={stats.leave} accent="red" icon={<XCircleIcon className="h-5 w-5" />} hint={pct(stats.leave, stats.total)} />
      </div>

      {/* Table */}
      <DataTable
        data={employees}
        columns={teamColumns}
        loading={loading}
        keyField="id"
        addLabel="Add member"
        searchPlaceholder="Search members"
        emptyMessage={
          error ? "Members couldn't be loaded." : `No members in the ${teamName} team yet.`
        }
        filterFields={["status", "designation"]}
        filterMeta={filterMeta}
        collapsibleFields={["address", "experience", "skills", "projectName"]}
        onAddClick={handleAddMember}
      />
    </div>
  );
};

export default TeamPage;
