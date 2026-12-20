import api from '../services/api';
import toast from 'react-hot-toast';
import {resolveImageUrl} from '../utils/imageUrl';

export default function ResumeLink({href,children,...props}){
  if(!href.startsWith('/api/resumes/')){
    const url=href==='/example-resume.txt'?href:resolveImageUrl(href);
    return <a {...props} href={url} target="_blank" rel="noopener noreferrer">{children}</a>;
  }
  async function download(){
    try {
      const {data}=await api.get(href.slice(4),{responseType:'blob'});
      const link=document.createElement('a');
      link.href=URL.createObjectURL(data);
      link.download='resume.'+(data.type.includes('pdf')?'pdf':data.type.includes('officedocument')?'docx':'doc');
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch{toast.error('Resume unavailable. Please sign in again or contact the applicant.');}
  }
  return <button type="button" {...props} onClick={download}>{children}</button>;
}
