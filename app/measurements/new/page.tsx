import { AppShell } from "@/components/app-shell";

const groups = {
  "Upper body": ["Neck","Shoulder","Chest","Bust","Underbust","Waist","Sleeve length","Blouse length","Shirt length"],
  "Lower body": ["Waist","Hip","Thigh","Knee","Calf","Ankle","Trouser length","Inseam","Rise"],
  "Traditional clothing": ["Agbada length","Kaftan length","Senator wear length","Buba length","Iro length","Wrapper length","Gown length","Cap measurement"]
};

export default function NewMeasurementPage() {
  return (
    <AppShell>
      <div className="page-heading">
        <div><p className="eyebrow">Measurement session</p><h1>New measurements</h1></div>
        <div className="field" style={{ width: 180 }}><label htmlFor="unit">Unit</label><select id="unit" defaultValue="in"><option value="in">Inches</option><option value="cm">Centimetres</option></select></div>
      </div>
      <form className="card panel">
        <div className="form-grid">
          <div className="field"><label htmlFor="customer">Customer</label><select id="customer" required><option value="">Select customer</option></select></div>
          <div className="field"><label htmlFor="garment">Garment type</label><select id="garment"><option>Agbada</option><option>Senator wear</option><option>Wedding dress</option><option>Custom</option></select></div>
        </div>
        {Object.entries(groups).map(([group, fields]) => (
          <section key={group} style={{ marginTop: 28 }}>
            <h2>{group}</h2>
            <div className="form-grid" style={{ marginTop: 12 }}>
              {fields.map((field) => (
                <div className="field" key={field}>
                  <label htmlFor={field}>{field}</label>
                  <input id={field} name={field} inputMode="decimal" placeholder="0.0" />
                </div>
              ))}
            </div>
          </section>
        ))}
        <div className="field" style={{ marginTop: 24 }}>
          <label htmlFor="notes">Measurement notes</label>
          <textarea id="notes" placeholder="Posture, fitting preference, or other important details" />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 22 }}>
          <button type="submit" className="button button-primary">Save new session</button>
        </div>
      </form>
    </AppShell>
  );
}
