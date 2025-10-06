from resume_parser import parse_resume as _parse_resume

def parse_resume(pdf_path=None, raw_text=None):
    return _parse_resume(pdf_path=pdf_path, raw_text=raw_text) 