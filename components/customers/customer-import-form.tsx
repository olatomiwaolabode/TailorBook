"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useActionState } from "react";
import { importCustomersAction } from "@/app/actions/customers";
import { SubmitButton } from "@/components/auth/shared";
import { customerRowsFingerprint, parseCustomerCsv } from "@/lib/customers/csv";
import { emptyCustomerActionState } from "@/lib/customers/validation";

const fields = [
  { key: "fullName", label: "Full name", matches: ["name", "full name", "customer name", "full_name"], required: true },
  { key: "phone", label: "Phone number", matches: ["phone", "phone number", "mobile", "telephone"], required: true },
  { key: "email", label: "Email", matches: ["email", "email address"] },
  { key: "address", label: "Address", matches: ["address", "street address"] },
  { key: "city", label: "City", matches: ["city"] },
  { key: "state", label: "State", matches: ["state"] },
  { key: "notes", label: "Studio notes", matches: ["notes", "customer notes"] },
] as const;

type CustomerCsvRow = {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  notes: string;
  preferredContactMethod: "whatsapp";
};

function guessColumn(headers: string[], matches: readonly string[]) {
  const index = headers.findIndex((header) => matches.includes(header.trim().toLowerCase()));
  return index < 0 ? "" : String(index);
}

export function CustomerImportForm() {
  const [state, formAction] = useActionState(importCustomersAction, emptyCustomerActionState);
  const [headers, setHeaders] = useState<string[]>([]);
  const [sourceRows, setSourceRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<(typeof fields)[number]["key"], string>>({
    fullName: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    notes: "",
  });
  const [fileError, setFileError] = useState("");

  const rows = useMemo<CustomerCsvRow[]>(() => sourceRows.map((sourceRow) => {
    const read = (key: (typeof fields)[number]["key"]) => {
      const column = mapping[key];
      return column === "" ? "" : sourceRow[Number(column)]?.trim() ?? "";
    };
    return {
      fullName: read("fullName"),
      phone: read("phone"),
      email: read("email"),
      address: read("address"),
      city: read("city"),
      state: read("state"),
      notes: read("notes"),
      preferredContactMethod: "whatsapp",
    };
  }), [mapping, sourceRows]);
  const fingerprint = customerRowsFingerprint(rows);
  const canConfirmDuplicates = state.status === "warning" && state.values?.fingerprint === fingerprint;

  async function handleFileChange(file: File | undefined) {
    setFileError("");
    setHeaders([]);
    setSourceRows([]);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv") || file.size < 1 || file.size > 2 * 1024 * 1024) {
      setFileError("Choose a CSV file smaller than 2 MB.");
      return;
    }

    let text: string;
    try {
      text = await file.text();
    } catch {
      setFileError("We couldn’t read this CSV. Choose the file again.");
      return;
    }
    const parsed = parseCustomerCsv(text);
    if (parsed.error) {
      setFileError(parsed.error);
      return;
    }
    if (parsed.rows.length < 2) {
      setFileError("This CSV has headers but no customer rows.");
      return;
    }

    const nextHeaders = parsed.rows[0].map((header) => header.trim());
    setHeaders(nextHeaders);
    setSourceRows(parsed.rows.slice(1));
    setMapping({
      fullName: guessColumn(nextHeaders, fields[0].matches),
      phone: guessColumn(nextHeaders, fields[1].matches),
      email: guessColumn(nextHeaders, fields[2].matches),
      address: guessColumn(nextHeaders, fields[3].matches),
      city: guessColumn(nextHeaders, fields[4].matches),
      state: guessColumn(nextHeaders, fields[5].matches),
      notes: guessColumn(nextHeaders, fields[6].matches),
    });
  }

  return (
    <form className="card form-section customer-import-form" action={formAction} noValidate>
      {canConfirmDuplicates && <input type="hidden" name="duplicateFingerprint" value={fingerprint} />}
      {rows.length > 0 && <input type="hidden" name="rows" value={JSON.stringify(rows)} />}
      <div className="form-section-heading"><div><h2>Choose a CSV file</h2><p>We’ll preview the first rows and validate all records before saving.</p></div></div>
      <div className="field">
        <label htmlFor="csvFile">Customer CSV</label>
        <input id="csvFile" type="file" accept=".csv,text/csv" onChange={(event) => void handleFileChange(event.currentTarget.files?.[0])} />
        <span className="field-hint">Up to 500 records and 2 MB. Include a header row with customer name and phone columns.</span>
      </div>
      {fileError && <p className="auth-message error" role="alert">{fileError}</p>}

      {headers.length > 0 && (
        <>
          <div className="customer-import-mapping">
            <div className="form-section-heading"><div><h2>Map CSV columns</h2><p>Required fields are marked. Unmapped optional fields are left blank.</p></div></div>
            <div className="form-grid">
              {fields.map((field) => (
                <div className="field" key={field.key}>
                  <label htmlFor={`map-${field.key}`}>{field.label}{"required" in field && field.required && <span className="required-mark"> *</span>}</label>
                  <select
                    id={`map-${field.key}`}
                    value={mapping[field.key]}
                    onChange={(event) => setMapping((current) => ({ ...current, [field.key]: event.target.value }))}
                  >
                    <option value="">Do not import</option>
                    {headers.map((header, index) => <option value={index} key={`${index}-${header}`}>{header || `Column ${index + 1}`}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="customer-import-preview">
            <div className="directory-summary"><b>Preview</b><span>{rows.length} row{rows.length === 1 ? "" : "s"} ready</span></div>
            {!mapping.fullName || !mapping.phone
              ? <p className="section-empty-copy">Map both full name and phone number to continue.</p>
              : <div className="table-wrap"><table><thead><tr><th>Full name</th><th>Phone</th><th>Email</th></tr></thead><tbody>
                {rows.slice(0, 5).map((row, index) => <tr key={index}><td>{row.fullName || "—"}</td><td>{row.phone || "—"}</td><td>{row.email || "—"}</td></tr>)}
              </tbody></table></div>}
          </div>
        </>
      )}

      {state.message && <p className={`auth-message ${state.status}`} role={state.status === "error" ? "alert" : "status"}>{state.message}</p>}
      {state.duplicateRows?.length ? (
        <div className="duplicate-warning"><b>Potential duplicate CSV rows</b><p>Rows {state.duplicateRows.join(", ")} match existing customer contact details or repeat within this file.</p><p>Confirm to import them as separate records, or change the mapping/file and review again.</p></div>
      ) : null}
      {state.status === "success" ? (
        <div className="form-actions"><Link href="/customers" className="button button-primary">Return to customers</Link></div>
      ) : (
        <div className="form-actions">
          <Link href="/customers" className="button button-secondary">Cancel</Link>
          <SubmitButton disabled={!rows.length || !mapping.fullName || !mapping.phone} pendingText="Validating and importing…">
            {canConfirmDuplicates ? "Import duplicates anyway" : "Validate and import"}
          </SubmitButton>
        </div>
      )}
    </form>
  );
}
