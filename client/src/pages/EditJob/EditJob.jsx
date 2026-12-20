// src/pages/EditJob/EditJob.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { jobsAPI } from '../../services/api';
import PostJob from '../PostJob/PostJob';
import Loader from '../../components/Loader/Loader';

const EditJob = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    jobsAPI.getMyJobs()
      .then(({ data }) => {
        const owned = data.jobs.find(item => item._id === id);
        if (owned) setJob(owned);
        else navigate('/recruiter/dashboard');
      })
      .catch(() => navigate('/recruiter/dashboard'))
      .finally(() => setLoading(false));
  }, [id,navigate]);

  if (loading) return <Loader fullPage />;
  if (!job) return null;

  return <PostJob editJob={job} />;
};

export default EditJob;
