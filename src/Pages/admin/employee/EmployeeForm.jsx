import { useEffect, useState } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import * as Yup from "yup";
import PropTypes from "prop-types";
import { BriefcaseBusiness, CalendarDays, Camera, Mail, Phone, UserRound, X } from "lucide-react";
import axiosInstance from "../../../components/common/AxiosInstance";

const EMPTY_EMPLOYEE = {
  EmpID: "",
  Name: "",
  LastName: "",
  Email: "",
  Mobile: "",
  Role: "User",
  Department: "",
  UserName: "",
  Designation: "",
  Status: "Active",
  JoiningDate: "",
  Photo: "",
};

const departmentOptions = ["Admin-HR", "Project-Automation", "IT", "Sales", "Design", "Project", "Other"];
const statusOptions = ["Active", "Idle", "Inactive"];
const API_ORIGIN = (import.meta.env.VITE_BASE_API_URL || "").replace(/\/api\/?$/, "");

const validationSchema = Yup.object({
  Name: Yup.string().trim().min(2, "Enter at least 2 characters").max(60, "Keep the name under 60 characters").required("First name is required"),
  LastName: Yup.string().trim().min(2, "Enter at least 2 characters").max(60, "Keep the name under 60 characters").required("Last name is required"),
  Email: Yup.string().trim().email("Enter a valid email address").required("Email is required"),
  Mobile: Yup.string().trim().matches(/^\+?[0-9\s()-]{7,20}$/, "Enter a valid phone number").required("Phone number is required"),
  Department: Yup.string().required("Choose a department"),
  UserName: Yup.string().trim().min(3, "Username must be at least 3 characters").max(40, "Keep the username under 40 characters").required("Username is required"),
  Designation: Yup.string().trim().required("Designation is required"),
  Status: Yup.string().oneOf(statusOptions).required("Choose a status"),
  JoiningDate: Yup.string().required("Joining date is required"),
});

const fieldClass = "h-11 w-full rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#1A211E] outline-none transition placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";

const FormField = ({ name, label, type = "text", placeholder, autoComplete }) => (
  <div className="min-w-0">
    <label htmlFor={name} className="mb-1.5 block text-xs font-semibold text-[#56625C]">{label}</label>
    <Field id={name} name={name} type={type} placeholder={placeholder} autoComplete={autoComplete} className={fieldClass} />
    <ErrorMessage name={name} component="p" className="mt-1 text-xs font-medium text-rose-600" />
  </div>
);

const SelectField = ({ name, label, options }) => (
  <div className="min-w-0">
    <label htmlFor={name} className="mb-1.5 block text-xs font-semibold text-[#56625C]">{label}</label>
    <Field as="select" id={name} name={name} className={fieldClass}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</Field>
    <ErrorMessage name={name} component="p" className="mt-1 text-xs font-medium text-rose-600" />
  </div>
);

// JSX component references are not counted by this project's base rule.
// eslint-disable-next-line no-unused-vars
const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex min-w-0 items-start gap-3 border-b border-[#EDF0EE] py-3 last:border-0">
    <span className="mt-0.5 text-[#00893D]"><Icon size={16} /></span>
    <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold uppercase tracking-wide text-[#87938B]">{label}</p><p className="mt-1 break-words text-sm font-medium text-[#27322C]">{value || "Not provided"}</p></div>
  </div>
);

const EmployeeForm = ({ initialValues, mode, onSuccess, onCancel }) => {
  const [photo, setPhoto] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const isView = mode === "view";
  const employee = { ...EMPTY_EMPLOYEE, ...(initialValues || {}) };
  const storedPhoto = employee.Photo && typeof employee.Photo === "string" ? `${API_ORIGIN}/uploads/${employee.Photo}` : employee.avatar || "";

  useEffect(() => {
    if (!photo) {
      setPreviewUrl(storedPhoto);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(photo);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photo, storedPhoto]);

  if (isView) {
    const fullName = `${employee.Name} ${employee.LastName}`.trim();
    return (
      <div>
        <div className="flex flex-col gap-4 rounded-2xl bg-[#F4F8F5] p-5 sm:flex-row sm:items-center">
          {previewUrl ? <img src={previewUrl} alt={fullName} className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-2 ring-white shadow-sm" /> : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#E1F1E6] text-lg font-bold text-[#00893D] ring-2 ring-white">{fullName.split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "E"}</span>}
          <div className="min-w-0 flex-1"><h3 className="text-xl font-bold text-[#1A211E]">{fullName || "Employee profile"}</h3><p className="mt-0.5 text-sm text-[#64716A]">{employee.Designation || "Employee"} · {employee.Department || "Unassigned"}</p><p className="mt-1 text-xs text-[#87938B]">Employee ID {employee.EmpID || "—"}</p></div>
          <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${String(employee.Status).toLowerCase() === "active" ? "bg-[#DDF3E4] text-[#007A36]" : String(employee.Status).toLowerCase() === "idle" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{employee.Status || "Unknown"}</span>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <section className="rounded-2xl border border-[#E8ECE9] bg-white px-4 py-2"><h4 className="pt-2 text-sm font-bold text-[#26312B]">Personal details</h4><InfoRow icon={Mail} label="Email" value={employee.Email} /><InfoRow icon={Phone} label="Phone" value={employee.Mobile} /><InfoRow icon={UserRound} label="Username" value={employee.UserName} /></section>
          <section className="rounded-2xl border border-[#E8ECE9] bg-white px-4 py-2"><h4 className="pt-2 text-sm font-bold text-[#26312B]">Work details</h4><InfoRow icon={BriefcaseBusiness} label="Department" value={employee.Department} /><InfoRow icon={BriefcaseBusiness} label="Designation" value={employee.Designation} /><InfoRow icon={CalendarDays} label="Joining date" value={employee.JoiningDate ? new Date(`${employee.JoiningDate}T00:00:00`).toLocaleDateString() : "Not provided"} /></section>
        </div>
        <div className="mt-5 flex justify-end"><button type="button" onClick={onCancel} className="h-10 rounded-xl border border-[#D6DDD9] px-4 text-sm font-semibold text-[#56625C] transition hover:bg-[#F4F6F5]">Close</button></div>
      </div>
    );
  }

  return (
    <Formik
      initialValues={{ ...EMPTY_EMPLOYEE, ...employee, Role: "User" }}
      validationSchema={validationSchema}
      enableReinitialize
      onSubmit={async (values, { setSubmitting }) => {
        setSubmitError("");
        const payload = {
          FirstName: values.Name.trim(),
          LastName: values.LastName.trim(),
          Email: values.Email.trim(),
          Mobile: values.Mobile.trim(),
          Role: "User",
          JoiningDate: values.JoiningDate,
          department: values.Department,
          status: values.Status,
          UserName: values.UserName.trim(),
          Designation: values.Designation.trim(),
        };
        try {
          let body = payload;
          if (photo) {
            body = new FormData();
            Object.entries(payload).forEach(([key, value]) => body.append(key, value));
            body.append("Photo", photo);
          }
          if (mode === "edit") await axiosInstance.put(`/employee/editUser/${values.EmpID}`, body);
          else await axiosInstance.post("/employee/addUser", body);
          onSuccess();
        } catch (error) {
          setSubmitError(error.response?.data?.message || "Employee couldn't be saved. Check the details and try again.");
        } finally {
          setSubmitting(false);
        }
      }}
    >
      {({ isSubmitting }) => (
        <Form noValidate>
          <div className="mb-5 flex items-center gap-4 rounded-2xl border border-[#E8ECE9] bg-[#FAFCFB] p-4">
            {previewUrl ? <img src={previewUrl} alt="Employee preview" className="h-14 w-14 rounded-xl object-cover ring-1 ring-[#D6DDD9]" /> : <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#00893D]"><UserRound size={23} /></span>}
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-[#26312B]">Profile photo</p><p className="mt-0.5 truncate text-xs text-[#87938B]">Optional · PNG, JPG or WebP up to 5 MB</p></div>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#D6DDD9] bg-white px-3 text-xs font-semibold text-[#526057] transition hover:border-[#B9DCC6] hover:text-[#00893D]"><Camera size={15} /> Upload<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const selected = event.target.files?.[0]; if (!selected) return; if (selected.size > 5 * 1024 * 1024) { setSubmitError("Choose an image smaller than 5 MB."); event.target.value = ""; return; } setSubmitError(""); setPhoto(selected); }} /></label>
            {photo && <button type="button" onClick={() => setPhoto(null)} aria-label="Remove selected photo" className="rounded-lg p-2 text-[#839088] hover:bg-rose-50 hover:text-rose-700"><X size={15} /></button>}
          </div>

          <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
            <FormField name="Name" label="First name" placeholder="Enter first name" autoComplete="given-name" />
            <FormField name="LastName" label="Last name" placeholder="Enter last name" autoComplete="family-name" />
            <FormField name="Email" label="Work email" type="email" placeholder="name@company.com" autoComplete="email" />
            <FormField name="Mobile" label="Phone number" type="tel" placeholder="+91 98765 43210" autoComplete="tel" />
            <FormField name="UserName" label="Username" placeholder="employee.username" autoComplete="username" />
            <FormField name="Designation" label="Designation" placeholder="e.g. Software Engineer" />
            <SelectField name="Department" label="Department" options={departmentOptions} />
            <SelectField name="Status" label="Account status" options={statusOptions} />
            <FormField name="JoiningDate" label="Joining date" type="date" />
            <div className="min-w-0"><label className="mb-1.5 block text-xs font-semibold text-[#56625C]">Role</label><div className="flex h-11 items-center gap-2 rounded-xl border border-[#E6EBE8] bg-[#F7F9F8] px-3 text-sm text-[#68756E]"><UserRound size={15} className="text-[#00893D]" /> Employee access</div><p className="mt-1 text-[11px] text-[#98A29C]">Role is assigned automatically for employee accounts.</p></div>
          </div>

          {submitError && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800">{submitError}</p>}
          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#EDF0EE] pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={onCancel} disabled={isSubmitting} className="h-10 rounded-xl border border-[#D6DDD9] px-4 text-sm font-semibold text-[#56625C] transition hover:bg-[#F4F6F5] disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#00893D] px-5 text-sm font-semibold text-white transition hover:bg-[#006B30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00893D] disabled:cursor-not-allowed disabled:opacity-65">{isSubmitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}{isSubmitting ? "Saving…" : mode === "edit" ? "Save changes" : "Add employee"}</button>
          </div>
        </Form>
      )}
    </Formik>
  );
};

FormField.propTypes = { name: PropTypes.string.isRequired, label: PropTypes.string.isRequired, type: PropTypes.string, placeholder: PropTypes.string, autoComplete: PropTypes.string };
SelectField.propTypes = { name: PropTypes.string.isRequired, label: PropTypes.string.isRequired, options: PropTypes.arrayOf(PropTypes.string).isRequired };
InfoRow.propTypes = { icon: PropTypes.elementType.isRequired, label: PropTypes.string.isRequired, value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]) };
EmployeeForm.propTypes = { initialValues: PropTypes.object, mode: PropTypes.string.isRequired, onSuccess: PropTypes.func.isRequired, onCancel: PropTypes.func.isRequired };

export default EmployeeForm;
