import React,{useEffect,useMemo,useState}from'react';
import{MapContainer,GeoJSON,Marker,Popup,useMap}from'react-leaflet';import{geoJSON as leafletGeoJSON,divIcon}from'leaflet';
import{Search,Zap,MapPin,RefreshCw,Globe,Smartphone,CreditCard,PlugZap,ExternalLink,AlertCircle,Map as MapIcon,MousePointerClick,Navigation}from'lucide-react';
const API='https://script.google.com/macros/s/AKfycbzP-W9WJii1AdlsdzztFnoARjlh4UpPBdnk-mXpGAODzzTTOBb8F7UT3trxSxNDMWI/exec';
const GEO='https://raw.githubusercontent.com/ytolosa/mapas-colombia/main/output/geojson/col_departamentos_inset_nacional.geojson';
const D=['Todos los departamentos','Amazonas','Antioquia','Arauca','Atlántico','Bogotá D.C.','Bolívar','Boyacá','Caldas','Caquetá','Casanare','Cauca','Cesar','Chocó','Córdoba','Cundinamarca','Guainía','Guaviare','Huila','La Guajira','Magdalena','Meta','Nariño','Norte de Santander','Putumayo','Quindío','Risaralda','San Andrés y Providencia','Santander','Sucre','Tolima','Valle del Cauca','Vaupés','Vichada'];
const clean=v=>String(v??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.,]/g,'').trim();
const ALIASES={bogota:'Bogotá D.C.','bogota dc':'Bogotá D.C.','bogota d c':'Bogotá D.C.','bogota distrito capital':'Bogotá D.C.','boyaca':'Boyacá','atlantico':'Atlántico','san andres':'San Andrés y Providencia','san andres providencia':'San Andrés y Providencia','san andres y providencia':'San Andrés y Providencia','norte santander':'Norte de Santander','valle':'Valle del Cauca'};
const norm=v=>{const s=clean(v);return ALIASES[s]||D.find(x=>clean(x)===s)||String(v??'').trim()};
const fname=f=>{let p=f?.properties||{};for(let k of ['DPTO_CNMBR','dpto_cnmbre','departamento','DEPARTAMENTO','NOMBRE_DPT','nom_dep','NAME_1','name','NOMBRE','nombre'])if(p[k])return norm(p[k]);let vals=Object.values(p).filter(v=>typeof v==='string'&&v.length>3);return norm(vals.find(v=>D.some(x=>clean(x)===clean(v)))||vals[0]||'')};

const pick=(o,...keys)=>{for(const k of keys){if(o?.[k]!==undefined&&o[k]!==null&&String(o[k]).trim()!=='')return o[k]}return ''};
function coordsFromMaps(url){
 const u=String(url||'');
 let m=u.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
 if(!m)m=u.match(/[!&]3d(-?\d+(?:\.\d+)?)[!&]4d(-?\d+(?:\.\d+)?)/);
 if(!m)m=u.match(/[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?)[,%2C]+(-?\d+(?:\.\d+)?)/i);
 return m?{lat:Number(m[1]),lng:Number(m[2])}:null;
}
function stationData(raw){
 const mapsUrl=pick(raw,'Google_Maps_URL','Google Maps URL','Maps_URL','Ubicacion_Google_Maps','mapsUrl','URL_Google_Maps');
 const parsed=coordsFromMaps(mapsUrl);
 const lat=Number(pick(raw,'Latitud','Latitude','lat','LATITUD')||parsed?.lat);
 const lng=Number(pick(raw,'Longitud','Longitude','lng','LONGITUD')||parsed?.lng);
 return {
  id:String(pick(raw,'ID_ESTACION','ID','id')||`${pick(raw,'Nombre_estacion','Nombre','name')}-${lat}-${lng}`),
  nombre:String(pick(raw,'Nombre_estacion','Nombre','name')||'Estación de carga'),
  operador:String(pick(raw,'Operador','Empresa','operator')||'Independiente'),
  departamento:norm(pick(raw,'Departamento','departamento')),
  municipio:String(pick(raw,'Municipio','municipio')||''),
  direccion:String(pick(raw,'Direccion','Dirección','direccion')||''),
  lat,lng,mapsUrl:String(mapsUrl||''),
  conector:String(pick(raw,'Tipo_conector','Conector','conector')||''),
  potencia:String(pick(raw,'Potencia_kW','Potencia','potencia')||''),
  acceso:String(pick(raw,'Acceso','Tipo_acceso','acceso')||''),
  estado:String(pick(raw,'Estado','estado')||'Activa'),
  observaciones:String(pick(raw,'Observaciones','observaciones')||'')
 };
}
function isValidStation(s){return Number.isFinite(s.lat)&&Number.isFinite(s.lng)&&s.lat>=-5&&s.lat<=14&&s.lng>=-83&&s.lng<=-65&&String(s.estado).toLowerCase()!=='inactiva'}

function visibleStationCount(stations,dept){return stations.filter(s=>dept===D[0]||s.departamento===dept).length}
function jsonp(){return new Promise((ok,no)=>{let cb='__evcc'+Date.now(),s=document.createElement('script'),t=setTimeout(()=>done(Error('La API no respondió a tiempo.')),15000);function done(e,d){clearTimeout(t);delete window[cb];s.remove();e?no(e):ok(d)}window[cb]=d=>done(null,d);s.onerror=()=>done(Error('No se pudo conectar con Google Apps Script.'));s.src=API+'?callback='+cb;document.body.appendChild(s)})}
function Card({a,dept}){let cov=(a.coberturas||[]).filter(c=>norm(c.departamento)===dept&&String(c.estado).toLowerCase()==='activa'),ds=[...new Set((a.coberturas||[]).map(c=>norm(c.departamento)))],links=[['Sitio web',a.web,Globe],['Android',a.android,Smartphone],['iOS',a.ios,Smartphone]].filter(x=>x[1]),logo=/^https?:\/\//i.test(a.logo||'');return <article className="card"><div className="top"><div className="logo">{logo?<img src={a.logo} alt="Logo" onError={e=>e.currentTarget.style.display='none'}/>:<b>{(a.operador||a.nombre||'EV').slice(0,3).toUpperCase()}</b>}</div><div className="brand"><h3>{a.nombre}</h3><small>{a.operador}</small></div><span className={'status '+(String(a.estado).toLowerCase()==='activa'?'active':'')}>{a.estado||'Sin estado'}</span></div>{a.descripcion&&<p className="desc">{a.descripcion}</p>}<div className="chips">{a.tipoCarga&&<span><PlugZap size={14}/>{a.tipoCarga}</span>}{a.mediosPago&&<span><CreditCard size={14}/>{a.mediosPago.split('\n').join(' · ')}</span>}</div>{dept!=='Todos los departamentos'&&<div className="coverage"><MapPin size={15}/>{cov.length?`${cov[0].estaciones||'—'} estaciones reportadas en ${dept}`:`Sin cobertura activa registrada en ${dept}`}</div>}<p className="sub"><b>Departamentos reportados:</b> {ds.join(' · ')||'Sin información'}</p>{a.funciones&&<p className="sub"><b>Funciones:</b> {a.funciones}</p>}<div className="links">{links.map(([n,u,I])=><a key={n} href={u} target="_blank" rel="noreferrer"><I size={14}/>{n}<ExternalLink size={12}/></a>)}</div></article>}
function FitColombia({geo}){const map=useMap();useEffect(()=>{if(!geo)return;const bounds=leafletGeoJSON(geo).getBounds();if(bounds.isValid())map.fitBounds(bounds,{padding:[18,18],maxZoom:6})},[geo,map]);return null}

function DepartmentLabels({geo}){
 const labels=useMemo(()=>{if(!geo?.features)return[];return geo.features.map((f,i)=>{try{const b=leafletGeoJSON(f).getBounds();return{name:fname(f),position:b.getCenter(),key:i}}catch{return null}}).filter(Boolean)},[geo]);
 return <>{labels.map(x=><Marker key={x.key} position={x.position} interactive={false} keyboard={false} icon={divIcon({className:'department-label',html:`<span>${x.name}</span>`,iconSize:[110,18],iconAnchor:[55,9]})}/>)}</>;
}
function MapPanel({geo,loading,error,counts,selected,onSelect,stations}){
 let style=f=>{let n=counts[clean(fname(f))]||0,s=fname(f)===selected;return{fillColor:s?'#f59e0b':n?'#48b99a':'#dce7e9',weight:s?2.5:1,color:s?'#9a5b08':'#78939a',opacity:1,fillOpacity:s ? 0.95 : n ? 0.88 : 0.72}};
 let each=(f,l)=>{let n=fname(f);l.bindTooltip(`${n}${counts[clean(n)]?` · ${counts[clean(n)]} registro(s) de cobertura`:' · Sin cobertura registrada'}`,{sticky:true});l.on({click:()=>onSelect(n)})};
 const visibleStations=stations.filter(s=>selected===D[0]||s.departamento===selected);const stationIcon=divIcon({className:'station-marker',html:'<span></span>',iconSize:[18,18],iconAnchor:[9,9]});
 return <section className="map-section"><div className="map-heading"><div><div className="kicker"><MapIcon size={15}/> COBERTURA GEOGRÁFICA</div><h2>Explora Colombia por departamento</h2><p>Los nombres aparecen directamente en el mapa. Selecciona un departamento para filtrar aplicaciones y estaciones.</p></div><div className="legend"><span><i className="dot yes"/>Cobertura de apps</span><span><i className="dot no"/>Sin cobertura</span><span><i className="dot sel"/>Seleccionado</span><span><i className="station-dot"/>Estación física</span></div></div>
 <div className="map-frame">{loading&&<div className="map-state">Cargando mapa de Colombia...</div>}{error&&<div className="map-state">No fue posible cargar la cartografía. Puedes usar el selector de departamentos.</div>}{geo&&<MapContainer center={[4.5,-73.5]} zoom={5} minZoom={4} maxZoom={7} scrollWheelZoom={false} className="colombia-map" preferCanvas={true}><FitColombia geo={geo}/><GeoJSON key={selected+Object.keys(counts).length} data={geo} style={style} onEachFeature={each}/><DepartmentLabels geo={geo}/>{visibleStations.filter(isValidStation).map(s=><Marker key={s.id} position={[s.lat,s.lng]} icon={stationIcon}><Popup><div className="station-popup"><b>{s.nombre}</b><br/>{s.operador}<br/>{[s.municipio,s.departamento].filter(Boolean).join(', ')}{s.potencia&&<><br/>Potencia: {s.potencia} kW</>}{s.conector&&<><br/>Conector: {s.conector}</>}{s.mapsUrl&&<><br/><a href={s.mapsUrl} target="_blank" rel="noreferrer">Abrir en Google Maps</a></>}</div></Popup></Marker>)}</MapContainer>}</div>
 <div className="map-hint"><MousePointerClick size={14}/> Haz clic en un departamento para filtrar. Los marcadores indican estaciones físicas registradas.</div></section>
}
export default function App(){let[data,setData]=useState(null),[err,setErr]=useState(''),[busy,setBusy]=useState(true),[dept,setDept]=useState(D[0]),[q,setQ]=useState(''),[stamp,setStamp]=useState(''),[geo,setGeo]=useState(null),[gBusy,setGBusy]=useState(true),[gErr,setGErr]=useState('');
async function refresh(){setBusy(true);setErr('');try{let d=await jsonp();if(!d?.ok)throw Error(d?.error||'Respuesta no válida');setData(d);setStamp(new Date().toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'}))}catch(e){setErr(e.message)}finally{setBusy(false)}}
useEffect(()=>{refresh();let id=setInterval(refresh,60000);return()=>clearInterval(id)},[]);
useEffect(()=>{let stop=false;fetch(GEO).then(r=>{if(!r.ok)throw Error('Error al descargar cartografía');return r.json()}).then(j=>{if(!stop)setGeo(j)}).catch(e=>{if(!stop)setGErr(e.message)}).finally(()=>{if(!stop)setGBusy(false)});return()=>{stop=true}},[]);
let apps=useMemo(()=>(data?.aplicaciones||[]).filter(a=>(!q||[a.nombre,a.operador,a.descripcion,a.funciones].join(' ').toLowerCase().includes(q.toLowerCase()))&&(dept===D[0]||(a.coberturas||[]).some(c=>norm(c.departamento)===dept&&String(c.estado).toLowerCase()==='activa'))),[data,q,dept]);
let active=(data?.aplicaciones||[]).filter(a=>String(a.estado).toLowerCase()==='activa').length;
let stations=useMemo(()=>(data?.estaciones||[]).map(stationData).filter(isValidStation),[data]);
let counts=useMemo(()=>{let m={};(data?.aplicaciones||[]).forEach(a=>(a.coberturas||[]).filter(c=>String(c.estado).toLowerCase()==='activa').forEach(c=>{let k=clean(norm(c.departamento));m[k]=(m[k]||0)+1}));return m},[data]);
let choose=n=>{let x=norm(n);setDept(D.includes(x)?x:D[0])};
return <><header><div className="wrap"><div className="eyebrow"><Zap size={15}/> DIRECTORIO NACIONAL DE MOVILIDAD ELÉCTRICA</div><h1>EV Charging <em>Colombia</em></h1><p>Encuentra aplicaciones y plataformas para localizar y utilizar estaciones de carga para vehículos eléctricos en Colombia.</p><div className="meta">● Directorio conectado <span>Actualización automática cada 60 segundos</span></div></div></header><main className="wrap"><section className="stats stats-four"><div><b>{data?.totalAplicaciones??'—'}</b><span>Aplicaciones</span></div><div><b>{active}</b><span>Activas</span></div><div><b>{data?.totalCoberturas??'—'}</b><span>Registros de cobertura</span></div><div><b>{stations.length}</b><span>Estaciones físicas</span></div></section><section className="tools"><label><Search size={18}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar aplicación u operador..."/></label><select value={dept} onChange={e=>setDept(e.target.value)}>{D.map(x=><option key={x}>{x}</option>)}</select><button onClick={refresh} disabled={busy}><RefreshCw size={15}/>{busy?'Actualizando':'Actualizar'}</button></section><MapPanel geo={geo} loading={gBusy} error={gErr} counts={counts} selected={dept} onSelect={choose} stations={stations}/><div className="heading"><div><h2>Aplicaciones de carga</h2><p>{apps.length} resultado(s) {dept===D[0]?'en Colombia':'en '+dept}</p></div><small>{stamp?'Última consulta: '+stamp:'Conectando...'}</small></div>{err&&<div className="error"><AlertCircle/>{err}<button onClick={refresh}>Reintentar</button></div>}{busy&&!data&&<div className="empty">Cargando directorio...</div>}{!busy&&data&&!apps.length&&<div className="empty">No encontramos aplicaciones con esos filtros.</div>}<div className="grid">{apps.map(a=><Card key={a.id} a={a} dept={dept}/>)}</div>
<section className="stations-list"><div className="heading"><div><h2>Estaciones de carga independientes</h2><p>Puntos físicos que pueden operar sin una aplicación propia.</p></div><small>{visibleStationCount(stations,dept)} estación(es)</small></div>
{stations.filter(s=>dept===D[0]||s.departamento===dept).length===0?<div className="empty">Todavía no hay estaciones independientes registradas para este filtro.</div>:<div className="grid">{stations.filter(s=>dept===D[0]||s.departamento===dept).map(s=><article className="card station-card" key={s.id}><div className="top"><div className="logo station-logo"><MapPin/></div><div className="brand"><h3>{s.nombre}</h3><small>{s.operador}</small></div><span className="status active">{s.estado}</span></div><p className="sub">{[s.direccion,s.municipio,s.departamento].filter(Boolean).join(' · ')}</p><div className="chips">{s.potencia&&<span><Zap size={14}/>{s.potencia} kW</span>}{s.conector&&<span><PlugZap size={14}/>{s.conector}</span>}{s.acceso&&<span>{s.acceso}</span>}</div>{s.mapsUrl&&<div className="links"><a href={s.mapsUrl} target="_blank" rel="noreferrer"><Navigation size={14}/>Abrir en Google Maps<ExternalLink size={12}/></a></div>}</article>)}</div>}</section><footer><b>EV CHARGING COLOMBIA</b><span>Cartografía departamental: MGN 2025 del DANE, distribuida por mapas-colombia. Mapa base © OpenStreetMap contributors. Verifica disponibilidad, tarifas y condiciones directamente con cada proveedor.</span></footer></main></>}
