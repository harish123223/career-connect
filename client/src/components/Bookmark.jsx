import {demoRole} from '../services/demo';
const storage = demoRole ? sessionStorage : localStorage;
import { useState } from 'react';
import { FiBookmark } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export function savedJobs(user) {
  try { return JSON.parse(storage.getItem('cc_saved_' + (user?._id || 'guest')) || '[]'); }
  catch { return []; }
}

export default function Bookmark({job, className}) {
  const {user} = useAuth();
  const [saved, setSaved] = useState(() => savedJobs(user).some(j => j._id === job._id));
  const toggle = e => {
    e.preventDefault();
    const next = savedJobs(user).filter(j => j._id !== job._id);
    if (!saved) next.unshift(job);
    try {
      storage.setItem('cc_saved_' + (user?._id || 'guest'), JSON.stringify(next));
      setSaved(!saved);
      window.dispatchEvent(new Event('cc-saved'));
      toast.success(saved ? 'Removed from saved jobs' : 'Saved on this device');
    } catch { toast.error('Could not save this job. Check browser storage.'); }
  };
  return <button type="button" aria-label={saved?'Unsave job':'Save job'} aria-pressed={saved} title={saved?'Unsave job':'Save job'} onClick={toggle} className={className}>
    <FiBookmark size={17} fill={saved?'currentColor':'none'}/>
  </button>;
}
