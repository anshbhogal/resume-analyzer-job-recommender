import os
import logging
import google.generativeai as genai
from dotenv import load_dotenv
from pdfminer.high_level import extract_text

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def parse_resume(pdf_path=None, raw_text=None, model_name='models/gemini-1.5-flash'):
    """Parse resume using Google Gemini API for structured extraction."""
    try:
        load_dotenv()
        genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))
        if raw_text:
            text = raw_text
        elif pdf_path:
            text = extract_text(pdf_path)
        else:
            logger.warning("No input provided for resume parsing (Gemini)")
            return {}
        if not text or not text.strip():
            logger.warning("Empty or invalid text extracted (Gemini)")
            return {}
        prompt = f"""
You are an expert resume parser. Extract the following fields from the resume below and return them as a JSON object with these keys:
- name (string)
- email (string)
- phone (string)
- skills (list of strings)
- education (list of strings, each string should be a single line summary, e.g. 'B.Tech in CSE, IKGPTU, 2027')
- projects (list of strings, each string should be a single line summary, e.g. 'Task Manager: Python, MySQL, HTML, CSS, JS')
- experience (list of strings, each string should be a single line summary, e.g. 'Trainee at Novem Controls (2025): Developed Python scripts')

Do NOT return lists of objects or dicts, only lists of strings. If a field is not found, use an empty string or empty list. Only output the JSON object, nothing else.

Resume:
{text}
        """
        model = genai.GenerativeModel(model_name)
        response = model.generate_content(prompt)
        import json
        import re
        try:
            raw = response.text.strip()
            # Remove triple backticks and optional 'json' language tag
            raw = re.sub(r'^```json\s*|^```|```$', '', raw, flags=re.IGNORECASE | re.MULTILINE).strip()
            result = json.loads(raw)
            result["raw_text"] = text
            # --- Normalization ---
            list_fields = ["education", "skills", "projects", "domain", "experience"]
            for field in list_fields:
                val = result.get(field, [])
                if isinstance(val, str):
                    val = val.strip()
                    if val == "":
                        result[field] = []
                    else:
                        # Try splitting by newlines or commas
                        if "\n" in val:
                            result[field] = [v.strip() for v in val.split("\n") if v.strip()]
                        elif "," in val:
                            result[field] = [v.strip() for v in val.split(",") if v.strip()]
                        else:
                            result[field] = [val]
                elif isinstance(val, list):
                    result[field] = [v for v in val if v and isinstance(v, str) and v.strip()]
                else:
                    result[field] = []
            for field in ["name", "email", "phone"]:
                val = result.get(field, "")
                if not isinstance(val, str):
                    result[field] = str(val) if val is not None else ""
            return result
        except Exception as e:
            logger.error(f"Error parsing Gemini response as JSON: {e}\nResponse: {response.text}")
            return {"raw_text": text}
    except Exception as e:
        logger.error(f"Error in parse_resume: {e}")
        return {"raw_text": ""}


