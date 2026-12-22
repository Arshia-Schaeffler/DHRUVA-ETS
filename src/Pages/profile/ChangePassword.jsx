import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole } from "lucide-react";
import axiosInstance from "../../components/common/AxiosInstance";

const INPUT_CLASS = "h-11 w-full rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#1A211E] outline-none transition placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";

const ChangePassword = () => {
  const navigate = useNavigate();
  const [values, setValues] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [visible, setVisible] = useState({ currentPassword: false, newPassword: false, confirmPassword: false });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const requirements = [
    { label: "At least 8 characters", met: values.newPassword.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(values.newPassword) },
    { label: "One number", met: /\d/.test(values.newPassword) },
    { label: "One special character", met: /[^A-Za-z0-9]/.test(values.newPassword) },
  ];
  const setField = (event) => { setValues((current) => ({ ...current, [event.target.name]: event.target.value })); setError(""); setSuccess(""); };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!values.currentPassword) { setError("Enter your current password."); return; }
    if (requirements.some((requirement) => !requirement.met)) { setError("Your new password doesn’t meet all the requirements."); return; }
    if (values.newPassword !== values.confirmPassword) { setError("The new passwords do not match."); return; }
    if (values.currentPassword === values.newPassword) { setError("Choose a new password you haven’t used for this account."); return; }

    setSaving(true);
    try {
      const response = await axiosInstance.put("/auth/change-password", { currentPassword: values.currentPassword, newPassword: values.newPassword });
      setSuccess(response.data?.message || "Your password was changed successfully.");
      setValues({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Your password couldn’t be changed. Check your current password and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-full bg-[#F4F6F5] px-4 py-5 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-2xl space-y-5">
        <button type="button" onClick={() => navigate("/profile")} className="inline-flex items-center gap-2 rounded-lg py-1 text-sm font-semibold text-[#64716A] transition hover:text-[#00893D]"><ArrowLeft size={17} /> Back to profile</button>
        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_8px_30px_rgba(26,33,30,0.06)]">
          <header className="border-b border-[#EDF0EE] bg-[#FAFCFB] px-5 py-5 sm:px-7"><p className="text-[11px] font-bold tracking-[0.15em] text-[#00893D]">ACCOUNT SECURITY</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E]">Change password</h1><p className="mt-1 text-sm text-[#78837D]">Choose a strong password to keep your account secure.</p></header>
          <form onSubmit={submit} noValidate className="space-y-4 p-5 sm:p-7">
            <PasswordField name="currentPassword" label="Current password" value={values.currentPassword} visible={visible.currentPassword} onChange={setField} onToggle={() => setVisible((current) => ({ ...current, currentPassword: !current.currentPassword }))} autoComplete="current-password" />
            <PasswordField name="newPassword" label="New password" value={values.newPassword} visible={visible.newPassword} onChange={setField} onToggle={() => setVisible((current) => ({ ...current, newPassword: !current.newPassword }))} autoComplete="new-password" />
            <PasswordField name="confirmPassword" label="Confirm new password" value={values.confirmPassword} visible={visible.confirmPassword} onChange={setField} onToggle={() => setVisible((current) => ({ ...current, confirmPassword: !current.confirmPassword }))} autoComplete="new-password" />

            <div className="rounded-xl border border-[#E8ECE9] bg-[#FBFCFB] p-4"><div className="mb-2 flex items-center gap-2"><LockKeyhole size={15} className="text-[#00893D]" /><p className="text-xs font-bold text-[#3D4942]">Password requirements</p></div><ul className="grid gap-2 sm:grid-cols-2">{requirements.map(({ label, met }) => <li key={label} className={`flex items-center gap-2 text-xs ${met ? "font-medium text-[#007A36]" : "text-[#7D8982]"}`}><span className={`flex h-4 w-4 items-center justify-center rounded-full ${met ? "bg-[#DFF2E5]" : "bg-[#EEF1EF]"}`}>{met ? <Check size={11} /> : <span className="h-1 w-1 rounded-full bg-current" />}</span>{label}</li>)}</ul></div>

            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800">{error}</p>}
            {success && <p role="status" className="rounded-xl border border-[#BFE2CB] bg-[#E8F5ED] px-3.5 py-3 text-sm font-medium text-[#007A36]">{success}</p>}
            <footer className="flex flex-col-reverse gap-2 border-t border-[#EDF0EE] pt-4 sm:flex-row sm:justify-end"><button type="button" disabled={saving} onClick={() => navigate("/profile")} className="h-10 rounded-xl border border-[#D6DDD9] px-4 text-sm font-semibold text-[#56625C] transition hover:bg-[#F4F6F5] disabled:opacity-50">Cancel</button><button type="submit" disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#00893D] px-5 text-sm font-semibold text-white transition hover:bg-[#006B30] disabled:cursor-not-allowed disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <KeyRound size={16} />}{saving ? "Updating…" : "Update password"}</button></footer>
          </form>
        </section>
      </div>
    </main>
  );
};

const PasswordField = ({ name, label, value, visible, onChange, onToggle, autoComplete }) => <div><label htmlFor={name} className="mb-1.5 block text-xs font-semibold text-[#56625C]">{label}</label><div className="relative"><input id={name} name={name} type={visible ? "text" : "password"} value={value} onChange={onChange} autoComplete={autoComplete} className={`${INPUT_CLASS} pr-11`} /><button type="button" onClick={onToggle} aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[#7D8982] hover:bg-[#EEF2F0] hover:text-[#344139]">{visible ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></div>;

export default ChangePassword;
