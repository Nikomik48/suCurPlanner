import { useMemo, useRef, useState } from "react";

const initialLimits = { coreMin: 31, areaMin: 20, freeMin: 15 };

const seedCourses = [
  { code: "CS201", name: "Introduction to Data Structures", su: 6, cat: "Required", term: "Fall" },
  { code: "CS204", name: "Programming Studio", su: 3, cat: "Required", term: "Spring" },
  { code: "CS300", name: "Algorithms", su: 6, cat: "Required", term: "Fall" },
  { code: "MATH201", name: "Discrete Mathematics", su: 6, cat: "Required", term: "Fall" },
  { code: "CS303", name: "Operating Systems", su: 6, cat: "Core Elective", term: "Spring" },
  { code: "CS305", name: "Database Systems", su: 6, cat: "Core Elective", term: "Fall" },
  { code: "CS306", name: "Computer Networks", su: 6, cat: "Core Elective", term: "Spring" },
  { code: "CS307", name: "Software Engineering", su: 6, cat: "Area Elective", term: "Fall" },
  { code: "AI401", name: "Machine Learning", su: 6, cat: "Area Elective", term: "Spring" },
  { code: "HUM101", name: "Humanities Elective", su: 3, cat: "Free Elective", term: "Fall" },
];

function usePlanner(courses, selectedSet, limits) {
  const sel = useMemo(() => courses.filter(c => selectedSet.has(c.code)), [courses, selectedSet]);
  const sum = arr => arr.reduce((a, b) => a + b, 0);
  const byCat = cat => sel.filter(c => c.cat === cat).map(c => c.su);

  const reqTotal = courses.filter(c => c.cat === "Required").length;
  const reqDone = sel.filter(c => c.cat === "Required").length;

  const coreSel = sum(byCat("Core Elective"));
  const areaSelRaw = sum(byCat("Area Elective"));
  const freeSelRaw = sum(byCat("Free Elective"));

  const coreOverflowToArea = Math.max(0, coreSel - limits.coreMin);
  const areaTotalForReq = areaSelRaw + coreOverflowToArea;
  const areaOverflowToFree = Math.max(0, areaTotalForReq - limits.areaMin);
  const freeTotalForReq = freeSelRaw + areaOverflowToFree;

  const coreRemain = Math.max(0, limits.coreMin - coreSel);
  const areaRemain = Math.max(0, limits.areaMin - areaTotalForReq);
  const freeRemain = Math.max(0, limits.freeMin - freeTotalForReq);

  const totalSU = sum(sel.map(c => c.su));

  return {
    req: { total: reqTotal, done: reqDone },
    core: { sel: coreSel, min: limits.coreMin, overflowToArea: coreOverflowToArea, remain: coreRemain },
    area: { selRaw: areaSelRaw, creditForReq: areaTotalForReq, min: limits.areaMin, overflowToFree: areaOverflowToFree, remain: areaRemain },
    free: { selRaw: freeSelRaw, creditForReq: freeTotalForReq, min: limits.freeMin, remain: freeRemain },
    totalSU,
  };
}

export default function App() {
  const [limits, setLimits] = useState(initialLimits);
  const [courses, setCourses] = useState(seedCourses);
  const [selected, setSelected] = useState(new Set());
  const [termFilter, setTermFilter] = useState("All");
  const [q, setQ] = useState("");
  const fileRef = useRef(null);

  const stats = usePlanner(courses, selected, limits);

  const visible = courses.filter(c =>
    (termFilter === "All" || c.term === termFilter) &&
    (q.trim() === "" || (c.code + " " + c.name).toLowerCase().includes(q.toLowerCase()))
  );

  function toggle(code) {
    const next = new Set(selected);
    next.has(code) ? next.delete(code) : next.add(code);
    setSelected(next);
  }

  function removeCourse(code) {
    setCourses(prev => prev.filter(c => c.code !== code));
    const next = new Set(selected);
    next.delete(code);
    setSelected(next);
  }

  function addCourse(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const newC = {
      code: String(form.get("code")).trim(),
      name: String(form.get("name")).trim(),
      su: Number(form.get("su")),
      cat: String(form.get("cat")),
      term: String(form.get("term")),
    };
    if (!newC.code || !newC.name || !newC.su) return;
    setCourses(prev => prev.some(p => p.code === newC.code) ? prev : [...prev, newC]);
    e.currentTarget.reset();
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify({ limits, courses, selected: [...selected] }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sabanci-cse-plan.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJSON(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (data.limits) setLimits(data.limits);
        if (data.courses) setCourses(data.courses);
        if (data.selected) setSelected(new Set(data.selected));
      } catch (err) {
        alert("JSON okunamadı: " + err);
      }
    };
    reader.readAsText(f);
  }

  const box = (label, value) => (
    <div style={s.box}>
      <div style={s.muted}>{label}</div>
      <div style={s.big}>{value}</div>
    </div>
  );

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1>Sabancı CSE Ders Planlayıcı</h1>
        <div style={{display:"flex", gap:8}}>
          <button onClick={exportJSON}>Dışa aktar</button>
          <button onClick={() => fileRef.current?.click()}>İçe aktar</button>
          <input ref={fileRef} type="file" accept="application/json" onChange={importJSON} style={{display:"none"}} />
        </div>
      </div>

      <div style={s.grid3}>
        <div style={s.box}>
          <div style={s.muted}>Core limiti (SU)</div>
          <input type="number" min={0} value={limits.coreMin} onChange={e => setLimits({...limits, coreMin: Number(e.target.value)})}/>
        </div>
        <div style={s.box}>
          <div style={s.muted}>Area limiti (SU)</div>
          <input type="number" min={0} value={limits.areaMin} onChange={e => setLimits({...limits, areaMin: Number(e.target.value)})}/>
        </div>
        <div style={s.box}>
          <div style={s.muted}>Free limiti (SU)</div>
          <input type="number" min={0} value={limits.freeMin} onChange={e => setLimits({...limits, freeMin: Number(e.target.value)})}/>
        </div>
        {box("Toplam seçili SU", stats.totalSU)}
      </div>

      <div style={s.grid3}>
        {box("Required", `${stats.req.done}/${stats.req.total} ders`)}
        {box("Core", `${stats.core.sel}/${stats.core.min} SU` + (stats.core.overflowToArea>0? ` (→ Area +${stats.core.overflowToArea})` : ""))}
        {box("Area", `${stats.area.creditForReq}/${stats.area.min} SU` + (stats.area.overflowToFree>0? ` (→ Free +${stats.area.overflowToFree})` : ""))}
        {box("Free", `${stats.free.creditForReq}/${stats.free.min} SU`)}
      </div>

      <div style={s.toolbar}>
        <input placeholder="Ara (kod/isim)" value={q} onChange={e=>setQ(e.target.value)} />
        <select value={termFilter} onChange={e=>setTermFilter(e.target.value)}>
          <option value="All">Tüm dönemler</option>
          <option value="Fall">Fall</option>
          <option value="Spring">Spring</option>
          <option value="Summer">Summer</option>
        </select>
      </div>

      <form onSubmit={addCourse} style={s.addForm}>
        <input name="code" placeholder="Kod (CS3xx)" />
        <input name="name" placeholder="Ders adı" />
        <input name="su" type="number" min={0} defaultValue={3} />
        <select name="cat" defaultValue="Core Elective">
          <option>Required</option>
          <option>Core Elective</option>
          <option>Area Elective</option>
          <option>Free Elective</option>
        </select>
        <select name="term" defaultValue="Fall">
          <option>Fall</option>
          <option>Spring</option>
          <option>Summer</option>
        </select>
        <button type="submit">Ekle</button>
      </form>

      <div style={{display:"grid", gap:8}}>
        {visible.length===0 ? <div style={s.muted}>Kriterlere uyan ders yok.</div> : visible.map(c=>(
          <div key={c.code} style={s.row}>
            <label style={{display:"flex", alignItems:"center", gap:8}}>
              <input type="checkbox" checked={selected.has(c.code)} onChange={()=>toggle(c.code)} />
              <div>
                <div style={{fontWeight:600}}>{c.code} – {c.name}</div>
                <div style={s.muted}>{c.cat} · {c.term} · {c.su} SU cr</div>
              </div>
            </label>
            <button onClick={()=>removeCourse(c.code)}>Sil</button>
          </div>
        ))}
      </div>

      <details style={{marginTop:16}}>
        <summary>JSON şeması (toplu içe aktarım)</summary>
        <pre style={s.code}>{`{
  "limits": { "coreMin": 31, "areaMin": 20, "freeMin": 15 },
  "courses": [
    { "code": "CS201", "name": "Introduction to Data Structures", "su": 6, "cat": "Required", "term": "Fall" }
  ],
  "selected": ["CS201"]
}`}</pre>
      </details>
    </div>
  );
}

const s = {
  page: { maxWidth: 900, margin: "0 auto", padding: 16, fontFamily: "system-ui, sans-serif" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  grid3: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 8, margin: "8px 0" },
  box: { border: "1px solid #ddd", borderRadius: 8, padding: 12, background: "#fff" },
  muted: { color: "#666", fontSize: 12 },
  big: { fontSize: 20, fontWeight: 700 },
  toolbar: { display: "flex", gap: 8, alignItems: "center", margin: "8px 0" },
  addForm: { display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 8, margin: "8px 0" },
  row: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: 8, border: "1px solid #eee", borderRadius: 8, background: "#fff" },
  code: { background: "#111", color: "#ddd", padding: 12, borderRadius: 8, overflow: "auto", fontSize: 12 }
};