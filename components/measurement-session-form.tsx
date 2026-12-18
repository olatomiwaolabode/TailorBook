"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Ruler } from "lucide-react";

const groups = {
  "Upper body": ["Neck", "Shoulder", "Chest", "Bust", "Underbust", "Waist", "Sleeve length", "Blouse length", "Shirt length"],
  "Lower body": ["Waist", "Hip", "Thigh", "Knee", "Calf", "Ankle", "Trouser length", "Inseam", "Rise"],
  "Traditional clothing": ["Agbada length", "Kaftan length", "Senator wear length", "Buba length", "Iro length", "Wrapper length", "Gown length", "Cap measurement"],
};

export function MeasurementSessionForm() {
  const [unit, setUnit] = useState<"in" | "cm">("in");

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow"><Link href="/measurements" className="crumb-link">Measurements</Link><ChevronRight size={12} /> NEW SESSION</p><h1>Take measurements</h1></div>
        <div className="field unit-field"><label htmlFor="unit">Measurement unit</label><select id="unit" value={unit} onChange={(event) => setUnit(event.target.value === "cm" ? "cm" : "in")}><option value="in">Inches (in)</option><option value="cm">Centimetres (cm)</option></select></div>
      </div>
      <form className="measurement-form">
        <section className="card form-section">
          <div className="form-section-heading"><div><h2>Session details</h2><p>Choose who you’re measuring and what you’re making.</p></div><span className="badge badge-neutral">NEW SESSION</span></div>
          <div className="form-grid">
            <div className="field"><label htmlFor="customer">Customer <span className="required-mark">*</span></label><select id="customer" required><option value="">Select a customer</option></select></div>
            <div className="field"><label htmlFor="garment">Garment type</label><select id="garment"><option>Agbada</option><option>Senator wear</option><option>Kaftan</option><option>Wedding dress</option><option>Custom</option></select></div>
          </div>
        </section>
        {Object.entries(groups).map(([group, fields], groupIndex) => (
          <section className="card form-section measurement-group" key={group}>
            <div className="form-section-heading"><div className="measurement-group-title"><span className="group-index">0{groupIndex + 1}</span><div><h2>{group}</h2><p>Leave any measurement you don’t need blank.</p></div></div><Ruler size={17} className="muted-icon" /></div>
            <div className="form-grid measurement-fields">
              {fields.map((field, fieldIndex) => {
                const id = `measurement-${groupIndex}-${fieldIndex}`;
                return <div className="field measurement-field" key={id}><label htmlFor={id}>{field}</label><div className="measurement-input"><input id={id} name={`${groupIndex}-${fieldIndex}`} inputMode="decimal" placeholder="—" /><span>{unit}</span></div></div>;
              })}
            </div>
          </section>
        ))}
        <section className="card form-section">
          <div className="field"><label htmlFor="notes">Notes for this session</label><textarea id="notes" placeholder="Fit preference, posture notes, or details to remember next time" /></div>
        </section>
        <div className="form-actions"><Link href="/measurements" className="button button-secondary">Cancel</Link><button type="submit" className="button button-primary">Save measurement session</button></div>
      </form>
    </>
  );
}
