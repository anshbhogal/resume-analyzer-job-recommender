import tempfile
import os
import re
from pathlib import Path
from fastapi import FastAPI, UploadFile, File, HTTPException, APIRouter, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Dict, Any
from dotenv import load_dotenv
import google.generativeai as genai

# For Authentication
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from datetime import datetime, timedelta
from passlib.context import CryptContext
from models import UserRegister, UserLogin, Token, TokenData, ResumeData, Job, ATSAnalysisRequest, SkillsText, ResumeReviewRequest, ResumeReviewResponse, KeywordAnalysisRequest, KeywordAnalysisResponse, ATSAnalysisResponse, RewriteRequest, RewriteResponse
from database import SessionLocal, engine, Base, DBUser, ResumeVersion, get_db

# Load environment variables
load_dotenv()
genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))

# --- Security Configuration ---
SECRET_KEY = os.getenv("SECRET_KEY", "super-secret-key") # Use a strong, unique key in production
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# --- In-memory user storage (for demonstration) ---
# In a real application, this would be a database
# users_db = {}

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_user(db: Session = Depends(get_db), username: str = Depends(oauth2_scheme)):
    # This function will eventually fetch user from DB. For now, it's a placeholder.
    # In a real app, you'd query db.query(DBUser).filter(DBUser.username == username).first()
    # For this in-memory example, we'll directly use the username from token data.
    if username in users_db:
        return users_db[username]
    return None

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
        token_data = TokenData(username=username)
    except JWTError:
        raise credentials_exception
    user = db.query(DBUser).filter(DBUser.username == token_data.username).first()
    if user is None:
        raise credentials_exception
    return user

app = FastAPI(
    title="AI Job Assistant Backend",
    description="API for Resume Parsing, Job Search, and ATS Analysis",
    version="1.0.0",
)

# CORS Middleware to allow communication with the Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Allow your Next.js frontend origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_router = APIRouter()

@api_router.get("/")
async def read_root():
    return {"message": "Welcome to the AI Job Assistant API"}

@api_router.post("/register", response_model=Token)
async def register_user(user: UserRegister, db: Session = Depends(get_db)):
    db_user = db.query(DBUser).filter(DBUser.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    hashed_password = get_password_hash(user.password)
    new_user = DBUser(username=user.username, hashed_password=hashed_password)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": new_user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.post("/token", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(DBUser).filter(DBUser.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.post("/parse-resume/", response_model=ResumeData)
async def parse_resume_endpoint(file: UploadFile = File(...), current_user: DBUser = Depends(get_current_user)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp.write(await file.read())
            pdf_path = tmp.name
        
        resume_data = parse_resume(pdf_path=pdf_path)
        os.remove(pdf_path)  # Clean up the temporary file
        return ResumeData(**resume_data) # Ensure it matches Pydantic model
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error parsing resume: {e}")

@api_router.post("/parse-skills/", response_model=Dict[str, List[str]])
async def parse_skills_endpoint(skills_text_model: SkillsText, current_user: DBUser = Depends(get_current_user)):
    text = skills_text_model.skills_text
    if not text.strip():
        raise HTTPException(status_code=400, detail="Skills text cannot be empty")
    
    skills = [s.strip() for s in re.split(r'\n|,', text) if s.strip()]
    return {"skills": skills}

@api_router.post("/search-jobs/", response_model=Dict[str, List[Job]])
async def search_jobs_endpoint(selected_skills: Dict[str, List[str]], num_results: int = 5, current_user: DBUser = Depends(get_current_user)):
    skills = selected_skills.get("skills", [])
    if not skills:
        raise HTTPException(status_code=400, detail="No skills provided for job search")
    try:
        job_results = fetch_jobs(skills, num_results=num_results)
        return {"job_results": job_results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching jobs: {e}")

@api_router.post("/ats-analysis/", response_model=ATSAnalysisResponse)
async def ats_analysis_endpoint(request_data: ATSAnalysisRequest, current_user: DBUser = Depends(get_current_user)):
    resume_input = request_data.resume_text
    job = request_data.job.dict() # Convert Pydantic Job model to dictionary

    if not resume_input or not job:
        raise HTTPException(status_code=400, detail="Resume text and job details are required for ATS analysis.")
    
    try:
        score, keywords, suggestions = analyze_resume(resume_input, job)
        return {
            "ats_score": score,
            "missing_keywords": keywords,
            "suggestions": suggestions
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error performing ATS analysis: {e}")

@api_router.post("/resume-review/", response_model=ResumeReviewResponse)
async def resume_review_endpoint(request: ResumeReviewRequest, current_user: DBUser = Depends(get_current_user)):
    prompt = f"""
    You are an expert resume reviewer. Provide general suggestions to improve the following resume. 
    Focus on clarity, completeness, and overall effectiveness. List suggestions as bullet points.

    Resume:
    {request.resume_text}
    """
    try:
        model = genai.GenerativeModel('models/gemini-1.5-flash')
        response = model.generate_content(prompt)
        return {"suggestions": response.text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating resume review: {e}")

@api_router.post("/keyword-analysis/", response_model=KeywordAnalysisResponse)
async def keyword_analysis_endpoint(request: KeywordAnalysisRequest, current_user: DBUser = Depends(get_current_user)):
    try:
        # The analyze_resume function already extracts missing keywords
        # It expects a job dictionary, so we'll create a dummy one with just the description
        job_data = {"title": "", "snippet": request.job_description}
        _, missing_keywords, _ = analyze_resume(request.resume_text, job_data)
        return {"missing_keywords": missing_keywords}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error performing keyword analysis: {e}")

@api_router.post("/rewrite-section/", response_model=RewriteResponse)
async def rewrite_section_endpoint(request: RewriteRequest, current_user: DBUser = Depends(get_current_user)):
    # Construct a more elaborate prompt for Gemini to rewrite the section
    prompt = f"""
    You are an expert resume writer. Rewrite the following resume section for clarity, impact, and conciseness.
    Focus on strong action verbs and quantifiable achievements. The section is for: {request.section_name}.
    {f"Consider the following job description: {request.job_description}" if request.job_description else ""}

    Original {request.section_name} content:
    {request.section_text}

    Provide ONLY the rewritten text, no extra conversational filler.
    """
    try:
        model = genai.GenerativeModel('models/gemini-1.5-flash')
        response = model.generate_content(prompt)
        return {"rewritten_text": response.text}
                except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error rewriting resume section: {e}")

@api_router.post("/resume-versions/", response_model=Dict[str, str]) # Placeholder response model
async def save_resume_version_endpoint(resume_data: Dict[str, Any], current_user: DBUser = Depends(get_current_user), db: Session = Depends(get_db)):
    version_name = resume_data.get("version_name", f"Version {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')}")
    raw_text = resume_data.get("raw_text", "")
    
    if not raw_text:
        raise HTTPException(status_code=400, detail="Resume raw text cannot be empty to save a version.")

    new_version = ResumeVersion(user_id=current_user.id, version_name=version_name, raw_text=raw_text)
    db.add(new_version)
    db.commit()
    db.refresh(new_version)

    return {"message": "Resume version saved successfully!", "version_id": str(new_version.id)}

@api_router.get("/resume-versions/", response_model=List[Dict[str, Any]]) # Placeholder response model
async def get_resume_versions_endpoint(current_user: DBUser = Depends(get_current_user), db: Session = Depends(get_db)):
    versions = db.query(ResumeVersion).filter(ResumeVersion.user_id == current_user.id).order_by(ResumeVersion.created_at.desc()).all()
    return [
        {
            "id": version.id,
            "version_name": version.version_name,
            "created_at": version.created_at.isoformat(),
            "raw_text": version.raw_text # Potentially truncate for listing
        } for version in versions
    ]

app.include_router(api_router)

if __name__ == "__main__":
    import uvicorn
    create_db_tables() # Ensure tables are created on startup
    uvicorn.run(app, host="0.0.0.0", port=8000)



