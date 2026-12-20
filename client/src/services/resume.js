import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

export async function readResume(file) {
  const ext=file.name.split('.').pop().toLowerCase();
  if(ext==='txt')return file.text();
  const buffer=await file.arrayBuffer();
  if(ext==='docx'){
    const mammoth=await import('mammoth/mammoth.browser');
    return (await mammoth.default.extractRawText({arrayBuffer:buffer})).value;
  }
  const pdf=await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdf.GlobalWorkerOptions.workerSrc=worker;
  const doc=await pdf.getDocument({data:buffer,isEvalSupported:false}).promise;
  try {
    const pages=[];
    for(let n=1;n<=doc.numPages;n++){
      const page=await doc.getPage(n);
      const text=await page.getTextContent();
      pages.push(text.items.map(item=>item.str).join(' '));
    }
    return pages.join('\n');
  } finally {await doc.destroy();}
}

const dictionary='JavaScript|TypeScript|React|Angular|Vue|HTML|CSS|Node.js|Express|Java|Spring Boot|Python|Django|Flask|C++|C#|SQL|MySQL|MongoDB|PostgreSQL|Git|Docker|AWS|Flutter|Excel|Power BI|Tableau|Figma|SEO|Marketing|Sales|Machine Learning|Communication'.split('|');
export function reviewResume(text,jobs) {
  const has=skill=>{
    const escaped=skill.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    return escaped && new RegExp('(?:^|[^a-z0-9])'+escaped+'(?![a-z0-9+#])','i').test(text);
  };
  const skills=[...new Map([...dictionary,...jobs.flatMap(j=>j.skills||[])].filter(has).map(s=>[s.toLowerCase(),s])).values()];
  const checks=[
    [/\S+@\S+\.\w+/.test(text),'Email included','Add a contact email.'],
    [/\b(education|university|college|degree|bachelor|master|b\.?tech|b\.e\.)/i.test(text),'Education mentioned','List your degree and college.'],
    [skills.length>=2,'Multiple skills detected','Name the tools you used in projects.'],
    [/\b(projects?|internships?|experience|employment)\b/i.test(text),'Project or work history included','Describe one project or internship.'],
    [/\d+\s*(%|users|customers|hours|requests|students|records|clients|seconds)/i.test(text),'Measurable results mentioned','Quantify a result, such as time saved or users served.']
  ];
  const strengths=checks.filter(c=>c[0]).map(c=>c[1]);
  const improvements=checks.filter(c=>!c[0]).map(c=>c[2]);
  const jobRecommendations=jobs.map(job=>{
    const required=job.skills||[];
    const matched=required.filter(has);
    return {...job,matchScore:Math.round(100*matched.length/(required.length||1)),reason:'Matching skills · '+matched.join(', ')};
  }).filter(j=>j.matchScore).sort((a,b)=>b.matchScore-a.matchScore).slice(0,5);
  return {skills,overallScore:20*strengths.length,strengths,improvements,jobRecommendations,
    experienceLevel:strengths.length+' of 5 checks',topSkill:skills[0]||'None detected',
    summary:'Each check is worth 20 points. This measures resume completeness only. '+(!jobs.length?'No jobs were available to compare.':!jobRecommendations.length?'No matching skills in the latest listings.':'')};
}
