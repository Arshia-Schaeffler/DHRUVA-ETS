import { useEffect, useState } from "react";
import Chart from "react-apexcharts";
import { RefreshCw, Users } from "lucide-react";
import axiosInstance from "../../components/common/AxiosInstance";

const COLORS = ["#00893D", "#6BA6E8", "#F0A52B", "#8E67D7", "#DF6C72", "#32A89A", "#87928C"];

const TeamDistribution = () => {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axiosInstance.get("/employee/dashboard/team-distribution");
        if (!res.data?.success || !Array.isArray(res.data.data)) throw new Error("Department data is unavailable.");
        if (active) setTeams(res.data.data.filter((item) => Number(item.count) > 0).map((item) => ({ team: item.team || "Other", count: Number(item.count) })));
      } catch (err) {
        if (active) setError(err.response?.data?.message || "Could not load team distribution.");
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    return () => { active = false; };
  }, [retry]);

  const total = teams.reduce((sum, item) => sum + item.count, 0);
  const options = {
    chart: { type: "donut", fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' },
    labels: teams.map((item) => item.team),
    colors: teams.map((_, index) => COLORS[index % COLORS.length]),
    legend: { show: false },
    dataLabels: { enabled: false },
    stroke: { width: 3, colors: ["#fff"] },
    plotOptions: {
      pie: {
        donut: {
          size: "72%",
          labels: {
            show: true,
            name: { show: true, color: "#78837D", fontSize: "12px", offsetY: 18 },
            value: { show: true, color: "#1A211E", fontSize: "25px", fontWeight: 700, offsetY: -10, formatter: (value) => Math.round(Number(value)).toLocaleString() },
            total: { show: true, showAlways: true, label: "Members", color: "#78837D", fontSize: "12px", formatter: () => total.toLocaleString() },
          },
        },
      },
    },
    tooltip: { y: { formatter: (value) => `${value} ${value === 1 ? "member" : "members"}` } },
    responsive: [{ breakpoint: 420, options: { chart: { height: 245 } } }],
  };

  if (loading) return <div className="flex h-[280px] items-center justify-center gap-2 text-sm text-[#78837D]"><RefreshCw size={17} className="animate-spin text-[#00893D]" /> Loading teams…</div>;
  if (error) return <div role="alert" className="flex h-[280px] flex-col items-center justify-center gap-2 text-center text-sm text-[#78837D]"><p>{error}</p><button type="button" onClick={() => setRetry((value) => value + 1)} className="font-semibold text-[#00893D] hover:underline">Try again</button></div>;
  if (!teams.length) return <div className="flex h-[280px] flex-col items-center justify-center gap-2 text-sm text-[#78837D]"><span className="rounded-full bg-[#E8F5ED] p-3 text-[#00893D]"><Users size={20} /></span><p>No department data yet</p></div>;

  return (
    <div>
      <Chart options={options} series={teams.map((item) => item.count)} type="donut" height={260} />
      <ul className="space-y-2.5 px-1 pb-3">
        {teams.map((item, index) => (
          <li key={`${item.team}-${index}`} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 text-[#56625C]"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} /><span className="truncate">{item.team}</span></span>
            <span className="shrink-0 font-semibold text-[#1A211E]">{item.count}<span className="ml-2 font-normal text-[#9AA49E]">{total ? Math.round((item.count / total) * 100) : 0}%</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default TeamDistribution;
