import { createElement, useState } from "react";
import PropTypes from "prop-types";
import { Building2, Mail, MapPin, Phone, UserRound, X } from "lucide-react";
import axiosInstance from "../../../components/common/AxiosInstance";

const EMPTY_FORM = { customername: "", email: "", contact: "", address: "" };
const INPUT_CLASS = "h-11 w-full rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#1A211E] outline-none transition placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";

const validate = (values) => {
  const errors = {};
  if (!values.customername.trim()) errors.customername = "Customer name is required.";
  else if (values.customername.trim().length > 120) errors.customername = "Customer name must be 120 characters or fewer.";

  if (!values.email.trim()) errors.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Enter a valid email address.";
  else if (values.email.trim().length > 250) errors.email = "Email must be 250 characters or fewer.";

  const digits = values.contact.replace(/\D/g, "");
  if (!digits) errors.contact = "Phone number is required.";
  else if (digits.length < 7 || digits.length > 18) errors.contact = "Enter a phone number with 7 to 18 digits.";

  if (!values.address.trim()) errors.address = "Address is required.";
  else if (values.address.trim().length > 255) errors.address = "Address must be 255 characters or fewer.";
  return errors;
};

const CustomerFormModal = ({ onClose, onSave, editData }) => {
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    ...(editData || {}),
    customername: String(editData?.customername ?? ""),
    email: String(editData?.email ?? ""),
    contact: String(editData?.contact ?? ""),
    address: String(editData?.address ?? ""),
  }));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setSubmitError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    setSaving(true);
    setSubmitError("");
    const payload = {
      customername: form.customername.trim(),
      email: form.email.trim(),
      // The current customer table stores contact as BIGINT.
      contact: form.contact.replace(/\D/g, ""),
      address: form.address.trim(),
    };
    try {
      if (editData?.customer_id) {
        await axiosInstance.put(`/customer/updatedCustomerDetails?customer_id=${encodeURIComponent(editData.customer_id)}`, payload);
      } else {
        await axiosInstance.post("/customer/create-customerDetails", payload);
      }
      onSave();
    } catch (error) {
      setSubmitError(error.response?.data?.message || error.response?.data?.error || "Customer couldn't be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, iconComponent, props = {}) => (
    <label className="block" htmlFor={name}>
      <span className="mb-1.5 block text-xs font-semibold text-[#56625C]">{label}</span>
      <span className="relative block">{createElement(iconComponent, { size: 16, className: "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" })}<input id={name} name={name} value={form[name]} onChange={handleChange} className={`${INPUT_CLASS} pl-9 ${errors[name] ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15" : ""}`} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${name}-error` : undefined} {...props} /></span>
      {errors[name] && <span id={`${name}-error`} className="mt-1 block text-xs font-medium text-rose-600">{errors[name]}</span>}
    </label>
  );

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#101915]/50 p-3 backdrop-blur-[3px] sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="customer-form-title" className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/60 bg-white shadow-[0_24px_80px_rgba(12,25,17,0.28)]">
        <header className="flex items-center justify-between border-b border-[#E8ECE9] bg-[#FBFCFB] px-5 py-4 sm:px-6"><div><p className="text-[11px] font-bold tracking-[0.14em] text-[#00893D]">CUSTOMER DIRECTORY</p><h2 id="customer-form-title" className="mt-1 text-lg font-bold text-[#1A211E]">{editData ? "Edit customer" : "Add customer"}</h2><p className="mt-0.5 text-xs text-[#78837D]">{editData ? "Update the contact information below." : "Add the details your team needs to reach them."}</p></div><button type="button" onClick={onClose} disabled={saving} aria-label="Close dialog" className="rounded-xl p-2 text-[#65726B] transition hover:bg-[#EEF2F0] hover:text-[#1A211E] disabled:opacity-40"><X size={19} /></button></header>
        <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-[#E1EDE4] bg-[#F3F9F5] p-3.5"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2E7] text-[#00893D]"><Building2 size={18} /></span><div><p className="text-sm font-semibold text-[#26312B]">Customer contact</p><p className="mt-0.5 text-xs text-[#718078]">Fields marked below are required.</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("customername", "Customer name", UserRound, { placeholder: "Company or contact name", autoComplete: "organization" })}
            {field("email", "Email address", Mail, { type: "email", placeholder: "contact@company.com", autoComplete: "email" })}
            {field("contact", "Phone number", Phone, { type: "tel", placeholder: "+1 555 010 1234", autoComplete: "tel", inputMode: "tel" })}
            {field("address", "Address", MapPin, { placeholder: "Street, city, region", autoComplete: "street-address" })}
          </div>
          {submitError && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800">{submitError}</p>}
          <footer className="mt-6 flex flex-col-reverse gap-2 border-t border-[#EDF0EE] pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={onClose} disabled={saving} className="h-10 rounded-xl border border-[#D6DDD9] px-4 text-sm font-semibold text-[#56625C] transition hover:bg-[#F4F6F5] disabled:opacity-50">Cancel</button><button type="submit" disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#00893D] px-5 text-sm font-semibold text-white transition hover:bg-[#006B30] disabled:cursor-not-allowed disabled:opacity-60">{saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}{saving ? "Saving…" : editData ? "Save changes" : "Add customer"}</button></footer>
        </form>
      </section>
    </div>
  );
};

CustomerFormModal.propTypes = { onClose: PropTypes.func.isRequired, onSave: PropTypes.func.isRequired, editData: PropTypes.object };

export default CustomerFormModal;
