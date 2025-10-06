import os
import re
import google.generativeai as genai
from dotenv import load_dotenv

def analyze_resume(resume_text, job, model_name='models/gemini-1.5-flash'):
    load_dotenv()
    genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))
    job_title = job.get("title", "")
    job_snippet = job.get("snippet", "")
    prompt = f"""
    You are an expert ATS (Applicant Tracking System) and resume reviewer.
    Strictly analyze the following resume for the specific job below.
    - Score the resume out of 100 for ATS match for this job (be strict, do not inflate the score)
    - List missing keywords/skills for this job (focus on important, job-specific terms)
    - Give actionable, specific suggestions to improve the resume for this job
    - Only respond in the following format (no extra text):
    JD match: <percentage_match>%\nMissing Keywords: [keyword1, keyword2, ...]\nSuggestions:
    Summary/Objective: <suggestions for summary/objective>
    Experience: <suggestions for experience>
    Skills: <suggestions for skills>
    Education: <suggestions for education>
    General: <general suggestions>

    Job Title: {job_title}
    Job Description: {job_snippet}
    Resume: {resume_text}
    """
    def parse_gemini_response(text):
        score_match = re.search(r'JD match:\s*(\d+)%', text)
        score = int(score_match.group(1)) if score_match else None
        keywords_match = re.search(r'Missing Keywords:\s*\[(.*?)\]', text, re.DOTALL)
        if keywords_match:
            keywords = [k.strip() for k in keywords_match.group(1).split(',') if k.strip()]
        else:
            keywords = []

        suggestions = {}
        summary_match = re.search(r'Summary/Objective:\s*(.*?)(?:Experience:|$)', text, re.DOTALL)
        if summary_match: suggestions["Summary/Objective"] = summary_match.group(1).strip()
        experience_match = re.search(r'Experience:\s*(.*?)(?:Skills:|$)', text, re.DOTALL)
        if experience_match: suggestions["Experience"] = experience_match.group(1).strip()
        skills_match = re.search(r'Skills:\s*(.*?)(?:Education:|$)', text, re.DOTALL)
        if skills_match: suggestions["Skills"] = skills_match.group(1).strip()
        education_match = re.search(r'Education:\s*(.*?)(?:General:|$)', text, re.DOTALL)
        if education_match: suggestions["Education"] = education_match.group(1).strip()
        general_match = re.search(r'General:\s*(.*)', text, re.DOTALL)
        if general_match: suggestions["General"] = general_match.group(1).strip()
        
        return score, keywords, suggestions
    try:
        model = genai.GenerativeModel(model_name)
        response = model.generate_content(prompt)
        return parse_gemini_response(response.text)
    except Exception as e:
        # Return a clear error tuple if Gemini fails
        return None, [], f"Gemini API error: {e}" 