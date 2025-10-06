from job_fetcher import fetch_jobs_from_google

def fetch_jobs(skills, num_results=5):
    return fetch_jobs_from_google(skills, num_results=num_results) 