import { useState } from "react";
import PropTypes from "prop-types";
import { ErrorMessage, Field, Form, Formik, useFormikContext } from "formik";
import * as Yup from "yup";
import Swal from "sweetalert2";
import { AlertCircle, Users } from "lucide-react";
import FormikMultiSelect from "./FormikMultiSelect";
import useAxios from "../../hooks/useAxios";
import { GET_ALL_NORMAL_USERS } from "../../utils/Strings";

const STATUSES = ["Pending", "In Progress", "Completed"];
const INITIAL_FORM_STATE = {
  ProjectCode: "",
  ProjectName: "",
  ManagerId: "",
  Department: "",
  CompletionStatus: "Pending",
  ProjectStartDate: "",
  ProjectEndDate: "",
  Members: [],
};

const VALIDATION = Yup.object({
  ProjectCode: Yup.string().trim().max(50, "Project code must be 50 characters or fewer").required("Project code is required"),
  ProjectName: Yup.string().trim().max(100, "Project name must be 100 characters or fewer").required("Project name is required"),
  ManagerId: Yup.number().typeError("Choose a project manager").required("Project manager is required"),
  Department: Yup.string().required("Department is required"),
  CompletionStatus: Yup.string().oneOf(STATUSES).required("Project status is required"),
  ProjectStartDate: Yup.string().required("Start date is required"),
  ProjectEndDate: Yup.string().test("end-after-start", "End date must be on or after the start date", function (endDate) {
    const { ProjectStartDate } = this.parent;
    return !endDate || !ProjectStartDate || endDate >= ProjectStartDate;
  }),
  Members: Yup.array().of(Yup.number()).min(1, "Select at least one project member"),
});

const INPUT_CLASS = "h-11 w-full rounded-xl border border-[#D6DDD9] bg-white px-3 text-sm text-[#1A211E] outline-none transition placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15";

const ProjectField = ({ name, label, type = "text", placeholder, help }) => (
  <div>
    <label htmlFor={name} className="mb-1.5 block text-xs font-semibold text-[#56625C]">{label}</label>
    <Field id={name} name={name} type={type} placeholder={placeholder} className={INPUT_CLASS} />
    {help && <p className="mt-1 text-[11px] text-[#8A9690]">{help}</p>}
    <ErrorMessage name={name} component="p" className="mt-1 text-xs font-medium text-rose-600" />
  </div>
);

const ProjectSelect = ({ name, label, options, placeholder, loading, error }) => (
  <ProjectSelectControl name={name} label={label} options={options} placeholder={placeholder} loading={loading} error={error} />
);

const ProjectSelectControl = ({ name, label, options, placeholder, loading, error }) => {
  const { values, setFieldValue, setFieldTouched } = useFormikContext();
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-xs font-semibold text-[#56625C]">{label}</label>
      <select
        id={name}
        name={name}
        value={values[name] ?? ""}
        onChange={(event) => {
          const nextValue = event.target.value;
          if (name === "Department" && nextValue !== values.Department) setFieldValue("Members", []);
          setFieldValue(name, nextValue);
        }}
        onBlur={() => setFieldTouched(name, true)}
        className={INPUT_CLASS}
      >
        <option value="">{loading ? `Loading ${label.toLowerCase()}…` : placeholder}</option>
        {options.map((option) => <option key={String(option.value)} value={option.value}>{option.label}</option>)}
      </select>
      {error && <p role="alert" className="mt-1 text-xs text-rose-600">Could not load {label.toLowerCase()} options.</p>}
      <ErrorMessage name={name} component="p" className="mt-1 text-xs font-medium text-rose-600" />
    </div>
  );
};

const ProjectMembers = () => {
  const { values, setFieldTouched, errors, touched } = useFormikContext();
  const memberUrl = values.Department ? `${GET_ALL_NORMAL_USERS}?department=${encodeURIComponent(values.Department)}` : null;
  const { data: membersData = [], loading: membersLoading, error: membersError } = useAxios(memberUrl, {}, Boolean(memberUrl));
  const members = Array.isArray(membersData) ? membersData : [];
  const selectOptions = members.map((member) => ({
    value: Number(member.EmpId),
    label: `${member.FirstName || ""} ${member.LastName || ""}`.trim() || `Employee #${member.EmpId}`,
  }));

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2"><label className="text-xs font-semibold text-[#56625C]">Project members</label><span className="text-[11px] text-[#8A9690]">{values.Members?.length || 0} selected</span></div>
      <FormikMultiSelect
        name="Members"
        options={selectOptions}
        isDisabled={!values.Department || membersLoading || membersError}
        isLoading={membersLoading}
        isClearable={false}
        placeholder={!values.Department ? "Choose a department first" : membersLoading ? "Loading people…" : "Search and select people"}
        noOptionsMessage={() => membersError ? "Couldn't load employees" : "No employees in this department"}
        onBlur={() => setFieldTouched("Members", true)}
        styles={{
          control: (base, state) => ({ ...base, minHeight: 44, borderRadius: 12, borderColor: state.isFocused ? "#00893D" : "#D6DDD9", boxShadow: state.isFocused ? "0 0 0 2px rgba(0,137,61,.12)" : "none", fontSize: 13 }),
          menu: (base) => ({ ...base, zIndex: 30, borderRadius: 12, overflow: "hidden" }),
          multiValue: (base) => ({ ...base, borderRadius: 7, backgroundColor: "#E8F5ED" }),
          multiValueLabel: (base) => ({ ...base, color: "#006B30", fontWeight: 600 }),
        }}
      />
      {membersError && <p role="alert" className="mt-1 text-xs text-rose-600">Employee options couldn't load. Try changing the department or reopen the form.</p>}
      {touched.Members && errors.Members && <p className="mt-1 text-xs font-medium text-rose-600">{errors.Members}</p>}
    </div>
  );
};

const ProjectForm = ({ setIsCreateUpdate, objectToEdit }) => {
  const [submitError, setSubmitError] = useState("");
  const departmentsRequest = useAxios("/department/get-departments", {}, true);
  const managersRequest = useAxios("/employee/get-manager-list", {}, true);
  const createProjectRequest = useAxios("/project/create-project", { method: "POST" }, false);
  const updateProjectRequest = useAxios("/project/update-project", { method: "PUT" }, false);

  const departmentItems = Array.isArray(departmentsRequest.data) ? departmentsRequest.data : [];
  const managerItems = Array.isArray(managersRequest.data) ? managersRequest.data : [];
  const initialValues = {
    ...INITIAL_FORM_STATE,
    ...(objectToEdit || {}),
    ProjectId: objectToEdit?.ProjectId ?? objectToEdit?.Id,
    ManagerId: objectToEdit?.ManagerId ? String(objectToEdit.ManagerId) : "",
    CompletionStatus: objectToEdit?.CompletionStatus || "Pending",
    ProjectStartDate: objectToEdit?.ProjectStartDate ? String(objectToEdit.ProjectStartDate).slice(0, 10) : "",
    ProjectEndDate: objectToEdit?.ProjectEndDate ? String(objectToEdit.ProjectEndDate).slice(0, 10) : "",
    Members: objectToEdit?.Members?.map((member) => Number(member.EmpId ?? member)) || [],
  };

  const handleSubmit = async (values, { setSubmitting }) => {
    setSubmitError("");
    const payload = {
      ProjectId: objectToEdit?.ProjectId ?? objectToEdit?.Id,
      ProjectCode: values.ProjectCode.trim(),
      ProjectName: values.ProjectName.trim(),
      ManagerId: Number(values.ManagerId),
      Department: values.Department,
      CompletionStatus: values.CompletionStatus,
      ProjectStartDate: values.ProjectStartDate,
      ProjectEndDate: values.ProjectEndDate || null,
      Members: values.Members.map(Number),
    };
    try {
      const response = objectToEdit
        ? await updateProjectRequest.refetch({ data: payload })
        : await createProjectRequest.refetch({ data: payload });
      if (response?.error || (response?.status && response.status >= 400) || response?.data?.error || response?.data?.success === false) {
        throw new Error(response?.data?.error || response?.data?.message || "Project could not be saved.");
      }
      await Swal.fire({ toast: true, position: "top-end", icon: "success", title: objectToEdit ? "Project updated" : "Project created", showConfirmButton: false, timer: 1800, background: "#fff", color: "#1A211E", iconColor: "#00893D" });
      setIsCreateUpdate();
    } catch (error) {
      setSubmitError(error.response?.data?.error || error.response?.data?.message || error.message || "Project could not be saved. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Formik initialValues={initialValues} validationSchema={VALIDATION} enableReinitialize onSubmit={handleSubmit}>
      {({ isSubmitting, values }) => (
        <Form noValidate className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <ProjectField name="ProjectName" label="Project name" placeholder="e.g. Customer Portal Refresh" />
            <ProjectField name="ProjectCode" label="Project code" placeholder="e.g. PRJ-104" />
            <ProjectSelect name="ManagerId" label="Project manager" placeholder="Select manager" loading={managersRequest.loading} error={managersRequest.error} options={managerItems.map((manager) => ({ value: manager.EmpId, label: `${manager.FirstName || ""} ${manager.LastName || ""}`.trim() || `Manager #${manager.EmpId}` }))} />
            <ProjectSelect name="Department" label="Department" placeholder="Select department" loading={departmentsRequest.loading} error={departmentsRequest.error} options={departmentItems.map((department) => ({ value: department.DepartmentName || department.department || department, label: department.DepartmentName || department.department || department }))} />
          <div className="sm:col-span-2"><ProjectMembers /></div>
            <ProjectField name="ProjectStartDate" label="Start date" type="date" />
            <ProjectField name="ProjectEndDate" label="Target end date" type="date" help="Optional. Leave empty if there is no target date." />
            <ProjectSelect name="CompletionStatus" label="Project stage" placeholder="Select project stage" options={STATUSES.map((status) => ({ value: status, label: status }))} />
          </div>
          {submitError && <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"><AlertCircle size={16} className="mt-0.5 shrink-0" />{submitError}</div>}
          <div className="flex flex-col-reverse gap-2 border-t border-[#EDF0EE] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-xs text-[#87938B]"><Users size={14} className="mt-0.5 shrink-0" />At least one employee must be assigned.</p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row"><button type="button" onClick={setIsCreateUpdate} disabled={isSubmitting} className="h-10 rounded-xl border border-[#D6DDD9] px-4 text-sm font-semibold text-[#56625C] transition hover:bg-[#F4F6F5] disabled:opacity-50">Cancel</button><button type="submit" disabled={isSubmitting || departmentsRequest.loading || managersRequest.loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#00893D] px-5 text-sm font-semibold text-white transition hover:bg-[#006B30] disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}{isSubmitting ? "Saving…" : objectToEdit ? "Save changes" : "Create project"}</button></div>
          </div>
          <p className="sr-only">Current project stage: {values.CompletionStatus}</p>
        </Form>
      )}
    </Formik>
  );
};

ProjectField.propTypes = { name: PropTypes.string.isRequired, label: PropTypes.string.isRequired, type: PropTypes.string, placeholder: PropTypes.string, help: PropTypes.string };
ProjectSelect.propTypes = { name: PropTypes.string.isRequired, label: PropTypes.string.isRequired, options: PropTypes.arrayOf(PropTypes.object).isRequired, placeholder: PropTypes.string, loading: PropTypes.bool, error: PropTypes.oneOfType([PropTypes.bool, PropTypes.object]) };
ProjectSelectControl.propTypes = ProjectSelect.propTypes;
ProjectForm.propTypes = { setIsCreateUpdate: PropTypes.func.isRequired, objectToEdit: PropTypes.object };

export default ProjectForm;
