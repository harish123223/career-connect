// Isolated sandbox for trying the portal. No requests, credentials or real
// accounts are used. Session data stays in this tab when switching roles.
const key = 'cc_demo_v1';
const now = () => new Date().toISOString();
const roles = {jobseeker:'/dashboard',recruiter:'/recruiter/dashboard',admin:'/admin/dashboard'};
if(window.location.pathname.replace(/\/$/,'')==='/demo'){
  sessionStorage.setItem('cc_demo_role','jobseeker');
  history.replaceState(null,'',roles.jobseeker);
}
export const demoRole = sessionStorage.getItem('cc_demo_role');
export function switchDemo(role) {
  if (roles[role]) sessionStorage.setItem('cc_demo_role',role);
  else { Object.keys(roles).forEach(r=>sessionStorage.removeItem('cc_saved_'+r)); sessionStorage.removeItem('cc_demo_role'); sessionStorage.removeItem(key); }
  window.location.assign(roles[role] || '/');
}

function initialData() {
  const users = [
    {_id:'jobseeker',name:'Anu Kumar',role:'jobseeker',email:'anu@example.test',resume:'/example-resume.txt',skills:['React','JavaScript','SQL']},
    {_id:'recruiter',name:'Dev Rao',role:'recruiter',companyName:'Orbit Labs',email:'dev@example.test'},
    {_id:'admin',name:'Demo Admin',role:'admin',email:'admin@example.test'}
  ].map(u=>({...u,isActive:true,createdAt:now()}));
  const jobs = [
    ['React Developer','Chennai','React,JavaScript,CSS','Technology','Full-time'],
    ['Full Stack Intern','Coimbatore','Node.js,React,SQL','Technology','Internship'],
    ['Data Analyst','Bengaluru','Python,Excel,SQL','Technology','Full-time'],
    ['UI Designer','Remote','Figma,Prototyping,UI','Design','Remote'],
    ['Java Developer','Hyderabad','Java,Spring Boot,MySQL','Technology','Full-time'],
    ['Digital Marketing Associate','Chennai','SEO,Analytics,Content Marketing','Marketing','Full-time']
  ].map(([title,location,skills,category,jobType],i)=>({
    _id:'sample-'+i,title,company:'Orbit Labs',location,skills:skills.split(','),category,jobType,
    experience:'Fresher',openings:2,isActive:true,createdAt:now(),createdBy:'recruiter',
    description:'Join our team as a '+title+'. Work with a mentor to deliver small projects, document results and present your work at weekly reviews.',
    requirements:'Practical experience with '+skills.split(',').join(', ')+'. A college project or internship is welcome.',
    salary:{display:jobType==='Internship'?'₹15,000 / month':'₹4–6 lakh / year'}
  }));
  return {users,jobs,applications:[],notifications:[],messages:[]};
}
const db = demoRole ? JSON.parse(sessionStorage.getItem(key) || 'null') || initialData() : null;
const store = () => sessionStorage.setItem(key,JSON.stringify(db));
const byId = (list,id) => list.find(item=>item._id===id);
export const demoUser = demoRole ? byId(db.users,demoRole) : null;
function fail(message) {throw Object.assign(new Error(message),{response:{status:400,data:{message}}});}
function notify(userId,message,link) {
  db.notifications.unshift({_id:crypto.randomUUID(),userId,message,link,type:'application',createdAt:now(),isRead:false});
}
export function demoSend(receiver,content) {
  const message={_id:crypto.randomUUID(),sender:demoRole,receiver,content,createdAt:now(),read:false};
  db.messages.push(message);
  store();
  return message;
}
function jobView(job) {
  return {...job,createdBy:byId(db.users,job.createdBy),applicationCount:db.applications.filter(a=>a.jobId===job._id).length};
}
function applicationView(a) {
  return {...a,userId:byId(db.users,a.userId),jobId:byId(db.jobs,a.jobId),recruiterId:byId(db.users,a.recruiterId)};
}
const matches=(s,q)=>String(s).toLowerCase().includes(String(q||'').toLowerCase());
function request(method,url,body,params) {
  const parts=url.split('/');
  const id=parts.at(-1);
  const job=byId(db.jobs,id);
  const user=byId(db.users,parts[3]);
  if(url==='/auth/profile'){
    if(method==='put'){
      for (const [field,value] of body.entries()){
        if (typeof value!=='string') fail('Demo mode uses a sample resume. Sign in to upload personal files.');
        demoUser[field]=['skills','education','experience'].includes(field)?JSON.parse(value):value;
      }
    }
    return {user:demoUser};
  }
  if(url==='/jobs/my') return {jobs:db.jobs.filter(j=>j.createdBy===demoRole).map(jobView)};
  if(url==='/jobs' && method==='post'){
    const created={...body,_id:crypto.randomUUID(),createdBy:demoRole,isActive:true,createdAt:now()};
    db.jobs.unshift(created);return {job:jobView(created)};
  }
  if(url==='/jobs'||url==='/jobs/featured'||url==='/admin/jobs'){
    let rows=db.jobs.filter(j=>(j.isActive||url.startsWith('/admin')) &&
      matches([j.title,j.company,j.skills,j.description].join(' '),params.search) && matches(j.location,params.location) &&
      ['category','experience','jobType'].every(k=>!params[k]||params[k]==='All'||params[k]===j[k]));
    if(params.sortBy==='oldest')rows.reverse();
    if(params.sortBy==='salary')rows.sort((a,b)=>(b.salary?.min||0)-(a.salary?.min||0));
    const limit=url.endsWith('featured')?6:Number(params.limit||12);
    const start=(Number(params.page||1)-1)*limit;
    return {jobs:rows.slice(start,start+limit).map(jobView),total:rows.length,pages:Math.ceil(rows.length/limit)};
  }
  if(url.startsWith('/jobs/')||url.startsWith('/admin/job/')){
    if(!job)fail('Job no longer available.');
    if(method==='delete'){
      db.jobs=db.jobs.filter(j=>j!==job);db.applications=db.applications.filter(a=>a.jobId!==id);return {};
    }
    if(method==='put')Object.assign(job,body);
    return {job:jobView(job)};
  }
  if(url.startsWith('/applications/apply/')){
    if(!job?.isActive)fail('This job is closed.');
    if(db.applications.some(a=>a.jobId===id&&a.userId===demoRole))fail('Already applied.');
    const entry={_id:crypto.randomUUID(),jobId:id,userId:demoRole,recruiterId:job.createdBy,coverLetter:body.get('coverLetter'),resume:demoUser.resume,status:'Applied',statusUpdatedAt:now(),appliedDate:now(),createdAt:now()};
    db.applications.unshift(entry);
    notify(job.createdBy,'New application for '+job.title,'/recruiter/applicants/'+id);
    notify(demoRole,'Application submitted for '+job.title,'/applications');
    return {application:applicationView(entry)};
  }
  if(url.startsWith('/applications/status/')){
    const a=byId(db.applications,id);
    a.status=body.status; a.statusUpdatedAt=now();
    notify(a.userId,byId(db.jobs,a.jobId).title+' · '+body.status,'/applications');
    return {application:applicationView(a)};
  }
  if(url.startsWith('/applications'))return {applications:db.applications.filter(a=>url.endsWith('/my')?a.userId===demoRole:url.includes('/job/')?a.jobId===id:true).map(applicationView)};
  if(url.startsWith('/users/notifications')){
    const notifications=db.notifications.filter(n=>n.userId===demoRole);
    if(method==='put')notifications.forEach(n=>{n.isRead=true;});
    return {notifications,unreadCount:notifications.filter(n=>!n.isRead).length};
  }
  if(url==='/admin/dashboard'){
    const users=db.users.filter(u=>u.role!=='admin');
    const counts={};
    for(const a of db.applications)counts[a.status]=(counts[a.status]||0)+1;
    return {analytics:{totalUsers:users.length,totalJobSeekers:users.filter(u=>u.role==='jobseeker').length,totalRecruiters:users.filter(u=>u.role==='recruiter').length,totalJobs:db.jobs.length,activeJobs:db.jobs.filter(j=>j.isActive).length,totalApplications:db.applications.length},
      recentUsers:users,recentJobs:db.jobs.slice(0,5),applicationsByStatus:Object.entries(counts).map(([_id,count])=>({_id,count}))};
  }
  if(url==='/admin/users') return {users:db.users.filter(u=>u.role!=='admin' && matches(u.name+' '+u.email,params.search))};
  if(url.startsWith('/admin/user/')){
    if(!user||user.role==='admin')fail('The demo administrator cannot be changed.');
    if(method==='delete'){
      db.users=db.users.filter(u=>u!==user);
      db.jobs=db.jobs.filter(j=>j.createdBy!==user._id);
      db.applications=db.applications.filter(a=>a.userId!==user._id&&a.recruiterId!==user._id);
    } else user.isActive=!user.isActive;
    return {user};
  }
  if(url==='/chat/contacts')return {contacts:db.users.filter(u=>u._id!==demoRole&&u.isActive)};
  if(url==='/chat/unread-count')return {count:db.messages.filter(m=>!m.read&&m.receiver===demoRole).length};
  if(url.startsWith('/chat/history/')){
    const messages=db.messages.filter(m=>(m.sender===id&&m.receiver===demoRole)||(m.sender===demoRole&&m.receiver===id));
    messages.forEach(m=>{if(m.receiver===demoRole)m.read=true;});
    return {messages};
  }
  fail('Exit the demo to use this service.');
}

export async function demoAdapter(config){
  const body=typeof config.data==='string'?JSON.parse(config.data):config.data;
  const result=request(config.method,config.url,body,config.params||{});
  store();
  return {status:200,statusText:'OK',headers:{},config,data:structuredClone({success:true,...result})};
}
