import requests
import os
import re
from datetime import datetime, timedelta
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()
GOOGLE_API_KEY = os.getenv('GOOGLE_API')
SEARCH_ENGINE_ID = os.getenv('SEARCH_ENGINE_ID')

# Only use specific trusted job sites
JOB_SITES = [
    'naukri.com',
    'linkedin.com'
]

def is_job_posting(link):
    """
    Simple URL-based validation: only allow links from JOB_SITES
    """
    link_lower = link.lower()
    return any(site in link_lower for site in JOB_SITES)


def fetch_jobs_from_google(skills, num_results=5, country='India'):
    """
    Fetch job postings from Google Custom Search API restricted to specific JOB_SITES,
    limited to the last day using 'dateRestrict'.

    Args:
        skills (list of str): List of skills to search for.
        num_results (int): Number of job postings to return.
        country (str): Country to include in the query for localization.

    Returns:
        list of dict: Each dict contains 'title', 'link', and 'snippet'.
    """
    if not GOOGLE_API_KEY or not SEARCH_ENGINE_ID:
        raise ValueError("Google API key or Search Engine ID not set in environment variables.")

    # Build skills and site filters
    skills_query = ' '.join(skills)
    site_filters = ' OR '.join(f'site:{site}' for site in JOB_SITES)

    # Compose a simpler query; use OR grouping for urgency keywords
    urgent_terms = '("apply now" OR "hiring" OR "job opening")'
    query = f'{skills_query} {country} ({site_filters}) {urgent_terms}'

    url = 'https://www.googleapis.com/customsearch/v1'
    params = {
        'key': GOOGLE_API_KEY,
        'cx': SEARCH_ENGINE_ID,
        'q': query,
        'num': min(10, max(num_results, 5)),  # fetch extra for filtering
        'dateRestrict': 'd30',                 # only last 30 day
        # 'sort': 'date'    # optional: sort by date
    }

    resp = requests.get(url, params=params)
    resp.raise_for_status()
    data = resp.json()

    items = data.get('items', [])
    jobs = []

    for item in items:
        title = item.get('title', '')
        link = item.get('link', '')
        snippet = item.get('snippet', '')

        if is_job_posting(link):
            jobs.append({
                'title': title,
                'link': link,
                'snippet': snippet
            })

    # Deduplicate and return top N
    unique = []
    seen = set()
    for job in jobs:
        if job['link'] not in seen:
            seen.add(job['link'])
            unique.append(job)
    return unique[:num_results]

if __name__ == '__main__':
    import argparse

    parser = argparse.ArgumentParser(description="Fetch job postings from the last day based on skills.")
    parser.add_argument('--skills', nargs='+', required=True, help='List of skills to search for')
    parser.add_argument('--num', type=int, default=5, help='Number of jobs to return')
    args = parser.parse_args()

    jobs = fetch_jobs_from_google(args.skills, num_results=args.num)
    if not jobs:
        print("No recent jobs found for the past day. Please broaden your skills or try again later.")
    else:
        for idx, job in enumerate(jobs, 1):
            print(f"{idx}. {job['title']}\n   Link: {job['link']}\n   Snippet: {job['snippet']}\n")
