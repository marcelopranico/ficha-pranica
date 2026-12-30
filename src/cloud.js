import {createClient} from "@supabase/supabase-js";
import {useEffect,useRef,useState} from "react";
// Publishable client key only; RLS and MFA are enforced on the database.
const sb=createClient("https://rfmtvpgykjjkfzozmovg.supabase.co","sb_publishable_XgG4p57YgjQBNjpJ7HkrKw_PtkXFNez",{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});
export const preview=window.location.hostname!=="ficha-pranica.vercel.app";
const idKey=v=>JSON.stringify(v);
const clone=v=>JSON.parse(JSON.stringify(v));
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const equal=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
const strip=c=>{const {sesiones,...payload}=c;return payload;};
const checked=({data,error})=>{if(error)throw error;return data;};
export const openStore=async()=>{
 const raw=checked(await sb.rpc("pranica_read"));
 const patients=new Map(raw.consultantes.map(c=>[c.record_id,c]));
 const sessions=new Map(raw.sesiones.map(s=>[JSON.stringify([s.consultante_id,s.record_id]),s]));
 const records=()=>Array.from(patients.values()).filter(c=>!c.archived).map(c=>({...clone(c.payload),sesiones:Array.from(sessions.values()).filter(s=>s.consultante_id===c.record_id).map(s=>clone(s.payload)).sort((a,b)=>(Number(a.numero)||0)-(Number(b.numero)||0))}));
 let initial=records();
 return {initial,async save(next){
  const changes=[];const seen=new Set(),seenS=new Set();
  for(const c of next){
   const id=idKey(c.id);if(seen.has(id))throw Error("Identificador de consultante duplicado.");seen.add(id);
   const old=patients.get(id),payload=strip(c);
   if(old?.archived)throw Error("Este consultante está archivado. No se reemplazará.");
   if(!old||!equal(payload,old.payload))changes.push({kind:"consultante",id,payload,expected:old?.revision??null,archived:false});
   for(const s of c.sesiones){const sid=idKey(s.id),k=JSON.stringify([id,sid]);if(seenS.has(k))throw Error("Identificador de sesión duplicado.");seenS.add(k);const prev=sessions.get(k);if(!prev||!equal(s,prev.payload))changes.push({kind:"sesion",parent:id,id:sid,payload:s,expected:prev?.revision??null});}
   }
   for(const [id,c] of patients)if(!c.archived&&!seen.has(id))changes.push({kind:"consultante",id,payload:c.payload,expected:c.revision,archived:true});
   if(changes.length)checked(await sb.rpc("pranica_commit",{p_changes:changes}));
   for(const ch of changes){const row={record_id:ch.id,payload:clone(ch.payload),revision:(ch.expected??0)+1};if(ch.kind==="consultante")patients.set(ch.id,{...row,archived:ch.archived});else sessions.set(JSON.stringify([ch.parent,ch.id]),{...row,consultante_id:ch.parent});}
 }};
};
export function CloudGate({children}){
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[stage,setStage]=useState("login"),[code,setCode]=useState(""),[factor,setFactor]=useState(null),[qr,setQr]=useState(""),[secret,setSecret]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[store,setStore]=useState(null);
 const lock=useRef(false);
 const reset=()=>{setStore(null);setStage("login");setPassword("");setCode("");setFactor(null);setQr("");setSecret("");};
 useEffect(()=>{const {data:{subscription}}=sb.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT")reset();});return()=>subscription.unsubscribe();},[]);
 const logout=async()=>{reset();await sb.auth.signOut({scope:"local"});};
 useEffect(()=>{if(stage!=="ready")return;let timer;const renew=()=>{clearTimeout(timer);timer=setTimeout(()=>{logout();},15*60*1000);};const events=["pointerdown","keydown","touchstart"];events.forEach(e=>window.addEventListener(e,renew));renew();return()=>{clearTimeout(timer);events.forEach(e=>window.removeEventListener(e,renew));};},[stage]);
 const run=async fn=>{if(lock.current)return;lock.current=true;setBusy(true);setError("");try{await fn();}catch(e){setError(e?.code==="42501"?"Esta cuenta no tiene permiso para acceder a las fichas.":"No se pudo completar la operación. Revisa tus datos, conexión o código de seguridad e intenta de nuevo.");}finally{lock.current=false;setBusy(false);}};
 const enter=async()=>{const level=checked(await sb.auth.mfa.getAuthenticatorAssuranceLevel());if(level.currentLevel!=="aal2")throw Error("MFA requerido");const next=await openStore();setStore(next);setStage("ready");setCode("");setQr("");setSecret("");};
 const login=e=>{e.preventDefault();run(async()=>{checked(await sb.auth.signInWithPassword({email:email.trim(),password}));setPassword("");const f=checked(await sb.auth.mfa.listFactors());const verified=f.totp.find(x=>x.status==="verified");if(verified){setFactor(verified.id);setStage("verify");}else setStage("enroll");});};
 const enroll=()=>run(async()=>{const f=checked(await sb.auth.mfa.enroll({factorType:"totp",friendlyName:"Alivia el Dolor "+Date.now()}));setFactor(f.id);setQr(f.totp.qr_code);setSecret(f.totp.secret);setStage("verify");});
 const verify=e=>{e.preventDefault();run(async()=>{checked(await sb.auth.mfa.challengeAndVerify({factorId:factor,code:code.trim()}));await enter();});};
 if(stage==="ready"&&store)return children(store,logout);
 return <main className="prana-page prana-panel prana-small"><h1>Acceso privado</h1>{preview&&<p role="status">Versión de prueba: utiliza únicamente información ficticia.</p>}<p>Solo está autorizada la cuenta del terapeuta.</p>{error&&<p role="alert" style={{color:"#993C1D"}}>{error}</p>}
 {stage==="login"?<form onSubmit={login}><label>Correo electrónico<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} style={field}/></label><label>Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} style={field}/></label><button style={button} disabled={busy}>{busy?"Conectando…":"Iniciar sesión"}</button></form>:stage==="enroll"?<><p>Configura un autenticador TOTP en tu teléfono para proteger las fichas.</p><button disabled={busy} onClick={enroll} style={button}>Configurar verificación en dos pasos</button></>:<form onSubmit={verify}>{qr&&<><p>Escanea este código con tu aplicación autenticadora. Si usas el mismo teléfono, puedes añadir manualmente la clave.</p><img src={qr} alt="Código QR de verificación" style={{display:"block",width:180,maxWidth:"100%"}}/><details><summary>Mostrar clave manual</summary><p style={{overflowWrap:"anywhere"}}>{secret}</p></details></>}<label>Código de 6 dígitos<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e=>setCode(e.target.value)} style={field}/></label><button style={button} disabled={busy}>{busy?"Verificando…":"Verificar y acceder"}</button></form>}
 {stage!=="login"&&<button disabled={busy} style={{marginTop:15}} onClick={logout}>Cancelar y cerrar sesión</button>}</main>;
}
const field={width:"100%",padding:"12px",margin:"6px 0 16px",border:"1px solid #bccdce",borderRadius:8,boxSizing:"border-box",fontSize:16};
const button={padding:"12px 20px",background:"#438c2e",color:"white",border:0,borderRadius:8,fontWeight:700,fontSize:16,cursor:"pointer"};
