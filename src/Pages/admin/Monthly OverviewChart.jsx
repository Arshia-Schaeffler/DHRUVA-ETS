import { useEffect, useState } from "react";
import Chart from "react-apexcharts";
import { RefreshCw } from "lucide-react";
import axiosInstance from "../../components/common/AxiosInstance";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const MonthlyOverviewChart = () => {
  const [year, setYear] = useState(new Date().getFullYear());
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axiosInstance.get("/empTimesheet/dashboard/monthly-overview", { params: { year } });
        if (!res.data?.success || !Array.isArray(res.data.data)) throw new Error("Monthly hours are unavailable.");
        const data = res.data.data;
        if (active) setSeries([
          { name: "Worked hours", data: MONTHS.map((month) => Number(data.find((item) => item.month === month)?.worked) || 0) },
          { name: "Approved hours", data: MONTHS.map((month) => Number(data.find((item) => item.month === month)?.billable) || 0) },
        ]);
      } catch (err) {
        if (active) setError(err.response?.data?.message || "Could not load monthly hours.");
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    return () => { active = false; };
  }, [year, retry]);

  const options = {
    chart: { type: "bar", toolbar: { show: false }, fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif', animations: { enabled: true, speed: 350 } },
    colors: ["#00893D", "#6BA6E8"],
    plotOptions: { bar: { borderRadius: 5, columnWidth: "48%" } },
    dataLabels: { enabled: false },
    stroke: { show: true, width: 3, colors: ["transparent"] },
    xaxis: { categories: MONTHS, labels: { style: { colors: "#78837D" } }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { min: 0, forceNiceScale: true, labels: { style: { colors: "#78837D" }, formatter: (value) => `${Number(value).toFixed(0)}h` } },
    grid: { borderColor: "#EDF0EE", strokeDashArray: 4, padding: { left: 8, right: 8 } },
    legend: { position: "top", horizontalAlign: "left", fontSize: "13px", markers: { radius: 8 }, itemMargin: { horizontal: 12 } },
    tooltip: { y: { formatter: (value) => `${value} hours` } },
    noData: { text: "No timesheet data for this year", style: { color: "#78837D", fontSize: "14px" } },
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs text-[#78837D]">Hours recorded in {year}</p>
        <label className="flex items-center gap-2 text-xs font-medium text-[#56625C]">
          Year
          <select aria-label="Chart year" value={year} onChange={(event) => setYear(Number(event.target.value))} className="rounded-lg border border-[#D6DDD9] bg-white px-2.5 py-1.5 text-sm text-[#1A211E] outline-none focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15">
            {Array.from({ length: 6 }, (_, index) => new Date().getFullYear() - index).map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      </div>
      {loading ? <div className="flex h-[300px] items-center justify-center gap-2 text-sm text-[#78837D]"><RefreshCw size={17} className="animate-spin text-[#00893D]" /> Loading hours…</div>
        : error ? <div role="alert" className="flex h-[300px] flex-col items-center justify-center gap-2 text-center text-sm text-[#78837D]"><p>{error}</p><button type="button" onClick={() => setRetry((value) => value + 1)} className="font-semibold text-[#00893D] hover:underline">Retry</button></div>
          : <Chart options={options} series={series} type="bar" height={300} />}
    </div>
  );
};

export default MonthlyOverviewChart;
