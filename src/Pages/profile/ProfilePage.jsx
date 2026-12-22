import { useAuth } from "../../context/AuthContext";
import { createElement } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft, BriefcaseBusiness, CalendarDays, CheckCircle2, KeyRound,
  Mail, MapPin, Pencil, Phone, ShieldCheck, UserRound,
} from "lucide-react";

const API_ORIGIN = (import.meta.env.VITE_BASE_API_URL || "").replace(/\/api\/?$/, "");

const formatDate = (value) => {
  if (!value) return "Not provided";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
};

const ProfilePage = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) return <ProfileLoading />;
  if (!user) return <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-rose-200 bg-white p-8 text-center"><p className="font-semibold text-[#26312B]">We couldn’t load your profile.</p><p className="mt-1 text-sm text-[#78837D]">Please sign in again and try once more.</p><button type="button" onClick={() => navigate("/login")} className="mt-5 rounded-xl bg-[#00893D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#006B30]">Go to login</button></div>;

  const fullName = [user.FirstName, user.LastName].filter(Boolean).join(" ") || "Your profile";
  const initials = fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "U";
  const photo = user.Photo && /^https?:\/\//i.test(user.Photo) ? user.Photo : user.Photo ? `${API_ORIGIN}/uploads/${user.Photo}` : "";
  const details = [
    { label: "Work email", value: user.Email || "Not provided", icon: Mail },
    { label: "Phone number", value: user.Mobile || "Not provided", icon: Phone },
    { label: "Department", value: user.department || user.Department || "Not assigned", icon: MapPin },
    { label: "Designation", value: user.Designation || "Not provided", icon: BriefcaseBusiness },
    { label: "Employee ID", value: user.EmpId || user.EmpID || "Not provided", icon: UserRound },
    { label: "Joining date", value: formatDate(user.JoiningDate), icon: CalendarDays },
  ];

  return (
    <main className="min-h-full bg-[#F4F6F5] px-4 py-5 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-5xl space-y-5">
        <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 rounded-lg py-1 text-sm font-semibold text-[#64716A] transition hover:text-[#00893D]"><ArrowLeft size={17} /> Back</button>
        {location.state?.profileUpdated && <p role="status" className="rounded-xl border border-[#BFE2CB] bg-[#E8F5ED] px-4 py-3 text-sm font-medium text-[#007A36]">Your profile was updated successfully.</p>}

        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_8px_30px_rgba(26,33,30,0.06)]">
          <div className="relative overflow-hidden bg-[#17201C] px-5 pb-6 pt-7 sm:px-8 sm:pb-7"><div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-32 h-72 w-72 rounded-full border border-white/[0.07] shadow-[0_0_0_35px_rgba(255,255,255,0.025),0_0_0_70px_rgba(255,255,255,0.02)]" /><p className="relative text-[11px] font-bold tracking-[0.16em] text-[#75D597]">ACCOUNT PROFILE</p><p className="relative mt-1 text-sm text-white/65">Your personal and work information</p></div>

          <div className="relative px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="-mt-9 flex flex-col gap-4 sm:-mt-11 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex min-w-0 items-end gap-4">
                <span className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border-4 border-white bg-[#E8F3EC] text-xl font-bold text-[#00893D] shadow-md sm:h-24 sm:w-24">{initials}{photo && <img src={photo} alt="" onError={(event) => event.currentTarget.remove()} className="absolute inset-0 h-full w-full object-cover" />}</span>
                <div className="min-w-0 pb-1"><h1 className="truncate text-2xl font-bold tracking-tight text-[#1A211E] sm:text-3xl">{fullName}</h1><p className="mt-1 truncate text-sm font-medium text-[#68756E]">{user.Designation || "Team member"}{(user.department || user.Department) ? ` · ${user.department || user.Department}` : ""}</p></div>
              </div>
              <div className="flex flex-wrap gap-2 sm:pb-1"><button type="button" onClick={() => navigate("/profile/edit")} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#00893D] px-4 text-sm font-semibold text-white transition hover:bg-[#006B30]"><Pencil size={15} /> Edit profile</button><button type="button" onClick={() => navigate("/profile/change-password")} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-4 text-sm font-semibold text-[#526057] transition hover:border-[#B9DCC6] hover:bg-[#F8FAF9] hover:text-[#007A36]"><KeyRound size={15} /> Password</button></div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-2 border-b border-[#EDF0EE] pb-5"><span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F3EC] px-3 py-1.5 text-xs font-semibold text-[#007A36]"><ShieldCheck size={14} /> {user.Role || "Account"}</span><span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F6F5] px-3 py-1.5 text-xs font-semibold text-[#637068]"><CheckCircle2 size={14} /> {user.status || user.Status || "Account active"}</span></div>

            <div className="mt-5"><div className="mb-3"><h2 className="text-base font-bold text-[#1A211E]">Profile details</h2><p className="mt-0.5 text-sm text-[#78837D]">Information associated with your account.</p></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{details.map(({ label, value, icon }) => <DetailCard key={label} label={label} value={value} icon={icon} />)}</div></div>
          </div>
        </section>
      </div>
    </main>
  );
};

const DetailCard = ({ label, value, icon }) => <article className="flex min-w-0 items-start gap-3 rounded-xl border border-[#E8ECE9] bg-[#FBFCFB] p-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#00893D] ring-1 ring-[#E7ECE9]">{createElement(icon, { size: 16 })}</span><div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-[#87938B]">{label}</p><p className="mt-1 break-words text-sm font-semibold text-[#334139]">{value}</p></div></article>;

const ProfileLoading = () => <div className="mx-auto mt-6 max-w-5xl animate-pulse overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white"><div className="h-28 bg-[#17201C]" /><div className="p-6"><div className="h-16 w-16 rounded-2xl bg-[#E7EEE9]" /><div className="mt-4 h-6 w-56 rounded bg-[#EEF2F0]" /><div className="mt-6 grid gap-3 sm:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-20 rounded-xl bg-[#F3F6F4]" />)}</div></div></div>;

export default ProfilePage;
