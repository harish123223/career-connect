const mongoose = require('mongoose');
const path = require('path');
const Application = require('./Application');

const Resume = mongoose.model('Resume', new mongoose.Schema({
  owner: {type: mongoose.Schema.Types.ObjectId, required:true, index:true},
  extension: {type:String,enum:['.pdf','.doc','.docx'],required:true},
  data: {type:Buffer,required:true,select:false}
}, {timestamps:true}));

exports.saveResume = async (owner,file) => {
  const record=await Resume.create({owner,extension:path.extname(file.originalname).toLowerCase(),data:file.buffer});
  return '/api/resumes/'+record.id;
};

exports.download = async (req,res,next) => {
  try {
    const {id}=req.params;
    const file=mongoose.isObjectIdOrHexString(id) && await Resume.findById(id);
    if(!file)return res.status(404).json({message:'Resume unavailable.'});
    if(!file.owner.equals(req.user._id) && req.user.role!=='admin'){
      const permitted=req.user.role==='recruiter' && await Application.exists({
        recruiterId:req.user._id,userId:file.owner,resume:'/api/resumes/'+id
      });
      if(!permitted)return res.sendStatus(403);
    }
    const record=await Resume.findById(id).select('+data');
    res.set('Cache-Control','private, no-store').set('X-Content-Type-Options','nosniff');
    res.attachment('resume'+record.extension).send(record.data);
  } catch(error){next(error);}
};
