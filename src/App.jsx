import { BrowserRouter, Navigate, Route, Routes, NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import { LayoutDashboard, FolderKanban, ListChecks, Users, ShieldCheck, Settings, ScrollText, BarChart3, LogOut, Menu, Search, Bell, Eye, EyeOff } from "lucide-react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import api from "./services/api";

function Protected({ children, adminOnly=false }) {
  const { user } = useAuth();
  if (!localStorage.getItem("pms_token") || !user) return <Navigate to="/login" replace />;
  if (adminOnly && !user.roles?.includes("ADMIN")) return <Navigate to="/" replace />;
  return children;
}

function Login() {
  const { login, user } = useAuth();
  const [form,setForm]=useState({username:"",password:""}); const [show,setShow]=useState(false); const [loading,setLoading]=useState(false); const [error,setError]=useState("");
  if (user) return <Navigate to="/" replace />;
  const submit=async(e)=>{e.preventDefault();setError("");setLoading(true);try{await login(form.username,form.password);window.location.href="/";}catch(x){setError(x.response?.data?.message||"Invalid username or password");}finally{setLoading(false);}};
  return <main className="login-page"><section className="login-card"><div className="brand-mark">P</div><h1>Welcome back</h1><p>Sign in to your workspace</p>{error&&<div className="alert">{error}</div>}<form onSubmit={submit}><label>Username or email<input value={form.username} onChange={e=>setForm({...form,username:e.target.value})} required /></label><label>Password<div className="password-field"><input type={show?"text":"password"} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required/><button type="button" onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label><button className="primary" disabled={loading}>{loading?"Signing in...":"Sign in"}</button></form></section></main>;
}

function Shell() {
  const { user,logout }=useAuth(); const [collapsed,setCollapsed]=useState(false);
  const admin=user?.roles?.includes("ADMIN");
  const links=[["Dashboard","/","",LayoutDashboard],["Projects","/projects","",FolderKanban],["Tasks","/tasks","",ListChecks],["Reports","/reports","",BarChart3]];
  if(admin) links.push(["Users","/users","",Users],["Roles & Permissions","/roles","",ShieldCheck],["System Settings","/settings","",Settings],["Audit Logs","/audit","",ScrollText]);
  return <div className={`app-shell ${collapsed?"collapsed":""}`}><aside><div className="side-brand"><div className="brand-mark small">P</div>{!collapsed&&<strong>Project PMS</strong>}</div><nav>{links.map(([label,path,_,Icon])=><NavLink key={path} to={path} end={path==="/"}><Icon size={19}/>{!collapsed&&<span>{label}</span>}</NavLink>)}</nav></aside><div className="main-area"><header><button className="icon-button" onClick={()=>setCollapsed(!collapsed)}><Menu size={20}/></button><div className="top-search"><Search size={16}/><input placeholder="Search..." /></div><button className="icon-button"><Bell size={19}/></button><div className="profile"><div className="avatar">{user?.fullName?.[0]||"U"}</div><span>{user?.fullName}</span><button onClick={logout} title="Logout"><LogOut size={17}/></button></div></header><div className="content"><Routes><Route path="/" element={<Dashboard/>}/><Route path="/projects" element={<Projects/>}/><Route path="/tasks" element={<Tasks/>}/><Route path="/reports" element={<Reports/>}/><Route path="/users" element={<Protected adminOnly><UsersPage/></Protected>}/><Route path="/roles" element={<Protected adminOnly><Roles/></Protected>}/><Route path="/settings" element={<Protected adminOnly><SettingsPage/></Protected>}/><Route path="/audit" element={<Protected adminOnly><Audit/></Protected>}/></Routes></div></div></div>;
}

function PageTitle({title,subtitle,action}){return <div className="page-title"><div><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>}
function Stat({label,value,tone="blue"}){return <div className={`stat ${tone}`}><span>{label}</span><strong>{value??0}</strong></div>}

function Dashboard(){
 const {user}=useAuth();const [d,setD]=useState({});
 useEffect(()=>{api.get(user?.roles?.includes("ADMIN")?"/api/dashboard/admin":"/api/dashboard/user").then(r=>setD(r.data.data)).catch(()=>{});},[user]);
 const isAdmin=user?.roles?.includes("ADMIN");
 return <><PageTitle title={isAdmin?"Admin Dashboard":"My Dashboard"} subtitle="Overview of workspace activity"/><div className="stats-grid">{isAdmin?<><Stat label="Total users" value={d.totalUsers}/><Stat label="Active projects" value={d.activeProjects} tone="green"/><Stat label="Completed tasks" value={d.completedTasks} tone="purple"/><Stat label="Overdue tasks" value={d.overdueTasks} tone="orange"/></>:<><Stat label="Assigned projects" value={d.assignedProjects}/><Stat label="Assigned tasks" value={d.assignedTasks} tone="green"/><Stat label="In progress" value={d.inProgressTasks} tone="purple"/><Stat label="Completed" value={d.completedTasks} tone="orange"/></>}</div><div className="panel-grid"><section className="panel"><h3>Recent tasks</h3><Table headers={["Title","Status"]} rows={(d.recentTasks||[]).map(t=>[t.title,t.status])}/></section><section className="panel"><h3>Recent projects</h3><Table headers={["Name","Status"]} rows={(d.recentProjects||[]).map(p=>[p.name,p.status])}/></section></div></>;
}

function Table({headers,rows}){return <div className="table-wrap"><table><thead><tr>{headers.map(h=> <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length?rows.map((r,i)=><tr key={i}>{r.map((c,j)=><td key={j}>{typeof c==="string"&&["COMPLETED","ACTIVE","OPEN"].includes(c)?<span className="badge">{c}</span>:c}</td>)}</tr>):<tr><td colSpan={headers.length} className="empty">No records found</td></tr>}</tbody></table></div>}

function Projects(){
 const [rows,setRows]=useState([]);const [users,setUsers]=useState([]);const [open,setOpen]=useState(false);const [form,setForm]=useState({name:"",code:"",description:"",projectType:"SOFTWARE",priority:"MEDIUM",status:"PLANNED",startDate:"",endDate:"",estimatedHours:0});
 const load=()=>api.get("/api/projects").then(r=>setRows(r.data.data));useEffect(()=>{load();api.get("/api/users").then(r=>setUsers(r.data.data)).catch(()=>{});},[]);
 const create=async(e)=>{e.preventDefault();await api.post("/api/projects",form);setOpen(false);load();};
 const archive=async(id)=>{if(confirm("Archive this project?")){await api.delete(`/api/projects/${id}`);load();}};
 return <><PageTitle title="Projects" subtitle="Plan and manage project delivery" action={<button className="primary small" onClick={()=>setOpen(true)}>New project</button>}/><section className="panel"><Table headers={["Code","Name","Status","Progress","Actions"]} rows={rows.map(p=>[p.code,p.name,<span className="badge">{p.status}</span>,`${p.progress||0}%`,<button className="link" onClick={()=>archive(p.id)}>Archive</button>])}/></section>{open&&<Modal title="Create project" close={()=>setOpen(false)}><form className="form-grid" onSubmit={create}><Field label="Project name"><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></Field><Field label="Project code"><input value={form.code} onChange={e=>setForm({...form,code:e.target.value})} required/></Field><Field label="Status"><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>PLANNED</option><option>ACTIVE</option><option>ON_HOLD</option><option>COMPLETED</option></select></Field><Field label="Priority"><select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select></Field><Field label="Start date"><input type="date" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})}/></Field><Field label="End date"><input type="date" value={form.endDate} onChange={e=>setForm({...form,endDate:e.target.value})}/></Field><Field label="Description" wide><textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></Field><button className="primary wide">Create project</button></form></Modal>}</>;
}

function Field({label,children,wide=false}){return <label className={wide?"wide":""}>{label}{children}</label>}
function Modal({title,close,children}){return <div className="modal-backdrop"><div className="modal"><div className="modal-head"><h2>{title}</h2><button onClick={close}>×</button></div>{children}</div></div>}

function Tasks(){
 const [rows,setRows]=useState([]);const [projects,setProjects]=useState([]);const [users,setUsers]=useState([]);const [open,setOpen]=useState(false);const [form,setForm]=useState({code:"",title:"",description:"",taskType:"Development",priority:"Medium",status:"OPEN",startDate:"",endDate:"",estimatedHours:0,projectId:"",assignedUserId:""});
 const load=()=>api.get("/api/tasks").then(r=>setRows(r.data.data));
 useEffect(()=>{load();api.get("/api/projects").then(r=>setProjects(r.data.data)).catch(()=>{});api.get("/api/users").then(r=>setUsers(r.data.data)).catch(()=>{});},[]);
 const create=async(e)=>{e.preventDefault();await api.post("/api/tasks",{...form,projectId:Number(form.projectId),assignedUserId:form.assignedUserId?Number(form.assignedUserId):null});setOpen(false);load();};
 const changeStatus=async(row,status)=>{await api.patch(`/api/tasks/${row.id}/status`,{status});load();};
 return <><PageTitle title="Tasks" subtitle="Track assignments and delivery" action={<button className="primary small" onClick={()=>setOpen(true)}>New task</button>}/><section className="panel"><Table headers={["Code","Title","Project","Assignee","Status","Actions"]} rows={rows.map(t=>[t.code,t.title,t.project?.name,t.assignedUser?.fullName||"Unassigned",<span className="badge">{t.status}</span>,<select className="inline-select" value={t.status} onChange={e=>changeStatus(t,e.target.value)}><option>OPEN</option><option>TO_DO</option><option>IN_PROGRESS</option><option>ON_HOLD</option><option>IN_REVIEW</option><option>COMPLETED</option><option>CANCELLED</option></select>])}/></section>{open&&<Modal title="Create task" close={()=>setOpen(false)}><form className="form-grid" onSubmit={create}><Field label="Task code"><input value={form.code} onChange={e=>setForm({...form,code:e.target.value})} required/></Field><Field label="Task title"><input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required/></Field><Field label="Project"><select value={form.projectId} onChange={e=>setForm({...form,projectId:e.target.value})} required><option value="">Select project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Assignee"><select value={form.assignedUserId} onChange={e=>setForm({...form,assignedUserId:e.target.value})}><option value="">Unassigned</option>{users.map(u=><option key={u.id} value={u.id}>{u.fullName}</option>)}</select></Field><Field label="Type"><select value={form.taskType} onChange={e=>setForm({...form,taskType:e.target.value})}>{["Development","Bug Fix","Testing","Documentation","Research","Meeting","Maintenance","Other"].map(v=><option key={v}>{v}</option>)}</select></Field><Field label="Priority"><select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></Field><Field label="Start date"><input type="date" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})}/></Field><Field label="End date"><input type="date" value={form.endDate} onChange={e=>setForm({...form,endDate:e.target.value})}/></Field><Field label="Description" wide><textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></Field><button className="primary wide">Create task</button></form></Modal>}</>;
}

function UsersPage(){
 const [rows,setRows]=useState([]);const [roles,setRoles]=useState([]);const [open,setOpen]=useState(false);
 const [form,setForm]=useState({employeeId:"",fullName:"",username:"",email:"",password:"",phone:"",department:"",designation:"",active:true,joiningDate:"",roleNames:["USER"]});
 const load=()=>api.get("/api/users").then(r=>setRows(r.data.data));
 useEffect(()=>{load();api.get("/api/roles").then(r=>setRoles(r.data.data)).catch(()=>{});},[]);
 const create=async(e)=>{e.preventDefault();await api.post("/api/users",form);setOpen(false);load();};
 const toggle=async(u)=>{await api.patch(`/api/users/${u.id}/status`,{active:!u.active});load();};
 return <><PageTitle title="Users" subtitle="Onboard and manage accounts" action={<button className="primary small" onClick={()=>setOpen(true)}>Add user</button>}/><section className="panel"><Table headers={["Employee","Name","Username","Department","Status","Actions"]} rows={rows.map(u=>[u.employeeId||"-",u.fullName,u.username,u.department||"-",<span className="badge">{u.active?"ACTIVE":"INACTIVE"}</span>,<button className="link" onClick={()=>toggle(u)}>{u.active?"Deactivate":"Activate"}</button>])}/></section>{open&&<Modal title="Create user" close={()=>setOpen(false)}><form className="form-grid" onSubmit={create}><Field label="Employee ID"><input value={form.employeeId} onChange={e=>setForm({...form,employeeId:e.target.value})}/></Field><Field label="Full name"><input value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})} required/></Field><Field label="Username"><input value={form.username} onChange={e=>setForm({...form,username:e.target.value})} required/></Field><Field label="Email"><input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required/></Field><Field label="Password"><input type="password" minLength={8} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required/></Field><Field label="Phone"><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></Field><Field label="Department"><input value={form.department} onChange={e=>setForm({...form,department:e.target.value})}/></Field><Field label="Designation"><input value={form.designation} onChange={e=>setForm({...form,designation:e.target.value})}/></Field><Field label="Role"><select value={form.roleNames[0]} onChange={e=>setForm({...form,roleNames:[e.target.value]})}>{["USER","PROJECT_MANAGER","ADMIN"].map(r=><option key={r}>{r}</option>)}</select></Field><Field label="Joining date"><input type="date" value={form.joiningDate} onChange={e=>setForm({...form,joiningDate:e.target.value})}/></Field><button className="primary wide">Create user</button></form></Modal>}</>;
}

function Roles(){
 const [roles,setRoles]=useState([]);const [permissions,setPermissions]=useState([]);
 const load=()=>api.get("/api/roles").then(r=>setRoles(r.data.data));
 useEffect(()=>{load();api.get("/api/permissions").then(r=>setPermissions(r.data.data)).catch(()=>{});},[]);
 const [name,setName]=useState("");
 const create=async(e)=>{e.preventDefault();await api.post("/api/roles",{name,permissionIds:[]});setName("");load();};
 return <><PageTitle title="Roles & Permissions" subtitle="Configure role-based access"/><div className="panel-grid"><section className="panel"><h3>Roles</h3><form className="inline-form" onSubmit={create}><input placeholder="Role name" value={name} onChange={e=>setName(e.target.value)} required/><button className="primary small">Create</button></form><div className="role-list">{roles.map(r=><div key={r.id}><strong>{r.name}</strong><span>{r.permissions?.length||0} permissions</span><button className="link" onClick={async()=>{if(r.name!=="ADMIN"&&confirm("Delete this role?")){await api.delete(`/api/roles/${r.id}`);load();}}}>Delete</button></div>)}</div></section><section className="panel"><h3>Available permissions</h3><Table headers={["Permission"]} rows={permissions.map(p=>[p.name])}/></section></div></>;
}

function Reports(){
 const [kind,setKind]=useState("projects");const [rows,setRows]=useState([]);
 const load=(v)=>api.get(`/api/reports/${v}`).then(r=>setRows(Array.isArray(r.data.data)?r.data.data:[]));
 useEffect(()=>load(kind),[kind]);
 const exportJson=()=>{const blob=new Blob([JSON.stringify(rows,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`${kind}-report.json`;a.click();};
 return <><PageTitle title="Reports" subtitle="Operational and project insights" action={<button className="secondary small" onClick={exportJson}>Export JSON</button>}/><div className="filters"><select value={kind} onChange={e=>setKind(e.target.value)}><option value="projects">Project summary</option><option value="tasks">Task summary</option><option value="users">User workload</option><option value="overdue-tasks">Overdue tasks</option><option value="project-progress">Project progress</option></select></div><section className="panel"><Table headers={rows[0]?Object.keys(rows[0]):["Report"]} rows={rows.map(r=>Object.values(r))}/></section></>;
}

function Audit(){
 const [rows,setRows]=useState([]);useEffect(()=>api.get("/api/audit-logs").then(r=>setRows(r.data.data)).catch(()=>{}),[]);
 return <><PageTitle title="Audit Logs" subtitle="Security and application activity"/><section className="panel"><Table headers={["Action","Module","Description","User","Time"]} rows={rows.map(a=>[a.action,a.module,a.description,a.userName||"-",a.createdAt])}/></section></>;
}

function SettingsPage(){
 const [form,setForm]=useState({applicationName:"Project PMS",companyName:"",defaultTimeZone:"UTC",dateFormat:"yyyy-MM-dd",timeFormat:"HH:mm",passwordPolicy:"Strong",sessionTimeoutMinutes:60});
 const save=async(e)=>{e.preventDefault();await api.put("/api/settings",form);alert("Settings saved");};
 useEffect(()=>api.get("/api/settings").then(r=>r.data.data&&setForm(r.data.data)).catch(()=>{}),[]);
 return <><PageTitle title="System Settings" subtitle="Configure application defaults"/><section className="panel settings-panel"><form className="form-grid" onSubmit={save}><Field label="Application name"><input value={form.applicationName||""} onChange={e=>setForm({...form,applicationName:e.target.value})}/></Field><Field label="Company name"><input value={form.companyName||""} onChange={e=>setForm({...form,companyName:e.target.value})}/></Field><Field label="Default time zone"><input value={form.defaultTimeZone||""} onChange={e=>setForm({...form,defaultTimeZone:e.target.value})}/></Field><Field label="Date format"><input value={form.dateFormat||""} onChange={e=>setForm({...form,dateFormat:e.target.value})}/></Field><Field label="Time format"><input value={form.timeFormat||""} onChange={e=>setForm({...form,timeFormat:e.target.value})}/></Field><Field label="Session timeout (minutes)"><input type="number" value={form.sessionTimeoutMinutes||60} onChange={e=>setForm({...form,sessionTimeoutMinutes:Number(e.target.value)})}/></Field><button className="primary wide">Save settings</button></form></section></>;
}

export default function App() {
  return <BrowserRouter><Routes><Route path="/login" element={<Login/>}/><Route path="/*" element={<Protected><Shell/></Protected>}/></Routes></BrowserRouter>;
}
