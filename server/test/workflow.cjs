// Run with node test/workflow.cjs while a disposable local MongoDB is running.
// Always use a new test database on loopback, even if a project .env exists.
const assert = require('node:assert/strict');
const mongoose=require('mongoose');
const {randomUUID}=require('node:crypto');
const port=Number(process.env.TEST_MONGO_PORT || 27017);
process.env.NODE_ENV='test';
process.env.JWT_SECRET=randomUUID();
process.env.EMAIL_USER='test@example.test';
process.env.EMAIL_PASS='unused';
let otp;
require('nodemailer').createTransport=()=>({sendMail:async mail=>{otp=mail.subject.split(' ')[0];}});
const app=require('../app');
const User=require('../models/User');
const server=app.listen(0,'127.0.0.1');
async function run(){
  await mongoose.connect('mongodb://127.0.0.1:'+port+'/career_test_'+randomUUID().replaceAll('-',''),{serverSelectionTimeoutMS:5000});
  const origin='https://career-connect-henna-eight.vercel.app';
  async function request(route,token,method='GET',data,expected=200){
    const headers={Origin:origin};
    if(token)headers.Authorization='Bearer '+token;
    if(data && !(data instanceof FormData)){headers['Content-Type']='application/json';data=JSON.stringify(data);}
    const res=await fetch('http://127.0.0.1:'+server.address().port+'/api'+route,{method,headers,body:data});
    assert.equal(res.headers.get('access-control-allow-origin'),origin);
    const body=await res.text();
    assert.equal(res.status,expected,route+' '+body.slice(0,140));
    return res.headers.get('content-type').includes('json')?JSON.parse(body):body;
  }
  const password=randomUUID();
  const email='applicant@example.com';
  await request('/auth/send-otp',null,'POST',{name:'Test Student',email,password,role:'jobseeker'});
  assert.match(otp,/^\d{6}$/);
  const registered=await request('/auth/verify-otp',null,'POST',{email,otp},201);
  assert(!registered.user.password);
  const login=async email=>(await request('/auth/login',null,'POST',{email,password})).token;
  const seeker=await login(email);
  async function create(role,name){
    const email=name+'@example.com';
    await User.create({name,email,password,role,isActive:true,isVerified:true,companyName:'Example'});
    return login(email);
  }
  const recruiter=await create('recruiter','Employer');
  const other=await create('recruiter','Other');
  const admin=await create('admin','Admin');
  console.log('PASS registration (mock mailbox), login and role setup');
  await request('/admin/dashboard',seeker,'GET',null,403);
  await request('/auth/profile',null,'GET',null,401);
  const form=new FormData();
  const content='%PDF-1.4\nTest resume';
  form.set('skills','["React","C++"]');
  form.set('resume',new Blob([content],{type:'application/pdf'}),'resume.pdf');
  const profile=(await request('/auth/profile',seeker,'PUT',form)).user;
  assert.deepEqual(profile.skills,['React','C++']);
  const resume=profile.resume.slice(4);
  assert.equal(await request(resume,seeker),content);
  await request(resume,other,'GET',null,403);
  const job=(await request('/jobs',recruiter,'POST',{title:'C++ Developer',location:'Chennai',description:'Sample job',skills:['C++']},201)).job;
  const path='/jobs/'+job._id;
  assert.equal((await request(path,recruiter,'PUT',{company:'Updated'})).job.company,'Updated');
  assert.equal((await request('/jobs?search=C%2B%2B')).total,1);
  assert.equal((await request('/jobs?location=Delhi')).total,0);
  console.log('PASS protected resume, profile, create, edit and literal job search');
  const apply='/applications/apply/'+job._id;
  const entry=(await request(apply,seeker,'POST',new FormData(),201)).application;
  await request(apply,seeker,'POST',new FormData(),400);
  assert.equal(await request(resume,recruiter),content);
  assert.equal((await request('/applications/job/'+job._id,recruiter)).applications.length,1);
  await request('/applications/status/'+entry._id,recruiter,'PUT',{status:'Interview'});
  assert.equal((await request('/applications/my',seeker)).applications[0].status,'Interview');
  assert((await request('/users/notifications',seeker)).notifications.length>=2);
  assert.equal((await request('/admin/dashboard',admin)).analytics.totalApplications,1);
  await request(path,recruiter,'DELETE');
  assert.equal((await request('/jobs')).total,0);
  console.log('PASS apply, duplicate prevention, recruiter download, interview, notifications, admin and delete');
}
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{
  if(mongoose.connection.readyState===1)await mongoose.connection.dropDatabase();
  await mongoose.disconnect();server.close();
});
