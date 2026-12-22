import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import { saveAs } from "file-saver";
import {
  Building2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  CirclePlus, Download, Mail, MapPin, Pencil, Phone, RefreshCw, Search,
  Users, X, Trash2,
} from "lucide-react";
import axiosInstance from "../../../components/common/AxiosInstance";
import CustomerFormModal from "./CustomerForm";

const PAGE_SIZES = [10, 20, 50];

const normalizeCustomer = (customer) => ({
  ...customer,
  customer_id: customer.customer_id ?? customer.customerId ?? customer.id,
  customername: String(customer.customername ?? customer.CustomerName ?? "").trim(),
  email: String(customer.email ?? customer.Email ?? "").trim(),
  contact: String(customer.contact ?? customer.Contact ?? "").trim(),
  address: String(customer.address ?? customer.Address ?? "").trim(),
});

const getInitials = (name = "") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "C";

export default function Customer() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortDirection, setSortDirection] = useState("asc");
  const [exporting, setExporting] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await axiosInstance.get("/customer/get_allCustomerDetails");
      const rows = response.data?.data ?? [];
      if (!Array.isArray(rows)) throw new Error("Customer data was not in the expected format.");
      setCustomers(rows.map(normalizeCustomer));
    } catch (error) {
      setLoadError(error.response?.data?.message || error.message || "Customers couldn't be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  useEffect(() => {
    if (!formModalOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setFormModalOpen(false);
        setEditData(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [formModalOpen]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return customers.filter((customer) => !needle || [customer.customername, customer.email, customer.contact, customer.address]
      .some((value) => String(value ?? "").toLowerCase().includes(needle)))
      .sort((a, b) => a.customername.localeCompare(b.customername, undefined, { sensitivity: "base" }) * (sortDirection === "asc" ? 1 : -1));
  }, [customers, search, sortDirection]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function closeModal() {
    setFormModalOpen(false);
    setEditData(null);
  }

  const openAdd = () => {
    setEditData(null);
    setFormModalOpen(true);
  };

  const openEdit = (customer) => {
    setEditData(customer);
    setFormModalOpen(true);
  };

  const handleSave = async () => {
    closeModal();
    await fetchCustomers();
    await Swal.fire({ toast: true, position: "top-end", icon: "success", title: editData ? "Customer updated" : "Customer added", showConfirmButton: false, timer: 1800, timerProgressBar: true, background: "#fff", color: "#1A211E", iconColor: "#00893D" });
  };

  const handleDelete = async (customer) => {
    const result = await Swal.fire({
      title: "Delete this customer?",
      text: `${customer.customername} will be removed from the customer directory.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete customer",
      cancelButtonText: "Keep customer",
      confirmButtonColor: "#B42318",
      cancelButtonColor: "#66736B",
      reverseButtons: true,
      focusCancel: true,
    });
    if (!result.isConfirmed) return;

    try {
      await axiosInstance.delete(`/customer/deleteCustomerDetails?customer_id=${encodeURIComponent(customer.customer_id)}`);
      setCustomers((current) => current.filter((item) => String(item.customer_id) !== String(customer.customer_id)));
      await Swal.fire({ toast: true, position: "top-end", icon: "success", title: "Customer deleted", showConfirmButton: false, timer: 1800, background: "#fff", color: "#1A211E", iconColor: "#00893D" });
    } catch (error) {
      await Swal.fire({ icon: "error", title: "Could not delete customer", text: error.response?.data?.message || "Please try again.", confirmButtonColor: "#00893D" });
    }
  };

  const exportCsv = () => {
    setExporting(true);
    try {
      const headers = ["Customer ID", "Customer", "Email", "Phone", "Address"];
      const rows = filtered.map((customer) => [customer.customer_id, customer.customername, customer.email, customer.contact, customer.address]);
      const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
      const content = [headers, ...rows].map((row) => row.map(quote).join(",")).join("\r\n");
      const blob = new Blob(["\ufeff", content], { type: "text/csv;charset=utf-8" });
      saveAs(blob, "customer-directory.csv");
    } finally {
      setExporting(false);
    }
  };

  const selectClass = "h-9 rounded-lg border border-[#D6DDD9] bg-white px-2.5 text-xs text-[#3E4B43] outline-none focus:border-[#00893D]";

  return (
    <section className="min-h-full bg-[#F4F6F5] px-4 py-6 sm:px-6 lg:px-8" style={{ fontFamily: 'Outfit, "Segoe UI", system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[1500px] space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="mb-1 text-xs font-bold tracking-[0.16em] text-[#00893D]">RELATIONSHIPS</p><h1 className="text-3xl font-bold tracking-tight text-[#1A211E]">Customers</h1><p className="mt-1 text-sm text-[#64716A]">Keep customer contact details together and easy to find.</p></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={fetchCustomers} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] transition hover:border-[#B9DCC6] hover:bg-[#F9FCFA] disabled:opacity-50"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh</button>
            <button type="button" onClick={exportCsv} disabled={exporting || filtered.length === 0} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D6DDD9] bg-white px-3.5 text-sm font-semibold text-[#56625C] transition hover:border-[#B9DCC6] hover:text-[#00893D] disabled:opacity-45"><Download size={15} /> Export CSV</button>
            <button type="button" onClick={openAdd} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#00893D] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#006B30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00893D]"><CirclePlus size={16} /> Add customer</button>
          </div>
        </header>

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <article className="flex items-center justify-between rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_2px_8px_rgba(26,33,30,0.025)] sm:p-5"><div><p className="text-sm font-medium text-[#68756E]">Customers in directory</p><p className="mt-1 text-2xl font-bold tracking-tight text-[#1A211E]">{loading ? <span className="inline-block h-7 w-10 animate-pulse rounded bg-[#EEF2F0]" /> : customers.length}</p><p className="mt-0.5 text-xs text-[#8A9690]">{filtered.length} currently shown</p></div><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#00893D]"><Users size={19} /></span></article>
          <div className="flex flex-col justify-center rounded-2xl border border-[#DCE9DF] bg-[#EDF7F0] px-4 py-3 sm:px-5"><div className="flex items-center gap-2 text-sm font-semibold text-[#006B30]"><Building2 size={17} /> Customer directory</div><p className="mt-1 text-xs leading-relaxed text-[#5D7464]">Search by name, email, phone or address. Use the row actions to update or remove a record.</p></div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-[0_4px_18px_rgba(26,33,30,0.04)]">
          <div className="flex flex-col gap-3 border-b border-[#EDF0EE] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div><h2 className="text-lg font-bold text-[#1A211E]">Customer list</h2><p className="mt-0.5 text-sm text-[#78837D]">{filtered.length} {filtered.length === 1 ? "record" : "records"}</p></div>
            <label className="relative w-full sm:max-w-sm"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89958E]" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search customers…" aria-label="Search customers" className="h-10 w-full rounded-xl border border-[#D6DDD9] bg-white pl-9 pr-9 text-sm text-[#1A211E] outline-none placeholder:text-[#A0AAA4] focus:border-[#00893D] focus:ring-2 focus:ring-[#00893D]/15" />{search && <button type="button" onClick={() => { setSearch(""); setPage(1); }} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#89958E] hover:bg-[#EEF5F0]"><X size={14} /></button>}</label>
          </div>

          {loadError && <div role="alert" className="m-4 flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"><span>{loadError}</span><button type="button" onClick={fetchCustomers} className="self-start font-semibold hover:underline">Try again</button></div>}

          <div className="overflow-x-auto"><table className="w-full min-w-[790px] text-left"><thead className="bg-[#F7F9F8] text-xs font-bold uppercase tracking-wide text-[#65726B]"><tr><th className="w-16 px-5 py-3.5">#</th><th className="px-4 py-3.5"><button type="button" onClick={() => setSortDirection((value) => value === "asc" ? "desc" : "asc")} className="inline-flex items-center gap-1.5 hover:text-[#00893D]">Customer <span className="text-[#00893D]">{sortDirection === "asc" ? "↑" : "↓"}</span></button></th><th className="px-4 py-3.5">Email</th><th className="px-4 py-3.5">Phone</th><th className="px-4 py-3.5">Address</th><th className="px-5 py-3.5 text-right">Actions</th></tr></thead><tbody className="divide-y divide-[#EEF1EF]">
            {loading && customers.length === 0 && Array.from({ length: 4 }, (_, index) => <tr key={`loading-${index}`}><td colSpan={6} className="px-5 py-4"><div className="h-12 animate-pulse rounded-lg bg-[#F3F6F4]" /></td></tr>)}
            {!loading && !loadError && pageRows.length === 0 && <tr><td colSpan={6} className="px-5 py-14 text-center"><div className="mx-auto flex max-w-sm flex-col items-center"><span className="rounded-2xl bg-[#E8F5ED] p-3 text-[#00893D]"><Users size={21} /></span><p className="mt-3 font-semibold text-[#26312B]">{customers.length ? "No customers match your search" : "Your customer list is empty"}</p><p className="mt-1 text-sm text-[#78837D]">{customers.length ? "Try a different search term." : "Add a customer to keep their contact details here."}</p>{customers.length ? <button type="button" onClick={() => setSearch("")} className="mt-3 text-sm font-semibold text-[#00893D] hover:underline">Clear search</button> : <button type="button" onClick={openAdd} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#00893D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#006B30]"><CirclePlus size={15} /> Add customer</button>}</div></td></tr>}
            {pageRows.map((customer, index) => <tr key={customer.customer_id} className="transition-colors hover:bg-[#FAFCFB]"><td className="px-5 py-4 text-sm text-[#9AA49E]">{(currentPage - 1) * pageSize + index + 1}</td><td className="px-4 py-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5ED] text-xs font-bold text-[#00893D] ring-1 ring-[#D5E9DB]">{getInitials(customer.customername)}</span><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1A211E]">{customer.customername || "Unnamed customer"}</p><p className="mt-0.5 text-xs text-[#89958E]">Customer ID {customer.customer_id}</p></div></div></td><td className="px-4 py-4 text-sm">{customer.email ? <a href={`mailto:${customer.email}`} className="inline-flex items-center gap-2 text-[#526057] hover:text-[#00893D] hover:underline"><Mail size={14} className="shrink-0 text-[#00893D]" />{customer.email}</a> : <span className="text-[#A0AAA4]">Not provided</span>}</td><td className="px-4 py-4 text-sm">{customer.contact ? <a href={`tel:${customer.contact}`} className="inline-flex items-center gap-2 text-[#526057] hover:text-[#00893D] hover:underline"><Phone size={14} className="shrink-0 text-[#00893D]" />{customer.contact}</a> : <span className="text-[#A0AAA4]">Not provided</span>}</td><td className="max-w-[230px] px-4 py-4 text-sm text-[#526057]"><span className="inline-flex items-start gap-2"><MapPin size={14} className="mt-0.5 shrink-0 text-[#89958E]" /><span className="line-clamp-2" title={customer.address}>{customer.address || "Not provided"}</span></span></td><td className="px-5 py-4"><div className="flex justify-end gap-1"><button type="button" onClick={() => openEdit(customer)} title="Edit customer" aria-label={`Edit ${customer.customername}`} className="rounded-lg p-2 text-[#69776F] transition hover:bg-[#E8F5ED] hover:text-[#00893D]"><Pencil size={16} /></button><button type="button" onClick={() => handleDelete(customer)} title="Delete customer" aria-label={`Delete ${customer.customername}`} className="rounded-lg p-2 text-[#87938B] transition hover:bg-rose-50 hover:text-rose-700"><Trash2 size={16} /></button></div></td></tr>)}
            </tbody></table></div>

          <footer className="flex flex-col gap-3 border-t border-[#EDF0EE] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex flex-wrap items-center gap-2 text-xs text-[#78837D]"><span>Rows per page</span><select aria-label="Rows per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className={selectClass}>{PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}</select><span>{filtered.length ? `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filtered.length)} of ${filtered.length}` : "0 customers"}</span></div><div className="flex items-center justify-between gap-1 sm:justify-end"><span className="mr-2 text-xs font-semibold text-[#64716A]">Page {currentPage} of {pageCount}</span><button type="button" onClick={() => setPage(1)} disabled={currentPage === 1} aria-label="First page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} aria-label="Previous page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronLeft size={17} /></button><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage === pageCount} aria-label="Next page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronRight size={17} /></button><button type="button" onClick={() => setPage(pageCount)} disabled={currentPage === pageCount} aria-label="Last page" className="rounded-lg p-2 text-[#56625C] hover:bg-[#F1F5F2] disabled:opacity-35"><ChevronsRight size={17} /></button></div></footer>
        </section>
      </div>

      {formModalOpen && <CustomerFormModal onClose={closeModal} onSave={handleSave} editData={editData} />}
    </section>
  );
}
