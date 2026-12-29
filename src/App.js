import { useState, useEffect, useRef } from "react";

// Slots retain the original storage positions; new entries use slots 11–14.
// Display order must never be used as the index for stored evaluations.
const CHAKRAS = [
  { slot: 0, name: "Corona", loc: "Corona de la cabeza" },
  { slot: 7, name: "Frente", loc: "Centro de la frente" },
  { slot: 1, name: "Ajna", loc: "Entrecejo" },
  { slot: 2, name: "Garganta", loc: "Garganta" },
  { slot: 11, name: "Sec. garganta", loc: "Base de la garganta" },
  { slot: 3, name: "Corazón delantero", loc: "Centro del pecho" },
  { slot: 12, name: "Corazón posterior", loc: "Espalda alta, a la altura del corazón" },
  { slot: 4, name: "Plexo delantero", loc: "Parte superior del abdomen" },
  { slot: 13, name: "Plexo posterior", loc: "Espalda, a la altura del plexo solar" },
  { slot: 8, name: "Bazo delantero", loc: "Costado izquierdo, parte anterior" },
  { slot: 14, name: "Bazo posterior", loc: "Costado izquierdo, parte posterior" },
  { slot: 5, name: "Ombligo", loc: "Ombligo" },
  { slot: 9, name: "Meng Mein", loc: "Espalda baja, a la altura del ombligo" },
  { slot: 10, name: "Sexual", loc: "Zona púbica" },
  { slot: 6, name: "Básico", loc: "Base de la columna" },
];

const MAL_GROUPS = [
  {
    "title": "Ansiedad y estado de ánimo",
    "options": [
      "Ansiedad o angustia",
      "Estrés o sobrecarga",
      "Ánimo depresivo o tristeza",
      "Ataques de pánico",
      "Ansiedad social o fobias",
      "Cambios bruscos del ánimo"
    ]
  },
  {
    "title": "Vínculos y regulación emocional",
    "options": [
      "Conflictos familiares",
      "Conflictos de pareja",
      "Dificultades en relaciones interpersonales",
      "Baja autoestima o inseguridad",
      "Soledad o aislamiento",
      "Dificultad de regulación emocional o rabia",
      "Duelo o pérdida"
    ]
  },
  {
    "title": "Experiencias y funcionamiento",
    "options": [
      "Malestar asociado a trauma",
      "Dificultades de adaptación",
      "Alteraciones del sueño",
      "Dificultades de concentración o atención",
      "Dificultades con la alimentación o imagen corporal",
      "Pensamientos obsesivos o compulsiones",
      "Problemas de consumo de alcohol u otras sustancias"
    ]
  },
  {
    "title": "Experiencia referida (opción adicional)",
    "options": [
      "Sensación de ataque psíquico (referida)"
    ]
  }
];
const IMPACTOS = ["Sueño","Concentración","Trabajo o estudios","Relaciones","Vida familiar","Motivación","Rutina cotidiana","Autocuidado","Otro"];
const esPsicologica = s => s?.tipoFicha === "psicologica";
const tipoLabel = s => esPsicologica(s) ? "Dolencias psicológicas" : "Dolencias físicas";
const escalaValida = v => v !== "" && v != null && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 10;
const escalaTexto = v => escalaValida(v) ? String(v) : "—";
const defaultChakra = () => ({ cong: "", activ: "", infoNegativa: "", cordones: "", tipoInfo: "", otroTipo: "" });
// Expand older seven- or eleven-chakra records without changing any saved values.
const normalizarChakras = (chakras) => {
  const anteriores = Array.isArray(chakras) ? chakras : [];
  return Array.from({ length: Math.max(CHAKRAS.length, anteriores.length) },
    (_, slot) => ({ ...defaultChakra(), ...(anteriores[slot] || {}) }));
};
const defaultSesion = (tipoFicha = "fisica") => ({
  tipoFicha,
  motivo: "",
  malestares: [],
  otroMalestar: "",
  frecuencia: "",
  impactos: [],
  sensaciones: "",
  recursos: "",
  apoyoProfesional: "",
  derivacion: "",
  consentimiento: false,
  estadoFinal: "",
  cambiosPercibidos: "",
  seguimiento: "",
  id: Date.now(),
  fecha: new Date().toLocaleDateString("es-CL"),
  numero: 1,
  terapeuta: "",
  ubicacion: "",
  tiempo: "",
  tipo: "",
  intensidadPre: tipoFicha === "psicologica" ? "" : 5,
  empeora: "",
  alivia: "",
  diagnostico: "",
  medicamentos: "",
  tratamientos: [],
  experiencia: "",
  expectativas: "",
  otros: "",
  chakras: normalizarChakras(),
  marcasCuerpo: [],
  protocolo: "",
  zonas: "",
  observaciones: "",
  intensidadPost: tipoFicha === "psicologica" ? "" : 3,
  proximaSesion: "",
  indicaciones: "",
});

const normalizarSesion = s => ({
  ...defaultSesion(esPsicologica(s) ? "psicologica" : "fisica"),
  ...s,
  tipoFicha: esPsicologica(s) ? "psicologica" : "fisica",
  chakras: normalizarChakras(s.chakras),
  tratamientos: Array.isArray(s.tratamientos) ? s.tratamientos : [],
  marcasCuerpo: Array.isArray(s.marcasCuerpo) ? s.marcasCuerpo : [],
  malestares: Array.isArray(s.malestares) ? s.malestares : [],
  impactos: Array.isArray(s.impactos) ? s.impactos : [],
});
const defaultConsultante = (nombre) => ({
  id: Date.now(),
  nombre,
  edad: "",
  wsp: "",
  ciudad: "",
  sesiones: [],
});

const PILL_COLORS = {
  congestion: { bg: "#FAECE7", color: "#993C1D" },
  normal: { bg: "#EAF3DE", color: "#3B6D11" },
  debilidad: { bg: "#E6F1FB", color: "#185FA5" },
  sobreactivado: { bg: "#FAEEDA", color: "#854F0B" },
  inhibido: { bg: "#EEEDFE", color: "#3C3489" },
};

const MARCA_COLORS = ["#e74c3c","#e67e22","#3498db","#9b59b6","#1abc9c"];
const MARCA_LABELS = ["Dolor","Tensión","Trabajo pránico","Bloqueo","Mejora"];

const S = {
  input: { width:"100%", boxSizing:"border-box", minWidth:0, fontSize:16, padding:"11px 12px", border:"1px solid #c6d7d9", borderRadius:9, background:"#fff", color:"#183f53", fontFamily:"inherit" },
  label: { display:"block", fontSize:16, fontWeight:650, marginBottom:7, color:"#244653" },
  hint: { fontSize:14, color:"#657a82", marginBottom:5 },
  sectionHead: { fontSize:15, fontWeight:750, color:"#3c7e29", textTransform:"uppercase", letterSpacing:"0.055em", margin:"30px 0 18px", padding:"12px 14px", background:"#edf5ec", borderLeft:"4px solid #4b9634", borderRadius:"0 9px 9px 0" },
};

const Field = ({ label, hint, children }) => (
  <div className="prana-field" style={{ marginBottom:20 }}>
    {label && <label style={S.label}>{label}</label>}
    {hint && <p style={S.hint}>{hint}</p>}
    {children}
  </div>
);
const Inp = ({ value, onChange, placeholder }) => (
  <input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} style={S.input} />
);
const Txt = ({ value, onChange, placeholder }) => (
  <textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
    style={{ ...S.input, minHeight:68, resize:"vertical" }} />
);
const Sel = ({ value, onChange, children }) => (
  <select value={value} onChange={e=>onChange(e.target.value)} style={S.input}>{children}</select>
);
const Row2 = ({ children }) => <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,220px),1fr))", gap:12 }}>{children}</div>;
const SHead = ({ children }) => <div className="prana-section-head" style={S.sectionHead}>{children}</div>;
const Pill = ({ label, type }) => (
  <span style={{ display:"inline-block", fontSize:13, padding:"2px 8px", borderRadius:20, fontWeight:500, marginLeft:4,
    background:PILL_COLORS[type]?.bg, color:PILL_COLORS[type]?.color }}>{label}</span>
);
const Btn = ({ label, onClick, primary, small, danger }) => (
  <button onClick={onClick} style={{
    padding: small ? "9px 15px" : "12px 19px", fontSize: small ? 14 : 16, fontWeight:650,
    borderRadius:8, cursor:"pointer", border: primary||danger ? "1px solid transparent" : "1px solid #bfd3da",
    background: primary ? "#3d852b" : danger ? "#b23b32" : "#fff",
    color: primary||danger ? "#fff" : "#0e527c"
  }}>{label}</button>
);

const Scale = ({ value, onChange, min=0, max=10 }) => (
  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
    <span style={{ fontSize:13, color:"#888" }}>{min}</span>
    <input type="range" min={min} max={max} step={1} value={value} onChange={e=>onChange(Number(e.target.value))} style={{ flex:1 }} />
    <span style={{ fontSize:13, color:"#888" }}>{max}</span>
    <span style={{ fontSize:18, fontWeight:500, minWidth:24, textAlign:"center" }}>{value}</span>
  </div>
);

const ChakraTable = ({ chakras, onChange, mode }) => {
  const opts = mode===1
    ? [{ v:"congestion",l:"Congestión" },{ v:"normal",l:"Normal" },{ v:"debilidad",l:"Debilidad" }]
    : [{ v:"sobreactivado",l:"Sobreactivado" },{ v:"normal",l:"Normal" },{ v:"inhibido",l:"Inhibido" }];
  const f = mode===1 ? "cong" : "activ";
  return (
    <table className="prana-chakra-table" style={{ width:"100%", borderCollapse:"collapse", fontSize:16 }}>
      <thead>
        <tr>
          <th style={{ textAlign:"left", padding:"6px 8px", fontSize:13, color:"#888", borderBottom:"0.5px solid #ddd", width:"32%" }}>Chakra</th>
          {opts.map(o=><th key={o.v} style={{ textAlign:"center", padding:"6px 8px", fontSize:13, color:"#888", borderBottom:"0.5px solid #ddd" }}>{o.l}</th>)}
        </tr>
      </thead>
      <tbody>
        {CHAKRAS.map(ch=>(
          <tr key={ch.slot}>
            <td style={{ padding:"8px", borderBottom:"0.5px solid #eee" }}>
              <span style={{ fontWeight:500 }}>{ch.name}</span><br/>
              <span style={{ fontSize:13, color:"#888" }}>{ch.loc}</span>
            </td>
            {opts.map(o=>(
              <td key={o.v} style={{ textAlign:"center", padding:"8px", borderBottom:"0.5px solid #eee" }}>
                <input type="radio" name={`m${mode}_c${ch.slot}`}
                  checked={chakras[ch.slot]?.[f]===o.v}
                  onChange={()=>{ const a=normalizarChakras(chakras); a[ch.slot]={...a[ch.slot],[f]:o.v}; onChange(a); }} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

const SelectOptions = ({ value, onChange, options, label }) => (
  <select aria-label={label} value={value ?? ""} onChange={e=>onChange(e.target.value)} style={S.input}>
    <option value="">Seleccionar</option>{options.map(o=><option key={o} value={o}>{o}</option>)}
  </select>
);
const EscalaEmocional = ({ value, onChange, label }) => (
  <select aria-label={label} value={value ?? ""} onChange={e=>onChange(e.target.value===""?"":Number(e.target.value))} style={S.input}>
    <option value="">Sin evaluar</option>{Array.from({length:11},(_,i)=><option key={i} value={i}>{i}{i===0?" — Sin malestar":i===10?" — Máximo malestar percibido":""}</option>)}
  </select>
);
const CheckList = ({ items, values, onChange }) => <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,235px),1fr))",gap:8}}>
  {items.map(o=><label key={o} style={{display:"flex",alignItems:"flex-start",gap:7,fontSize:15}}><input type="checkbox" checked={values.includes(o)} onChange={e=>onChange(e.target.checked?[...values,o]:values.filter(x=>x!==o))}/>{o}</label>)}
</div>;
const TipoEmocion = ({ value, onChange, label }) => <select aria-label={label} value={value||""} onChange={e=>onChange(e.target.value)} style={{...S.input,fontSize:14,padding:"7px 5px"}}>
  <option value="">Seleccionar</option>{MAL_GROUPS.map(g=><optgroup key={g.title} label={g.title}>{g.options.map(o=><option key={o}>{o}</option>)}</optgroup>)}<option>Otro (especificar)</option>
</select>;
const ChakraEmocional = ({chakras,onChange}) => {
  const set = (slot,key,val) => {const a=normalizarChakras(chakras);a[slot]={...a[slot],[key]:val};onChange(a)};
  return <div className="eval-wrap"><style>{`
    .eval-wrap{overflow-x:auto}.eval-emocional{width:100%;min-width:680px;border-collapse:collapse;font-size:14px}
    .eval-emocional th,.eval-emocional td{padding:9px 6px;border-bottom:1px solid #eee;vertical-align:top;text-align:left}
    .eval-emocional th{font-size:13px;color:#777}.eval-emocional th:first-child{width:22%}.eval-emocional th:nth-child(2){width:15%}.eval-emocional th:nth-child(3){width:17%}.eval-emocional th:nth-child(4){width:26%}.eval-emocional th:nth-child(5){width:20%}
    @media(max-width:720px){.eval-emocional{min-width:0;display:block}.eval-emocional thead{display:none}.eval-emocional tbody{display:block}.eval-emocional tr{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px;padding:12px;margin-bottom:12px;border:1px solid #ddd;border-radius:10px}.eval-emocional td{display:block;border:none;padding:0;min-width:0}.eval-emocional td:first-child{grid-column:1/-1}.eval-emocional td:not(:first-child):before{content:attr(data-label);display:block;font-size:13px;color:#666;margin-bottom:5px}}
  `}</style><table className="eval-emocional"><thead><tr><th>Chakra</th><th>% info negativa</th><th>Cordones (Sí/No)</th><th>Tipo</th><th>Activación</th></tr></thead><tbody>
  {CHAKRAS.map(ch=>{const a=chakras[ch.slot]||defaultChakra();return <tr key={ch.slot}>
    <td><strong>{ch.name}</strong><div style={{fontSize:13,color:"#888"}}>{ch.loc}</div></td>
    <td data-label="% info negativa"><input aria-label={ch.name+": % info negativa"} type="number" min="0" max="100" step="1" inputMode="numeric" placeholder="0–100" value={a.infoNegativa??""} onChange={e=>{const v=e.target.value;if(v===""||(Number.isInteger(Number(v))&&Number(v)>=0&&Number(v)<=100))set(ch.slot,"infoNegativa",v)}} style={{...S.input,padding:"7px 5px"}}/></td>
    <td data-label="Cordones"><div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{["Sí","No"].map(o=><label key={o} style={{whiteSpace:"nowrap"}}><input type="radio" name={"cordones-"+ch.slot} aria-label={ch.name+": cordones "+o} checked={a.cordones===o} onChange={()=>set(ch.slot,"cordones",o)}/>{o}</label>)}</div></td>
    <td data-label="Tipo"><TipoEmocion label={ch.name+": tipo"} value={a.tipoInfo} onChange={v=>set(ch.slot,"tipoInfo",v)}/>{a.tipoInfo==="Otro (especificar)"&&<input aria-label={ch.name+": otro tipo"} placeholder="Especificar" value={a.otroTipo??""} onChange={e=>set(ch.slot,"otroTipo",e.target.value)} style={{...S.input,marginTop:5}}/>}</td>
    <td data-label="Activación"><select aria-label={ch.name+": activación"} value={a.activ} onChange={e=>set(ch.slot,"activ",e.target.value)} style={{...S.input,fontSize:14,padding:"7px 5px"}}><option value="">Seleccionar</option><option value="sobreactivado">Sobreactivado</option><option value="normal">Normal</option><option value="inhibido">Inhibido</option></select></td>
  </tr>})}</tbody></table></div>;
};
const EmocionalCampos = ({s,up}) => <><div className="prana-notice" style={{fontSize:14,lineHeight:1.5}}>Registro complementario, no diagnóstico clínico. Las experiencias referidas por el consultante se registran sin confirmar su origen o causa.</div>
  <SHead>Motivo de consulta</SHead>
  <Field label="¿Qué te trae a esta sesión?"><Txt value={s.motivo} onChange={v=>up("motivo",v)}/></Field>
  <Field label="Malestares o emociones predominantes">{MAL_GROUPS.map(g=><div key={g.title} style={{margin:"12px 0"}}><div style={{fontSize:14,fontWeight:500,color:"#666",marginBottom:5}}>{g.title}</div><CheckList items={g.options} values={s.malestares} onChange={v=>up("malestares",v)}/></div>)}<CheckList items={["Otro (especificar)"]} values={s.malestares} onChange={v=>up("malestares",v)}/>{s.malestares.includes("Otro (especificar)")&&<Inp value={s.otroMalestar} onChange={v=>up("otroMalestar",v)} placeholder="Otro malestar o emoción"/>}</Field>
  <Row2><Field label="¿Desde cuándo?"><SelectOptions value={s.tiempo} onChange={v=>up("tiempo",v)} options={["Menos de 1 semana","1 a 4 semanas","1 a 3 meses","3 a 6 meses","6 meses a 1 año","Más de 1 año"]}/></Field><Field label="Frecuencia"><SelectOptions value={s.frecuencia} onChange={v=>up("frecuencia",v)} options={["Ocasional","Varias veces por semana","Diariamente","Casi todo el tiempo","Variable"]}/></Field></Row2>
  <Field label="Intensidad del malestar antes de la sesión (0–10)"><EscalaEmocional label="Intensidad del malestar antes de la sesión" value={s.intensidadPre} onChange={v=>up("intensidadPre",v)}/></Field>
  <SHead>Contexto y repercusión</SHead>
  <Field label="¿Qué situaciones lo gatillan o intensifican?"><Txt value={s.empeora} onChange={v=>up("empeora",v)}/></Field>
  <Field label="¿Qué te ayuda a sentirte mejor?"><Txt value={s.alivia} onChange={v=>up("alivia",v)}/></Field>
  <Field label="Ámbitos afectados"><CheckList items={IMPACTOS} values={s.impactos} onChange={v=>up("impactos",v)}/></Field>
  <Field label="Sensaciones físicas asociadas"><Txt value={s.sensaciones} onChange={v=>up("sensaciones",v)} placeholder="Ej.: nudo en la garganta, opresión en pecho, tensión"/></Field>
  <Field label="Recursos personales y red de apoyo"><Txt value={s.recursos} onChange={v=>up("recursos",v)}/></Field>
  <SHead>Antecedentes y apoyo profesional</SHead>
  <Field label="¿Recibe apoyo psicológico o psiquiátrico?"><SelectOptions value={s.apoyoProfesional} onChange={v=>up("apoyoProfesional",v)} options={["Sí","No","Prefiere no responder"]}/></Field>
  <Field label="Antecedentes o diagnóstico informado por un profesional (opcional)"><Txt value={s.diagnostico} onChange={v=>up("diagnostico",v)}/></Field>
  <Field label="Medicamentos o tratamientos actuales (si desea informarlos)"><Txt value={s.medicamentos} onChange={v=>up("medicamentos",v)}/></Field>
  <Field label="Observaciones relevantes o necesidad de derivación"><Txt value={s.derivacion} onChange={v=>up("derivacion",v)}/></Field>
</>;
const BodyMap = ({ marcas, onChange }) => {
  const canvasRef = useRef(null);
  const [colorIdx, setColorIdx] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const last = useRef(null);

  const getPos = (e, canvas) => {
    const r = canvas.getBoundingClientRect();
    const src = e.touches ? e.touches[0] : e;
    return { x:(src.clientX-r.left)*(canvas.width/r.width), y:(src.clientY-r.top)*(canvas.height/r.height) };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0,0,canvas.width,canvas.height);
    drawBody(ctx,canvas.width,canvas.height);
    marcas.forEach(m => {
      ctx.beginPath();
      if (m.type==="dot") { ctx.arc(m.x,m.y,5,0,Math.PI*2); ctx.fillStyle=m.color+"cc"; ctx.fill(); }
      else { ctx.moveTo(m.x1,m.y1); ctx.lineTo(m.x2,m.y2); ctx.strokeStyle=m.color+"cc"; ctx.lineWidth=3; ctx.lineCap="round"; ctx.stroke(); }
    });
  }, [marcas]);

  const drawBody = (ctx,w,h) => {
    ctx.strokeStyle="#999"; ctx.lineWidth=1.5; ctx.fillStyle="#f5f5f5";
    const cx=w/2, sc=h/420;
    ctx.beginPath(); ctx.ellipse(cx,45*sc,28*sc,34*sc,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx-12*sc,77*sc); ctx.lineTo(cx-12*sc,95*sc); ctx.lineTo(cx+12*sc,95*sc); ctx.lineTo(cx+12*sc,77*sc); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(cx-50*sc,95*sc,100*sc,130*sc,8*sc); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(cx-80*sc,95*sc,28*sc,120*sc,8*sc); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(cx+52*sc,95*sc,28*sc,120*sc,8*sc); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx-66*sc,222*sc,14*sc,10*sc,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx+66*sc,222*sc,14*sc,10*sc,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(cx-48*sc,225*sc,42*sc,130*sc,8*sc); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(cx+6*sc,225*sc,42*sc,130*sc,8*sc); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx-27*sc,358*sc,22*sc,10*sc,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx+27*sc,358*sc,22*sc,10*sc,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
  };

  const startDraw = (e) => { e.preventDefault(); const pos=getPos(e,canvasRef.current); setDrawing(true); last.current=pos; onChange([...marcas,{type:"dot",x:pos.x,y:pos.y,color:MARCA_COLORS[colorIdx]}]); };
  const moveDraw = (e) => { e.preventDefault(); if(!drawing||!last.current) return; const pos=getPos(e,canvasRef.current); onChange([...marcas,{type:"line",x1:last.current.x,y1:last.current.y,x2:pos.x,y2:pos.y,color:MARCA_COLORS[colorIdx]}]); last.current=pos; };
  const endDraw = () => { setDrawing(false); last.current=null; };

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12 }}>
      <div style={{ display:"flex", gap:8, flexWrap:"wrap", justifyContent:"center" }}>
        {MARCA_COLORS.map((c,i)=>(
          <button key={i} onClick={()=>setColorIdx(i)} style={{ display:"flex", alignItems:"center", gap:5, padding:"4px 10px", fontSize:14, borderRadius:20,
            border:colorIdx===i?`2px solid ${c}`:"0.5px solid #ccc", background:colorIdx===i?c+"22":"transparent", cursor:"pointer", color:"inherit" }}>
            <span style={{ width:10,height:10,borderRadius:"50%",background:c,display:"inline-block" }}/>{MARCA_LABELS[i]}
          </button>
        ))}
        <button onClick={()=>onChange([])} style={{ padding:"4px 10px",fontSize:14,borderRadius:20,border:"0.5px solid #ccc",background:"transparent",cursor:"pointer",color:"#c0392b" }}>Limpiar</button>
      </div>
      <canvas ref={canvasRef} width={280} height={380}
        style={{ border:"0.5px solid #ddd",borderRadius:12,touchAction:"none",cursor:"crosshair",maxWidth:"100%" }}
        onMouseDown={startDraw} onMouseMove={moveDraw} onMouseUp={endDraw} onMouseLeave={endDraw}
        onTouchStart={startDraw} onTouchMove={moveDraw} onTouchEnd={endDraw} />
      <p style={{ fontSize:13,color:"#aaa" }}>Toca o arrastra para marcar zonas</p>
    </div>
  );
};

const Evolucion = ({ sesiones, etiqueta = "Dolor" }) => {
  if (sesiones.length<2) return <p style={{ fontSize:15,color:"#888",padding:"12px 0" }}>Se necesitan al menos 2 sesiones para ver evolución.</p>;
  return (
    <table style={{ width:"100%",borderCollapse:"collapse",fontSize:15 }}>
      <thead><tr>{["Sesión",etiqueta+" pre",etiqueta+" post","Diferencia"].map(h=>(
        <th key={h} style={{ textAlign:h==="Sesión"?"left":"center",padding:"6px 8px",fontSize:13,color:"#888",borderBottom:"0.5px solid #ddd" }}>{h}</th>
      ))}</tr></thead>
      <tbody>{sesiones.map((s,i)=>{ const diff=escalaValida(s.intensidadPre)&&escalaValida(s.intensidadPost)?Number(s.intensidadPre)-Number(s.intensidadPost):null; return (
        <tr key={i}>
          <td style={{ padding:"8px",borderBottom:"0.5px solid #eee" }}>#{s.numero} · {s.fecha}</td>
          <td style={{ textAlign:"center",padding:"8px",borderBottom:"0.5px solid #eee" }}>{escalaTexto(s.intensidadPre)}</td>
          <td style={{ textAlign:"center",padding:"8px",borderBottom:"0.5px solid #eee" }}>{escalaTexto(s.intensidadPost)}</td>
          <td style={{ textAlign:"center",padding:"8px",borderBottom:"0.5px solid #eee",fontWeight:500,color:diff>0?"#3B6D11":diff<0?"#993C1D":"#888" }}>
            {diff===null?"—":diff>0?`−${diff}`:diff<0?`+${Math.abs(diff)}`:"="}
          </td>
        </tr>
      ); })}</tbody>
    </table>
  );
};

const htmlEsc = v => String(v ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const pdfValor = v => htmlEsc(Array.isArray(v)?v.join(", "):v === true?"Sí":v === false?"No":v === "" || v == null?"—":v);
const pdfCampo = (k,v) => `<div class="campo"><label>${htmlEsc(k)}</label><p>${pdfValor(v)}</p></div>`;
const pdfGrupo = (k,campos) => `<h2>${htmlEsc(k)}</h2><div class="campos">${campos.map(([a,b])=>pdfCampo(a,b)).join("")}</div>`;
const exportarPDF = (consultante, sesion) => {
  const s=normalizarSesion(sesion), psic=esPsicologica(s), titulo=tipoLabel(s);
  const datos=pdfGrupo("Datos personales",[["Edad",consultante.edad],["WhatsApp",consultante.wsp],["Ciudad",consultante.ciudad]]);
  const motivo=psic
    ? pdfGrupo("Motivo de consulta",[["Motivo",s.motivo],["Malestares",s.malestares],["Otro malestar",s.otroMalestar],["Desde cuándo",s.tiempo],["Frecuencia",s.frecuencia],["Intensidad del malestar pre (0–10)",escalaTexto(s.intensidadPre)]])
      +pdfGrupo("Contexto y repercusión",[["Gatillantes",s.empeora],["Qué ayuda",s.alivia],["Ámbitos afectados",s.impactos],["Sensaciones físicas",s.sensaciones],["Red de apoyo",s.recursos]])
      +pdfGrupo("Antecedentes",[["Apoyo psicológico o psiquiátrico",s.apoyoProfesional],["Diagnóstico informado",s.diagnostico],["Medicamentos o tratamientos",s.medicamentos],["Observaciones / derivación",s.derivacion]])
    : pdfGrupo("El dolor",[["Ubicación",s.ubicacion],["Duración",s.tiempo],["Tipo",s.tipo],["Intensidad pre (0–10)",escalaTexto(s.intensidadPre)],["Empeora",s.empeora],["Alivia",s.alivia]])
      +pdfGrupo("Antecedentes",[["Diagnóstico médico",s.diagnostico],["Medicamentos",s.medicamentos],["Tratamientos",s.tratamientos]]);
  const columnas=psic?["Chakra","% info negativa","Cordones","Tipo","Activación"]:["Chakra","Congestión / debilidad","Activación"];
  const chakraRows=CHAKRAS.map(ch=>{const a=s.chakras[ch.slot];const campos=psic?[ch.name,a.infoNegativa===""?"":a.infoNegativa+"%",a.cordones,a.tipoInfo==="Otro (especificar)"?a.otroTipo:a.tipoInfo,a.activ]:[ch.name,a.cong,a.activ];return "<tr>"+campos.map(v=>"<td>"+pdfValor(v)+"</td>").join("")+"</tr>"}).join("");
  const experiencia=pdfGrupo("Experiencia y expectativas",[["Experiencia",s.experiencia],["Expectativas",s.expectativas],["Información adicional",s.otros],...(psic?[["Consentimiento informado de este registro",s.consentimiento]]:[])]);
  const observaciones=pdfGrupo("Observaciones del terapeuta",[["Protocolo",s.protocolo],["Zonas intervenidas",s.zonas],["Observaciones",s.observaciones],["Intensidad post (0–10)",escalaTexto(s.intensidadPost)],...(psic?[["Cómo se siente al finalizar",s.estadoFinal],["Cambios percibidos",s.cambiosPercibidos],["Seguimiento sugerido",s.seguimiento]]:[]),["Próxima sesión",s.proximaSesion],["Indicaciones y acuerdos",s.indicaciones]]);
  const html=`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Ficha · ${htmlEsc(consultante.nombre)}</title>
  <style>body{font:14px Arial,sans-serif;color:#203c4b;padding:18px;max-width:800px;margin:auto}.pdf-brand{border-bottom:3px solid #408c32;padding-bottom:12px;margin-bottom:20px}.pdf-brand strong{font-size:19px;color:#0b5282}.pdf-brand small{display:block;color:#3d852b;letter-spacing:1.5px;font-weight:bold;margin-top:4px}h1{font-size:22px;color:#0b5282}h2{font-size:16px;color:#3d852b;margin:18px 0 8px;border-bottom:1px solid #c8dfc6;padding-bottom:5px;break-after:avoid}.campos{display:grid;grid-template-columns:1fr 1fr;gap:8px 18px}.campo{break-inside:avoid}label{font-size:12px;color:#666}p{margin:3px 0 8px;white-space:pre-wrap;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:6px;border:1px solid #ddd;text-align:left;overflow-wrap:anywhere}th{background:#edf5ec;color:#0b5282}tr{break-inside:avoid}thead{display:table-header-group}@media print{body{padding:0}}</style></head><body>
  <div class="pdf-brand"><strong>Marcelo Santa María</strong><small>SANACIÓN PRÁNICA DE MCKS</small></div><h1>Ficha de sesión — ${htmlEsc(titulo)}</h1><p>Consultante: ${htmlEsc(consultante.nombre)} · Sesión #${htmlEsc(s.numero)} · ${htmlEsc(s.fecha)} · Terapeuta: ${pdfValor(s.terapeuta)}</p>${datos}${motivo}${experiencia}<h2>Evaluación de chakras</h2>
  <table><thead><tr>${columnas.map(v=>"<th>"+htmlEsc(v)+"</th>").join("")}</tr></thead><tbody>${chakraRows}</tbody></table>${observaciones}
  <p style="color:#666;font-size:12px">Documento confidencial · Registro complementario, no diagnóstico clínico.</p><script>window.onload=()=>window.print();<\/script></body></html>`;
  const w=window.open("","_blank");if(!w){alert("Permite las ventanas emergentes para exportar el PDF.");return}w.document.write(html);w.document.close();
};
const STORAGE_KEY="pranica_v2";
const registrosValidos = v => Array.isArray(v) && v.every(c=>c && (typeof c.id==="number"||typeof c.id==="string") && typeof c.nombre==="string" && Array.isArray(c.sesiones) && c.sesiones.every(s=>s && (typeof s.id==="number"||typeof s.id==="string")));
const leerRegistros = () => {
  try {const raw=localStorage.getItem(STORAGE_KEY);const data=raw?JSON.parse(raw):[];if(!registrosValidos(data))throw new Error("Formato no reconocido");return {data,error:""};}
  catch {return {data:[],error:"No se pudieron leer los datos existentes. No se sobrescribirán. Revisa el almacenamiento de este navegador."};}
};
const fusionarRegistros = (actuales,nuevos) => {
  const data=[...actuales];let consultantes=0,sesiones=0,omitidos=0;
  for(const item of nuevos){
    const i=data.findIndex(c=>c.id===item.id);
    if(i<0){data.push(item);consultantes++;sesiones+=item.sesiones.length;continue}
    const actual=data[i];if(actual.nombre!==item.nombre){omitidos++;continue}
    const ids=new Set(actual.sesiones.map(s=>s.id));const porAgregar=[];
    for(const ses of item.sesiones){if(ids.has(ses.id)){omitidos++;continue}ids.add(ses.id);porAgregar.push(ses);sesiones++}
    if(porAgregar.length)data[i]={...actual,sesiones:[...actual.sesiones,...porAgregar]};
  }
  return {data,consultantes,sesiones,omitidos};
};

function Fichas() {
  const [inicio] = useState(leerRegistros);
  const [consultantes, setConsultantes] = useState(inicio.data);
  const [storageError, setStorageError] = useState(inicio.error);
  const [avisoRespaldo, setAvisoRespaldo] = useState("");
  const archivoRef=useRef(null);
  const [vista, setVista] = useState("lista");
  const [cActivo, setCActivo] = useState(null);
  const [sActiva, setSActiva] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [nuevoTipo, setNuevoTipo] = useState("fisica");
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    if(inicio.error||consultantes===inicio.data)return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(consultantes));setStorageError(""); }
    catch {setStorageError("No se pudieron guardar las fichas en este navegador. Descarga un respaldo y revisa el espacio disponible.");}
  }, [consultantes,inicio]);
  const exportarRespaldo = () => {
    const blob=new Blob([JSON.stringify({version:3,consultantes},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="ficha-pranica-respaldo-"+new Date().toISOString().slice(0,10)+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    setAvisoRespaldo("Respaldo descargado. Contiene información confidencial; guárdalo en un lugar protegido.");
  };
  const importarRespaldo = async e => {
    const file=e.target.files?.[0];e.target.value="";if(!file)return;
    try {
      const raw=JSON.parse(await file.text());const data=Array.isArray(raw)?raw:raw.consultantes;
      if(!registrosValidos(data))throw new Error("Formato inválido");
      if(inicio.error)throw new Error("Primero recupera los datos locales existentes");
      const f=fusionarRegistros(consultantes,data);
      if(!window.confirm(`Agregar ${f.consultantes} consultantes y ${f.sesiones} sesiones desde el respaldo. No se reemplazará ninguna ficha existente. ¿Continuar?`))return;
      setConsultantes(f.data);setAvisoRespaldo(`Respaldo importado: ${f.consultantes} consultantes, ${f.sesiones} sesiones añadidas; ${f.omitidos} registros existentes o conflictos omitidos.`);
    }catch(err){setAvisoRespaldo("No se importó el archivo. "+err.message);}
  };

  const upS = (field,val) => setSActiva(s=>({...s,[field]:val}));

  const guardar = () => {
    if (!cActivo||!sActiva||inicio.error) return;
    const next=consultantes.map(c=>{
      if (c.id!==cActivo.id) return c;
      const updated={...c,edad:cActivo.edad,wsp:cActivo.wsp,ciudad:cActivo.ciudad};
      const existe=c.sesiones.find(s=>s.id===sActiva.id);
      updated.sesiones=existe?c.sesiones.map(s=>s.id===sActiva.id?sActiva:s):[...c.sesiones,sActiva];
      return updated;
    });
    try { localStorage.setItem(STORAGE_KEY,JSON.stringify(next));setStorageError(""); } catch {setStorageError("No se pudo guardar esta ficha. Descarga el respaldo antes de cerrar.");setConsultantes(next);return;}
    setConsultantes(next);
    setGuardado(true); setTimeout(()=>setGuardado(false),2000);
  };

  const crearConsultante = () => {
    if (!nuevoNombre.trim()||inicio.error) return;
    const c=defaultConsultante(nuevoNombre.trim());
    setConsultantes(prev=>[...prev,c]);
    setCActivo(c); setSActiva(defaultSesion(nuevoTipo)); setNuevoNombre(""); setNuevoTipo("fisica"); setVista("ficha");
  };

  const nuevaSesion = c => {setCActivo(c);setVista("tipo_sesion");};
  const iniciarSesion = tipo => {if(!cActivo||inicio.error)return;const s=defaultSesion(tipo);s.numero=Math.max(0,...cActivo.sesiones.map(x=>Number(x.numero)||0))+1;setSActiva(s);setVista("ficha");};
  const abrirSesion = (c,s) => { setCActivo(c); setSActiva(normalizarSesion(s)); setVista("ficha"); };
  const eliminarC = (id) => { if(window.confirm("¿Eliminar consultante y todas sus fichas?")) setConsultantes(p=>p.filter(c=>c.id!==id)); };

  const filtrados = consultantes.filter(c=>c.nombre.toLowerCase().includes(busqueda.toLowerCase()));

  if (vista==="lista") return (
    <main className="prana-page prana-list">
      <div className="prana-dashboard-head">
        <div><h1>Fichas de consultantes</h1><p>Registro de sesiones físicas y psicológicas</p></div>
        <Btn label="+ Nuevo consultante" onClick={()=>setVista("nuevo_c")} primary />
      </div>
      <div className="prana-stats"><div><span>Consultantes</span><strong>{consultantes.length}</strong></div><div><span>Sesiones registradas</span><strong>{consultantes.reduce((n,c)=>n+c.sesiones.length,0)}</strong></div></div>
      <section className="prana-records"><div className="prana-tools"><Btn small label="Descargar respaldo" onClick={exportarRespaldo}/><Btn small label="Importar respaldo" onClick={()=>archivoRef.current?.click()}/><input ref={archivoRef} type="file" accept=".json,application/json" hidden onChange={importarRespaldo}/></div>
      {storageError&&<p role="alert" style={{color:"#993C1D",fontSize:14}}>{storageError}</p>}
      {avisoRespaldo&&<p role="status" style={{fontSize:14,color:"#555"}}>{avisoRespaldo}</p>}
      <p className="prana-privacy">Los registros se guardan solo en este navegador. Descarga respaldos privados; aún no hay sincronización ni autenticación.</p>
      <div className="prana-search"><label htmlFor="prana-busqueda">Buscar consultante</label><input id="prana-busqueda" value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Buscar por nombre..." style={S.input} /></div>
      {filtrados.length===0 && <div className="prana-empty"><div className="prana-empty-title">{busqueda?"No se encontraron consultantes":"Aún no hay consultantes"}</div><p>{busqueda?"Prueba con otro nombre.":"Crea tu primer consultante para comenzar a registrar sesiones."}</p>{!busqueda&&<Btn label="Crear consultante" primary onClick={()=>setVista("nuevo_c")}/>}</div>}
      {filtrados.map(c=>(
        <div key={c.id} className="prana-record">
          <div className="prana-record-id"><span className="prana-initials" aria-hidden="true">{c.nombre.trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()).join("")}</span><div><p style={{ fontWeight:700,fontSize:17,margin:0,color:"#0d4e76" }}>{c.nombre}</p><p style={{ fontSize:13,color:"#888",margin:"2px 0 0" }}>{c.edad&&`${c.edad} años · `}{c.ciudad&&`${c.ciudad} · `}{c.sesiones.length} sesión{c.sesiones.length!==1?"es":""}</p></div></div>
          <div className="prana-record-actions" style={{ display:"flex",gap:8,flexWrap:"wrap" }}>
            {c.sesiones.length>0&&<Btn label="Historial" small onClick={()=>{setCActivo(c);setVista("historial");}} />}
            <Btn label="Nueva sesión" small onClick={()=>nuevaSesion(c)} />
            <button title="Eliminar consultante" aria-label={"Eliminar a "+c.nombre} onClick={()=>eliminarC(c.id)} style={{ background:"none",border:"none",cursor:"pointer",color:"#a74c46",fontSize:18,padding:"0 8px",minHeight:38 }}>✕</button>
          </div>
        </div>
      ))}
      </section>
    </main>
  );

  if (vista==="nuevo_c") return (
    <div className="prana-page prana-panel prana-small">
      <button onClick={()=>setVista("lista")} style={{ fontSize:14,color:"#888",background:"none",border:"none",cursor:"pointer",marginBottom:20 }}>← Volver</button>
      <h2>Nuevo consultante</h2>
      <Field label="Nombre completo"><Inp value={nuevoNombre} onChange={setNuevoNombre} placeholder="Nombre y apellidos" /></Field>
      <Field label="Tipo de sesión"><select aria-label="Tipo de sesión" value={nuevoTipo} onChange={e=>setNuevoTipo(e.target.value)} style={S.input}><option value="fisica">Dolencias físicas</option><option value="psicologica">Dolencias psicológicas</option></select></Field>
      <div style={{ display:"flex",gap:10,marginTop:8 }}>
        <Btn label="Cancelar" onClick={()=>setVista("lista")} />
        <Btn label="Crear y completar ficha →" onClick={crearConsultante} primary />
      </div>
    </div>
  );

  if(vista==="tipo_sesion"&&cActivo)return <div className="prana-page prana-panel prana-chooser">
    <Btn small label="← Volver" onClick={()=>setVista(cActivo.sesiones.length?"historial":"lista")}/>
    <h2 style={{fontSize:20,fontWeight:500}}>{cActivo.nombre}</h2><SHead>Tipo de sesión</SHead>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,220px),1fr))",gap:12}}>
      <button className="prana-choice prana-choice-physical" onClick={()=>iniciarSesion("fisica")}><strong>Dolencias físicas</strong><p style={{fontSize:14,color:"#777"}}>Dolor, antecedentes y mapa corporal</p></button>
      <button className="prana-choice prana-choice-emotional" onClick={()=>iniciarSesion("psicologica")}><strong>Dolencias psicológicas</strong><p style={{fontSize:14,color:"#777"}}>Malestares emocionales y evaluación de chakras</p></button>
    </div></div>;
  if (vista==="historial"&&cActivo) {
    const c=consultantes.find(x=>x.id===cActivo.id)||cActivo;
    return (
      <div className="prana-page prana-panel prana-history">
        <button onClick={()=>setVista("lista")} style={{ fontSize:14,color:"#888",background:"none",border:"none",cursor:"pointer",marginBottom:16 }}>← Volver</button>
        <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16,flexWrap:"wrap",gap:8 }}>
          <h2 style={{ fontSize:20,fontWeight:500,margin:0 }}>{c.nombre}</h2>
          <div style={{ display:"flex",gap:8 }}><Btn label="Evolución" small onClick={()=>setVista("evolucion")} /><Btn label="Nueva sesión" small primary onClick={()=>nuevaSesion(c)} /></div>
        </div>
        {c.sesiones.length===0&&<p style={{ fontSize:15,color:"#888" }}>Sin sesiones registradas.</p>}
        {c.sesiones.map((s,i)=>(
          <div key={i} onClick={()=>abrirSesion(c,s)} style={{ border:"0.5px solid #ddd",borderRadius:12,padding:"12px 16px",marginBottom:10,cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
            <div><p style={{ fontWeight:500,fontSize:16,margin:0 }}>Sesión #{s.numero} · {s.fecha} · {tipoLabel(s)}</p><p style={{ fontSize:13,color:"#888",margin:"2px 0 0" }}>{esPsicologica(s)?"Malestar":"Dolor"} pre: {escalaTexto(s.intensidadPre)} → post: {escalaTexto(s.intensidadPost)}{s.protocolo&&` · ${s.protocolo}`}</p></div>
            <span style={{ fontSize:20,color:"#ccc" }}>›</span>
          </div>
        ))}
      </div>
    );
  }

  if (vista==="evolucion"&&cActivo) {
    const c=consultantes.find(x=>x.id===cActivo.id)||cActivo;
    return (
      <div className="prana-page prana-panel prana-history">
        <button onClick={()=>setVista("historial")} style={{ fontSize:14,color:"#888",background:"none",border:"none",cursor:"pointer",marginBottom:16 }}>← Historial</button>
        <h2 style={{ fontSize:20,fontWeight:500,marginBottom:20 }}>Evolución · {c.nombre}</h2>
        <SHead>Dolor por sesión física</SHead><Evolucion sesiones={c.sesiones.filter(s=>!esPsicologica(s))} etiqueta="Dolor" />
        <SHead>Malestar por sesión psicológica</SHead><Evolucion sesiones={c.sesiones.filter(esPsicologica)} etiqueta="Malestar" />
        {c.sesiones.some(s=>s.observaciones)&&<><SHead>Notas por sesión</SHead>{c.sesiones.filter(s=>s.observaciones).map((s,i)=>(
          <div key={i} style={{ marginBottom:12 }}><p style={{ fontSize:13,color:"#888",margin:"0 0 2px" }}>Sesión #{s.numero} · {s.fecha}</p><p style={{ fontSize:15 }}>{s.observaciones}</p></div>
        ))}</>}
      </div>
    );
  }

  if (vista==="ficha"&&sActiva&&cActivo) return (
    <div className={"prana-page prana-panel prana-form "+(esPsicologica(sActiva)?"prana-form-emocional":"prana-form-fisica")}>
      <div className="prana-form-header">
        <div>
          <button onClick={()=>setVista(cActivo?.sesiones?.length?"historial":"lista")} style={{ fontSize:14,color:"#888",background:"none",border:"none",cursor:"pointer",display:"block",marginBottom:4 }}>← Volver</button>
          <h1 style={{margin:0}}>{cActivo.nombre}</h1>
          <p className={"prana-session-label "+(esPsicologica(sActiva)?"emocional":"fisica")}>Sesión #{sActiva.numero} · {tipoLabel(sActiva)}</p>
        </div>
        <div style={{ display:"flex",gap:8 }}>
          <Btn label="Exportar PDF" small onClick={()=>exportarPDF(cActivo,sActiva)} />
          <button onClick={guardar} style={{ padding:"8px 20px",fontSize:15,fontWeight:700,borderRadius:8,cursor:"pointer",border:"none",background:guardado?"#237d6d":"#3d852b",color:"#fff",transition:"background .3s" }}>{guardado?"✓ Guardado":"Guardar"}</button>
        </div>
      </div>

      <SHead>Datos de la sesión</SHead>
      <Row2><Field label="Fecha"><Inp value={sActiva.fecha} onChange={v=>upS("fecha",v)} /></Field><Field label="Terapeuta"><Inp value={sActiva.terapeuta} onChange={v=>upS("terapeuta",v)} placeholder="Nombre" /></Field></Row2>

      <SHead>Datos personales</SHead>
      <Row2><Field label="Edad"><Inp value={cActivo.edad} onChange={v=>setCActivo(c=>({...c,edad:v}))} placeholder="Ej: 34" /></Field><Field label="WhatsApp"><Inp value={cActivo.wsp} onChange={v=>setCActivo(c=>({...c,wsp:v}))} placeholder="+56 9 XXXX XXXX" /></Field></Row2>
      <Field label="Ciudad"><Inp value={cActivo.ciudad} onChange={v=>setCActivo(c=>({...c,ciudad:v}))} /></Field>

      {esPsicologica(sActiva)?<EmocionalCampos s={sActiva} up={upS}/>:<>
      <SHead>El dolor</SHead>
      <Field label="¿Dónde se ubica el dolor?" hint="Ej: espalda baja, cuello, rodilla derecha"><Inp value={sActiva.ubicacion} onChange={v=>upS("ubicacion",v)} /></Field>
      <Row2>
        <Field label="¿Hace cuánto tiempo?"><Sel value={sActiva.tiempo} onChange={v=>upS("tiempo",v)}><option value="">Seleccionar</option>{["Menos de 1 mes","1 a 3 meses","3 a 6 meses","6 meses a 1 año","Más de 1 año","Más de 5 años"].map(o=><option key={o}>{o}</option>)}</Sel></Field>
        <Field label="¿Cómo es el dolor?"><Sel value={sActiva.tipo} onChange={v=>upS("tipo",v)}><option value="">Seleccionar</option>{["Continuo (siempre presente)","Intermitente (va y viene)","Solo en ciertas posiciones","Solo con movimiento"].map(o=><option key={o}>{o}</option>)}</Sel></Field>
      </Row2>
      <Field label="Intensidad actual del dolor"><Scale value={sActiva.intensidadPre} onChange={v=>upS("intensidadPre",v)} min={1} /></Field>
      <Row2><Field label="¿Qué empeora el dolor?" hint="Ej: frío, estrés"><Inp value={sActiva.empeora} onChange={v=>upS("empeora",v)} /></Field><Field label="¿Qué alivia el dolor?" hint="Ej: calor, descanso"><Inp value={sActiva.alivia} onChange={v=>upS("alivia",v)} /></Field></Row2>

      <SHead>Antecedentes</SHead>
      <Row2><Field label="Diagnóstico médico" hint="Si tiene"><Inp value={sActiva.diagnostico} onChange={v=>upS("diagnostico",v)} /></Field><Field label="Medicamentos"><Inp value={sActiva.medicamentos} onChange={v=>upS("medicamentos",v)} /></Field></Row2>
      <Field label="Tratamientos previos o actuales">
        <div style={{ display:"flex",flexDirection:"column",gap:6 }}>
          {["Kinesiología / fisioterapia","Acupuntura","Medicina convencional","Otras terapias complementarias","Ninguno"].map(t=>(
            <label key={t} style={{ display:"flex",alignItems:"center",gap:8,fontSize:15,cursor:"pointer" }}>
              <input type="checkbox" checked={sActiva.tratamientos.includes(t)} onChange={e=>{ const a=e.target.checked?[...sActiva.tratamientos,t]:sActiva.tratamientos.filter(x=>x!==t); upS("tratamientos",a); }} />{t}
            </label>
          ))}
        </div>
      </Field>

      </>}
      <SHead>Experiencia y expectativas</SHead>
      <Field label="¿Ha recibido sanación pránica antes?"><Sel value={sActiva.experiencia} onChange={v=>upS("experiencia",v)}><option value="">Seleccionar</option>{["Sí, sesiones individuales","Sí, sesiones grupales","Sí, ambas","No, es mi primera vez"].map(o=><option key={o}>{o}</option>)}</Sel></Field>
      <Field label="¿Qué espera lograr?"><Txt value={sActiva.expectativas} onChange={v=>upS("expectativas",v)} placeholder="Resultado que le gustaría obtener" /></Field>
      <Field label="¿Algo más que quiera compartir?"><Txt value={sActiva.otros} onChange={v=>upS("otros",v)} placeholder="Información relevante para su sanación" /></Field>

      {esPsicologica(sActiva)&&<label style={{fontSize:15,display:"flex",alignItems:"flex-start",gap:8}}><input type="checkbox" checked={sActiva.consentimiento} onChange={e=>upS("consentimiento",e.target.checked)}/>La persona comprende que la sesión es complementaria y acepta este registro.</label>}
      {esPsicologica(sActiva)?<><SHead>Evaluación de chakras</SHead><ChakraEmocional chakras={sActiva.chakras} onChange={v=>upS("chakras",v)}/></>:<>
      <SHead>Evaluación de chakras — congestión / debilidad<Pill label="Congestión" type="congestion" /><Pill label="Normal" type="normal" /><Pill label="Debilidad" type="debilidad" /></SHead>
      <ChakraTable chakras={sActiva.chakras} onChange={v=>upS("chakras",v)} mode={1} />

      <SHead>Evaluación de chakras — activación<Pill label="Sobreactivado" type="sobreactivado" /><Pill label="Normal" type="normal" /><Pill label="Inhibido" type="inhibido" /></SHead>
      <ChakraTable chakras={sActiva.chakras} onChange={v=>upS("chakras",v)} mode={2} />

      <SHead>Mapa corporal</SHead>
      <p style={{ fontSize:14,color:"#888",marginBottom:12 }}>Marca las zonas de trabajo en el cuerpo del consultante.</p>
      <BodyMap marcas={sActiva.marcasCuerpo} onChange={v=>upS("marcasCuerpo",v)} />
      </>}

      <SHead>Observaciones del terapeuta</SHead>
      <div className="prana-notes">
        <Field label="Protocolo aplicado"><Inp value={sActiva.protocolo} onChange={v=>upS("protocolo",v)} placeholder={esPsicologica(sActiva)?"Protocolo utilizado":"Ej: Protocolo alivio del dolor — espalda baja"} /></Field>
        <Field label="Zonas intervenidas"><Inp value={sActiva.zonas} onChange={v=>upS("zonas",v)} placeholder="Ej: chakra básico, plexo solar, ajna" /></Field>
        <Field label="Observaciones durante la sesión"><Txt value={sActiva.observaciones} onChange={v=>upS("observaciones",v)} placeholder="Hallazgos energéticos, reacciones, cambios perceptibles..." /></Field>
        {esPsicologica(sActiva)?<><Field label="Intensidad del malestar después de la sesión (0–10)"><EscalaEmocional label="Intensidad del malestar después de la sesión" value={sActiva.intensidadPost} onChange={v=>upS("intensidadPost",v)}/></Field>
        <Field label="¿Cómo expresa sentirse al finalizar?"><Txt value={sActiva.estadoFinal} onChange={v=>upS("estadoFinal",v)}/></Field><Field label="Cambios percibidos por el consultante"><Txt value={sActiva.cambiosPercibidos} onChange={v=>upS("cambiosPercibidos",v)}/></Field><Field label="Seguimiento sugerido"><SelectOptions value={sActiva.seguimiento} onChange={v=>upS("seguimiento",v)} options={["Por acordar","Sesión complementaria","Continuar atención profesional","Derivación a profesional de salud"]}/></Field></>:<Field label="Intensidad del dolor post-sesión"><Scale value={sActiva.intensidadPost} onChange={v=>upS("intensidadPost",v)} /></Field>}
        <Row2><Field label="Próxima sesión recomendada"><Inp value={sActiva.proximaSesion} onChange={v=>upS("proximaSesion",v)} placeholder="Ej: en 3 días" /></Field><Field label="Indicaciones para el consultante"><Inp value={sActiva.indicaciones} onChange={v=>upS("indicaciones",v)} placeholder="Reposo, hidratación, etc." /></Field></Row2>
      </div>

      {esPsicologica(sActiva)&&<p style={{fontSize:13,color:"#666"}}>Si aparece una situación que requiere atención urgente, priorizar el acceso a servicios de salud y apoyo profesional.</p>}
      {storageError&&<p role="alert" style={{color:"#993C1D"}}>{storageError}</p>}
      <div style={{ display:"flex",justifyContent:"flex-end",gap:10,marginTop:24 }}>
        <Btn label="Exportar PDF" onClick={()=>exportarPDF(cActivo,sActiva)} />
        <button onClick={guardar} style={{ padding:"10px 28px",fontSize:16,fontWeight:700,borderRadius:8,cursor:"pointer",border:"none",background:guardado?"#237d6d":"#3d852b",color:"#fff",transition:"background .3s" }}>{guardado?"✓ Guardado":"Guardar ficha"}</button>
      </div>
    </div>
  );

  return null;
}


const BRAND_CSS = "\n:root{--prana-blue:#0b4f7e;--prana-green:#3d852b;--prana-teal:#278c87;--prana-ink:#243f4d;--prana-line:#d6e1e2;--prana-bg:#f3f5f3}\nbody{margin:0;background:var(--prana-bg)}\n.prana-app{min-height:100vh;color:var(--prana-ink);font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",Arial,sans-serif;font-size:16px;line-height:1.5}\n.prana-app *, .prana-app *:before,.prana-app *:after{box-sizing:border-box}\n.prana-app button,.prana-app input,.prana-app textarea,.prana-app select{font:inherit}\n.prana-app button{transition:background .16s,border-color .16s,box-shadow .16s;max-width:100%}\n.prana-app button:not(:disabled):hover{filter:brightness(.96)}\n.prana-app button:focus-visible,.prana-app input:focus-visible,.prana-app select:focus-visible,.prana-app textarea:focus-visible{outline:3px solid #76b7b0;outline-offset:2px}\n.prana-app input[type=radio],.prana-app input[type=checkbox],.prana-app input[type=range]{accent-color:var(--prana-green)}\n.prana-app input[type=radio],.prana-app input[type=checkbox]{width:17px;height:17px;flex:none;margin:3px 3px 0 0}\n.prana-app select{min-height:42px;max-width:100%}\n.prana-app input:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=file]){min-height:42px}\n.prana-app h1,.prana-app h2,.prana-app h3{color:var(--prana-blue);line-height:1.22;letter-spacing:-.025em}\n.prana-app h1{font-size:clamp(25px,4vw,34px);font-weight:750;margin:0 0 5px}\n.prana-app h2{font-size:25px!important;font-weight:700!important}\n.prana-brand-header{background:#fff;border-top:5px solid transparent;border-image:linear-gradient(90deg,#0877aa 0%,#218b89 50%,#469835 100%) 1;border-bottom:1px solid var(--prana-line);box-shadow:0 1px 5px #153c4310}\n.prana-brand-inner{max-width:1120px;margin:auto;padding:23px 25px;display:flex;align-items:center;justify-content:space-between;gap:20px}\n.prana-brand{display:flex;align-items:center;gap:14px;min-width:0}\n.prana-mark{width:52px;height:52px;flex:none;position:relative;display:block}\n.prana-ray{position:absolute;left:22px;top:0;width:8px;height:16px;border-radius:8px;transform-origin:4px 26px}\n.prana-center{position:absolute;left:21px;top:21px;width:10px;height:10px;background:#0a5586;transform:rotate(45deg);border-radius:1px}\n.prana-brand-text{border-left:1px solid #a9b9be;padding-left:14px;min-width:0}\n.prana-brand-name{font-size:clamp(19px,3.2vw,29px);font-weight:800;line-height:1.15;letter-spacing:-.04em;color:#0b4f7e}\n.prana-brand-sub{font-size:clamp(10px,1.6vw,12px);color:#3d852b;font-weight:750;letter-spacing:.16em;margin-top:4px;line-height:1.35}\n.prana-brand-context{font-size:13px;color:#58717b;border-left:1px solid #dde5e5;padding-left:20px;white-space:nowrap}\n.prana-page{width:calc(100% - 36px);max-width:1054px;margin:34px auto 64px}\n.prana-dashboard-head{display:flex;justify-content:space-between;align-items:center;gap:18px;flex-wrap:wrap;margin-bottom:22px}\n.prana-dashboard-head p{margin:7px 0 0;color:#62767e;font-size:16px}\n.prana-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:22px}\n.prana-stats>div{border:1px solid #dce6e4;background:#fff;padding:17px 20px;border-radius:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;box-shadow:0 2px 8px #16414a07;border-left:4px solid #288c87}\n.prana-stats>div:nth-child(2){border-left-color:#4b9634}\n.prana-stats span{color:#536c76;font-size:14px;font-weight:600}.prana-stats strong{font-size:27px;line-height:1;color:var(--prana-blue);font-variant-numeric:tabular-nums}\n.prana-records,.prana-panel{background:#fff;border:1px solid #dce5e3;border-radius:16px;box-shadow:0 8px 26px #23484a09}\n.prana-records{padding:22px}\n.prana-tools{display:flex;flex-wrap:wrap;gap:9px;justify-content:flex-end;margin-bottom:13px}\n.prana-privacy{font-size:13px;color:#526f78;background:#f1f6f6;border-radius:8px;padding:10px 13px;margin:0 0 20px;border-left:3px solid #278c87}\n.prana-search{display:grid;gap:7px;margin-bottom:17px}.prana-search label{color:#244653;font-weight:650;font-size:14px}\n.prana-empty{text-align:center;padding:43px 16px 38px;border:1px dashed #c4d4d4;border-radius:12px;background:#f8faf9}\n.prana-empty-title{font-size:19px;font-weight:700;color:var(--prana-blue)}.prana-empty p{margin:7px auto 18px;color:#658087;font-size:15px;max-width:440px}\n.prana-record{border:1px solid #dce5e3;border-radius:12px;padding:15px;margin-bottom:9px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}\n.prana-record:hover{border-color:#92bcb6;background:#fbfdfc}.prana-record-id{display:flex;align-items:center;gap:12px;min-width:0;overflow-wrap:anywhere}\n.prana-initials{display:grid;place-items:center;flex:none;width:43px;height:43px;font-size:15px;font-weight:750;border-radius:10px;background:#e9f3f1;color:#1e7473}\n.prana-panel{padding:28px 32px;max-width:920px}.prana-small{max-width:520px}.prana-chooser{max-width:700px}.prana-history{max-width:830px}\n.prana-form-fisica{max-width:850px}.prana-form-emocional{max-width:1080px}\n.prana-form-header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;padding:0 0 19px;margin:0 0 16px;border-bottom:1px solid #d8e6e4}\n.prana-session-label{font-size:13px;font-weight:650;display:inline-block;color:#0c5b86;background:#e9f2f8;border-radius:6px;padding:4px 9px;margin:7px 0 0}\n.prana-session-label.emocional{color:#286d57;background:#e8f4e9}\n.prana-field label{overflow-wrap:anywhere}.prana-section-head{line-height:1.5;display:flex;align-items:center;gap:5px;flex-wrap:wrap}\n.prana-notice,.prana-notes{background:#f2f7f5;border:1px solid #d6e6e1;border-radius:11px;padding:15px}\n.prana-notice{border-left:4px solid #278c87;color:#466b72}.prana-notes{padding:20px}\n.prana-choice{border:1px solid #bcd3df;border-top:4px solid #1675a5;border-radius:12px;padding:24px;background:#f4f9fc;text-align:left;font-size:17px;cursor:pointer;min-height:137px;color:#0b4f7e}\n.prana-choice-emotional{border-color:#bedac2;border-top-color:#3d852b;background:#f3f8f1;color:#337128}\n.prana-choice p{margin:8px 0 0!important;color:#536c76!important}.prana-choice strong{font-size:19px}\n.prana-app .prana-chakra-table,.prana-app .eval-emocional{border:1px solid #d7e5e2;border-collapse:separate!important;border-spacing:0;border-radius:10px;overflow:hidden}\n.prana-app .prana-chakra-table th,.prana-app .eval-emocional th{background:#e8f2ef;color:#155477!important;font-weight:750;font-size:14px!important;padding:12px 9px!important}\n.prana-app .prana-chakra-table td,.prana-app .eval-emocional td{padding:13px 8px!important}\n.prana-app .prana-chakra-table tbody tr:nth-child(even),.prana-app .eval-emocional tbody tr:nth-child(even){background:#f6f9f8}\n.prana-app .prana-chakra-table tbody tr:hover,.prana-app .eval-emocional tbody tr:hover{background:#edf5f2}\n.prana-app .prana-chakra-table td:first-child span:first-child,.prana-app .eval-emocional td:first-child strong{color:#164d6a;font-weight:650!important}\n.prana-app canvas{max-width:100%;height:auto!important;border:1px solid #d4e1df;border-radius:10px;background:#fff}\n.prana-app button[style*=\"background: none\"]{color:#396b83}\n@media(max-width:720px){.prana-brand-inner{padding:17px 16px}.prana-brand-context{display:none}.prana-mark{transform:scale(.9);margin:-3px}.prana-brand{gap:9px}.prana-brand-text{padding-left:10px}.prana-page{width:calc(100% - 22px);margin:19px auto 32px}.prana-panel,.prana-records{padding:17px 14px;border-radius:12px}.prana-stats{gap:8px}.prana-stats>div{padding:12px 10px}.prana-stats span{font-size:12px}.prana-stats strong{font-size:23px}.prana-dashboard-head{gap:14px}.prana-dashboard-head>button{width:100%}.prana-tools{justify-content:flex-start}.prana-tools button{flex:1}.prana-form-header h1{font-size:26px}.prana-form-header>div:last-child{flex-wrap:wrap;flex-shrink:0}.prana-app .eval-emocional{border:none!important;border-radius:0!important;overflow:visible}.prana-app .eval-emocional tbody tr{padding:12px;border:1px solid #d1e1de;box-shadow:0 2px 6px #123f4010;background:#fff}.prana-app .eval-emocional td{padding:0!important}.prana-app .prana-chakra-table th{font-size:11px!important;padding:7px 3px!important;word-break:normal}.prana-app .prana-chakra-table td{padding:9px 4px!important;font-size:14px}.prana-app .prana-chakra-table td:first-child{width:40%}.prana-section-head{margin-top:24px!important}.prana-notes{padding:13px}}\n@media(prefers-reduced-motion:reduce){.prana-app *{transition:none!important}}\n";
const BrandMark = () => <span className="prana-mark" aria-hidden="true">{["#0874ac","#0874ac","#278c87","#4a9734","#397c2e","#4a9734","#278c87","#0874ac"].map((color,i)=><i className="prana-ray" key={i} style={{backgroundColor:color,transform:"rotate("+i*45+"deg)"}}/>)}<i className="prana-center"/></span>;
export default function App(){return <div className="prana-app"><style>{BRAND_CSS}</style><header className="prana-brand-header"><div className="prana-brand-inner"><div className="prana-brand"><BrandMark/><div className="prana-brand-text"><div className="prana-brand-name">Marcelo Santa María</div><div className="prana-brand-sub">SANACIÓN PRÁNICA de MCKS</div></div></div><div className="prana-brand-context">Fichas de atención</div></div></header><Fichas/></div>}
