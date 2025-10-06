from pydantic import BaseModel
from typing import List, Optional, Dict

class UserRegister(BaseModel):
    username: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

class ResumeData(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    skills: List[str] = []
    education: List[str] = []
    projects: List[str] = []
    experience: List[str] = []
    raw_text: Optional[str] = None

class Job(BaseModel):
    title: str
    link: str
    snippet: str

class ATSAnalysisRequest(BaseModel):
    resume_text: str
    job: Job

class SkillsText(BaseModel):
    skills_text: str

class ResumeReviewRequest(BaseModel):
    resume_text: str

class ResumeReviewResponse(BaseModel):
    suggestions: str

class JobDescriptionInput(BaseModel):
    job_description: str

class KeywordAnalysisRequest(BaseModel):
    resume_text: str
    job_description: str

class KeywordAnalysisResponse(BaseModel):
    missing_keywords: List[str]

class ATSAnalysisResponse(BaseModel):
    ats_score: Optional[int] = None
    missing_keywords: List[str]
    suggestions: Dict[str, str]

class RewriteRequest(BaseModel):
    section_text: str
    section_name: str
    job_description: Optional[str] = None

class RewriteResponse(BaseModel):
    rewritten_text: str
