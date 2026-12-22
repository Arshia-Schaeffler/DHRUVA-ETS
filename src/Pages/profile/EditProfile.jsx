import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, BriefcaseBusiness, CheckCircle2, LoaderCircle, Mail, Phone, Save, UserRound } from "lucide-react";
import axiosInstance from "../../components/common/AxiosInstance";

const INPUT_CLASS = "h-11 w-full rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#1A211E] outline-none transition placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";

const EditProfile = () => {
  const { auth, user, loading, updateUser } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ FirstName: "", LastName: "", Email: "", Mobile: "" });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setValues({ FirstName: user.FirstName || "", LastName: user.LastName || "", Email: user.Email || "", Mobile: user.Mobile || "" });
  }, [user]);

  const setField = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (values.FirstName.trim().length < 2) nextErrors.FirstName = "Enter a first name with at least 2 characters.";
    if (values.LastName.trim().length < 2) nextErrors.LastName = "Enter a last name with at least 2 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.Email.trim())) nextErrors.Email = "Enter a valid email address.";
    if (!/^\+?[0-9\s()-]{7,20}$/.test(values.Mobile.trim())) nextErrors.Mobile = "Enter a valid phone number.";
    setErrors(nextErrors);
    setSubmitError("");
    if (Object.keys(nextErrors).length) return;
    const employeeId = auth?.empId || user?.EmpId;
    if (!employeeId) { setSubmitError("Your account ID is missing. Please sign in again."); return; }

    const payload = {
      FirstName: values.FirstName.trim(),
      LastName: values.LastName.trim(),
      Email: values.Email.trim(),
      Mobile: values.Mobile.trim(),
      Role: user.Role || auth.role,
      JoiningDate: user.JoiningDate || null,
      UserName: user.UserName || "",
      Designation: user.Designation || "",
      department: user.department || user.Department || "",
      status: user.status || user.Status || "Active",
      Photo: user.Photo || "",
    };

    setSaving(true);
    try {
      const response = await axiosInstance.put(`/employee/editUser/${employeeId}`, payload);
      updateUser(response.data?.data || payload);
      navigate("/profile", { replace: true, state: { profileUpdated: true } });
    } catch (error) {
      setSubmitError(error.response?.data?.message || "Your profile couldn’t be updated. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="mx-auto mt-8 h-80 max-w-3xl animate-pulse rounded-2xl bg-white" />;
  if (!user) return <ProfileUnavailable onBack={() => navigate("/login")} />;

  return (
    <main className="min-h-full bg-[#F4F6F5] px-4 py-5 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-3xl space-y-5">
        <button type="button" onClick={() => navigate("/profile")} className="inline-flex items-center gap-2 rounded-lg py-1 text-sm font-semibold text-[#64716A] transition hover:text-[#00893D]"><ArrowLeft size={17} /> Back to profile</button>
        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_8px_30px_rgba(26,33,30,0.06)]">
          <header className="border-b border-[#EDF0EE] bg-[#FAFCFB] px-5 py-5 sm:px-7"><p className="text-[11px] font-bold tracking-[0.15em] text-[#00893D]">ACCOUNT SETTINGS</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E]">Edit profile</h1><p className="mt-1 text-sm text-[#78837D]">Update the contact information your colleagues use.</p></header>
          <form onSubmit={submit} noValidate className="p-5 sm:p-7">
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-[#E7ECE9] bg-[#FBFCFB] p-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3EC] text-[#00893D]"><UserRound size={18} /></span><div><p className="text-sm font-semibold text-[#26312B]">Personal details</p><p className="mt-0.5 text-xs text-[#87938B]">Name, email and phone number</p></div></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField name="FirstName" label="First name" value={values.FirstName} onChange={setField} error={errors.FirstName} autoComplete="given-name" />
              <FormField name="LastName" label="Last name" value={values.LastName} onChange={setField} error={errors.LastName} autoComplete="family-name" />
              <FormField name="Email" label="Work email" type="email" value={values.Email} onChange={setField} error={errors.Email} icon={Mail} autoComplete="email" />
              <FormField name="Mobile" label="Phone number" type="tel" value={values.Mobile} onChange={setField} error={errors.Mobile} icon={Phone} autoComplete="tel" />
            </div>
            <div className="mt-5 grid gap-3 rounded-xl border border-[#E8ECE9] bg-[#FBFCFB] p-4 sm:grid-cols-2"><ReadOnly label="Designation" value={user.Designation || "Not provided"} /><ReadOnly label="Department" value={user.department || user.Department || "Not assigned"} /></div>
            {submitError && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800">{submitError}</p>}
            <footer className="mt-6 flex flex-col-reverse gap-2 border-t border-[#EDF0EE] pt-4 sm:flex-row sm:justify-end"><button type="button" disabled={saving} onClick={() => navigate("/profile")} className="h-10 rounded-xl border border-[#D6DDD9] px-4 text-sm font-semibold text-[#56625C] transition hover:bg-[#F4F6F5] disabled:opacity-50">Cancel</button><button type="submit" disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#00893D] px-5 text-sm font-semibold text-white transition hover:bg-[#006B30] disabled:cursor-not-allowed disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}{saving ? "Saving…" : "Save changes"}</button></footer>
          </form>
        </section>
      </div>
    </main>
  );
};

const FormField = ({ name, label, value, onChange, error, type = "text", icon: Icon, autoComplete }) => <div><label htmlFor={name} className="mb-1.5 block text-xs font-semibold text-[#56625C]">{label}</label><div className="relative">{Icon && <Icon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" />}<input id={name} name={name} type={type} value={value} onChange={onChange} autoComplete={autoComplete} aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-error` : undefined} className={`${INPUT_CLASS} ${Icon ? "pl-9" : ""} ${error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15" : ""}`} />{error && <p id={`${name}-error`} className="mt-1 text-xs font-medium text-rose-600">{error}</p>}</div></div>;

const ReadOnly = ({ label, value }) => <div className="flex items-center gap-2"><BriefcaseBusiness size={15} className="text-[#00893D]" /><div><p className="text-[10px] font-bold uppercase tracking-wide text-[#87938B]">{label}</p><p className="mt-0.5 text-sm font-semibold text-[#344139]">{value}</p></div></div>;
const ProfileUnavailable = ({ onBack }) => <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-rose-200 bg-white p-8 text-center"><p className="font-semibold text-[#26312B]">Your profile isn’t available.</p><button type="button" onClick={onBack} className="mt-4 rounded-xl bg-[#00893D] px-4 py-2 text-sm font-semibold text-white">Go to login</button></div>;

export default EditProfile;
