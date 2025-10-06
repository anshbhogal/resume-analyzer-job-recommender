'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface ResumeData {
  id?: number; // Add ID for version control
  name?: string;
  email?: string;
  phone?: string;
  skills: string[];
  education: string[];
  projects: string[];
  experience: string[];
  raw_text?: string;
}

interface ResumeVersionMeta {
  id: number;
  version_name: string;
  created_at: string;
}

interface ATSDetailedSuggestions {
  "Summary/Objective"?: string;
  "Experience"?: string;
  "Skills"?: string;
  "Education"?: string;
  "General"?: string;
}

export default function ResumeEnhancement() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resumeData, setResumeData] = useState<ResumeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingReview, setLoadingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<string | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [atsScore, setAtsScore] = useState<number | null>(null);
  const [atsMissingKeywords, setAtsMissingKeywords] = useState<string[]>([]);
  const [atsDetailedSuggestions, setAtsDetailedSuggestions] = useState<ATSDetailedSuggestions | null>(null);
  const [loadingAtsAnalysis, setLoadingAtsAnalysis] = useState(false);
  const [atsAnalysisError, setAtsAnalysisError] = useState<string | null>(null);
  const [selectedSectionToRewrite, setSelectedSectionToRewrite] = useState<string>('');
  const [rewrittenText, setRewrittenText] = useState<string | null>(null);
  const [loadingRewrite, setLoadingRewrite] = useState(false);
  const [rewriteError, setRewriteError] = useState<string | null>(null);
  const [resumeVersions, setResumeVersions] = useState<ResumeVersionMeta[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<number | ''>('');
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [versionError, setVersionError] = useState<string | null>(null);
  const [saveVersionName, setSaveVersionName] = useState('');
  const router = useRouter();

  const fetchResumeVersions = async () => {
    setLoadingVersions(true);
    setVersionError(null);
    const token = localStorage.getItem('access_token');
    if (!token) {
      setVersionError('Authentication token not found. Please log in again.');
      router.push('/login');
      setLoadingVersions(false);
      return;
    }
    try {
      const response = await fetch('http://localhost:8000/resume-versions/', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to fetch resume versions.');
      }
      const versions = await response.json();
      setResumeVersions(versions);
    } catch (err: any) {
      setVersionError(err.message || 'An unknown error occurred while fetching versions.');
    } finally {
      setLoadingVersions(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      router.push('/login');
    } else {
      fetchResumeVersions();
    }
  }, [router]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const handleParseResume = async () => {
    if (!selectedFile) {
      setError('Please select a PDF file to upload.');
      return;
    }

    setLoading(true);
    setError(null);
    setResumeData(null);
    const token = localStorage.getItem('access_token');

    if (!token) {
      setError('Authentication token not found. Please log in again.');
      router.push('/login');
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch('http://localhost:8000/parse-resume/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to parse resume.');
      }

      const result = await response.json();
      setResumeData(result);
      setSaveVersionName(''); // Clear name after successful parse
      // Optionally, auto-save this parsed version
      // handleSaveResumeVersion(result.raw_text, "Parsed from file");
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred during resume parsing.');
    } finally {
      setLoading(false);
    }
  };

  const handleReviewResume = async () => {
    if (!resumeData || !resumeData.raw_text) {
      setReviewError('No resume text to review.');
      return;
    }

    setLoadingReview(true);
    setReviewError(null);
    setAiSuggestions(null);
    const token = localStorage.getItem('access_token');

    if (!token) {
      setReviewError('Authentication token not found. Please log in again.');
      router.push('/login');
      setLoadingReview(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/resume-review/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ resume_text: resumeData.raw_text }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to get AI review.');
      }

      const result = await response.json();
      setAiSuggestions(result.suggestions);
    } catch (err: any) {
      setReviewError(err.message || 'An unknown error occurred during AI review.');
    } finally {
      setLoadingReview(false);
    }
  };

  const handleATSAnalysis = async () => {
    if (!resumeData || !resumeData.raw_text) {
      setAtsAnalysisError('Please parse your resume first.');
      return;
    }
    if (!jobDescription.trim()) {
      setAtsAnalysisError('Please enter a job description for ATS analysis.');
      return;
    }

    setLoadingAtsAnalysis(true);
    setAtsAnalysisError(null);
    setAtsScore(null);
    setAtsMissingKeywords([]);
    setAtsDetailedSuggestions(null);

    const token = localStorage.getItem('access_token');
    if (!token) {
      setAtsAnalysisError('Authentication token not found. Please log in again.');
      router.push('/login');
      setLoadingAtsAnalysis(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/ats-analysis/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          resume_text: resumeData.raw_text,
          job: { title: "", link: "", snippet: jobDescription }, // Only snippet is used by backend for prompt
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to perform ATS analysis.');
      }

      const result = await response.json();
      setAtsScore(result.ats_score);
      setAtsMissingKeywords(result.missing_keywords);
      setAtsDetailedSuggestions(result.suggestions);
    } catch (err: any) {
      setAtsAnalysisError(err.message || 'An unknown error occurred during ATS analysis.');
    } finally {
      setLoadingAtsAnalysis(false);
    }
  };

  const handleRewriteSection = async () => {
    if (!resumeData || !resumeData.raw_text) {
      setRewriteError('Please parse your resume first.');
      return;
    }
    if (!selectedSectionToRewrite) {
      setRewriteError('Please select a section to rewrite.');
      return;
    }

    setLoadingRewrite(true);
    setRewriteError(null);
    setRewrittenText(null);

    const token = localStorage.getItem('access_token');
    if (!token) {
      setRewriteError('Authentication token not found. Please log in again.');
      router.push('/login');
      setLoadingRewrite(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/rewrite-section/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          section_text: resumeData.raw_text, // For simplicity, rewriting raw text for now
          section_name: selectedSectionToRewrite,
          job_description: jobDescription, // Pass job description for context
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to rewrite section.');
      }

      const result = await response.json();
      setRewrittenText(result.rewritten_text);
    } catch (err: any) {
      setRewriteError(err.message || 'An unknown error occurred during section rewriting.');
    } finally {
      setLoadingRewrite(false);
    }
  };

  const handleSaveResumeVersion = async () => {
    if (!resumeData || !resumeData.raw_text) {
      setVersionError('No resume data to save.');
      return;
    }
    setLoadingVersions(true);
    setVersionError(null);
    const token = localStorage.getItem('access_token');
    if (!token) {
      setVersionError('Authentication token not found. Please log in again.');
      router.push('/login');
      setLoadingVersions(false);
      return;
    }
    const versionName = saveVersionName.trim() || `Auto-save: ${new Date().toLocaleString()}`;
    try {
      const response = await fetch('http://localhost:8000/resume-versions/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          version_name: versionName,
          raw_text: resumeData.raw_text,
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to save resume version.');
      }
      setSaveVersionName(''); // Clear input after saving
      await fetchResumeVersions(); // Refresh the list of versions
      alert('Resume version saved successfully!');
    } catch (err: any) {
      setVersionError(err.message || 'An unknown error occurred while saving version.');
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleLoadResumeVersion = async () => {
    if (!selectedVersionId) {
      setVersionError('Please select a version to load.');
      return;
    }
    setLoadingVersions(true);
    setVersionError(null);
    const token = localStorage.getItem('access_token');
    if (!token) {
      setVersionError('Authentication token not found. Please log in again.');
      router.push('/login');
      setLoadingVersions(false);
      return;
    }
    try {
      const response = await fetch('http://localhost:8000/resume-versions/', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to fetch resume versions.');
      }
      const versions = await response.json();
      const versionToLoad = versions.find((v: any) => v.id === selectedVersionId);
      if (versionToLoad) {
        // For simplicity, re-parsing the loaded raw_text to update resumeData state
        // In a real app, you might have a backend endpoint to parse raw_text directly
        // or store parsed data with each version.
        const parseResponse = await fetch('http://localhost:8000/parse-resume-text/', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ raw_text: versionToLoad.raw_text }),
        });

        if (!parseResponse.ok) {
          const parseData = await parseResponse.json();
          throw new Error(parseData.detail || 'Failed to parse loaded resume text.');
        }
        const parsedResult = await parseResponse.json();
        setResumeData({ ...parsedResult.resume_data, id: versionToLoad.id });
        alert(`Version '${versionToLoad.version_name}' loaded successfully.`);
      } else {
        setVersionError('Selected version not found.');
      }
    } catch (err: any) {
      setVersionError(err.message || 'An unknown error occurred while loading version.');
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleApplyRewrite = () => {
    if (rewrittenText && resumeData) {
      setResumeData({ ...resumeData, raw_text: rewrittenText });
      setRewrittenText(null); // Clear rewritten text after applying
      // Optionally, auto-save this change as a new version
      // handleSaveResumeVersion(rewrittenText, `Rewritten Section: ${selectedSectionToRewrite}`);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    router.push('/login');
  };

  const resumeSections = [
    "Raw Text", // This refers to the overall resume raw text
    "Summary/Objective",
    "Experience",
    "Skills",
    "Education",
    "Projects"
  ];

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto bg-white p-6 rounded shadow-md">
        <h1 className="text-3xl font-bold text-indigo-700 mb-6">Resume Enhancement</h1>
        <button
          onClick={handleLogout}
          className="absolute top-4 right-4 bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded"
        >
          Logout
        </button>

        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-indigo-600 mb-4">Upload Resume</h2>
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 focus:outline-none file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
          />
          {error && <p className="mt-2 text-red-500 text-sm">{error}</p>}
        </div>

        <button
          onClick={handleParseResume}
          disabled={loading || !selectedFile}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Parsing...' : 'Parse Resume'}
        </button>

        {resumeData && (
          <div className="mt-8">
            <h2 className="text-2xl font-semibold text-indigo-600 mb-4">Parsed Resume Data</h2>
            <div className="bg-gray-50 p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-bold text-indigo-700 mb-4">Personal Information</h3>
              <p><strong>Name:</strong> {resumeData.name || 'N/A'}</p>
              <p><strong>Email:</strong> {resumeData.email || 'N/A'}</p>
              <p><strong>Phone:</strong> {resumeData.phone || 'N/A'}</p>

              <h3 className="text-xl font-bold text-indigo-700 mt-6 mb-4">Skills</h3>
              <ul className="list-disc list-inside text-gray-800">
                {resumeData.skills.map((skill, index) => (
                  <li key={index}>{skill}</li>
                ))}
              </ul>

              <h3 className="text-xl font-bold text-indigo-700 mt-6 mb-4">Education</h3>
              <ul className="list-disc list-inside text-gray-800">
                {resumeData.education.map((edu, index) => (
                  <li key={index}>{edu}</li>
                ))}
              </ul>

              <h3 className="text-xl font-bold text-indigo-700 mt-6 mb-4">Projects</h3>
              <ul className="list-disc list-inside text-gray-800">
                {resumeData.projects.map((project, index) => (
                  <li key={index}>{project}</li>
                ))}
              </ul>

              <h3 className="text-xl font-bold text-indigo-700 mt-6 mb-4">Experience</h3>
              <ul className="list-disc list-inside text-gray-800">
                {resumeData.experience.map((exp, index) => (
                  <li key={index}>{exp}</li>
                ))}
              </ul>

              <h3 className="text-xl font-bold text-indigo-700 mt-6 mb-4">Raw Text</h3>
              <textarea
                className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                rows={10}
                value={resumeData.raw_text || ''}
                onChange={(e) => setResumeData(prev => prev ? { ...prev, raw_text: e.target.value } : null)}
              ></textarea>
            </div>
          </div>
        )}

        {resumeData && resumeData.raw_text && (
          <div className="mt-8">
            <h2 className="text-2xl font-semibold text-indigo-600 mb-4">AI Resume Review</h2>
            <button
              onClick={handleReviewResume}
              disabled={loadingReview}
              className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-full focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingReview ? 'Reviewing...' : 'Get AI Review'}
            </button>
            {reviewError && <p className="mt-2 text-red-500 text-sm">{reviewError}</p>}

            {aiSuggestions && (
              <div className="mt-4 bg-blue-50 p-4 rounded-lg shadow-inner">
                <h3 className="text-xl font-bold text-blue-700 mb-2">AI Suggestions:</h3>
                <div className="whitespace-pre-wrap text-gray-800">{aiSuggestions}</div>
              </div>
            )}
          </div>
        )}

        {resumeData && resumeData.raw_text && (
          <div className="mt-8">
            <h2 className="text-2xl font-semibold text-indigo-600 mb-4">ATS Analysis</h2>
            <div className="mb-4">
              <label htmlFor="jobDescription" className="block text-sm font-medium text-gray-700 mb-2">Job Description</label>
              <textarea
                id="jobDescription"
                className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                rows={7}
                placeholder="Paste the job description here..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
              ></textarea>
            </div>
            <button
              onClick={handleATSAnalysis}
              disabled={loadingAtsAnalysis || !jobDescription.trim() || !resumeData.raw_text}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingAtsAnalysis ? 'Analyzing ATS...' : 'Perform ATS Analysis'}
            </button>
            {atsAnalysisError && <p className="mt-2 text-red-500 text-sm">{atsAnalysisError}</p>}

            {atsScore !== null && ( 
              <div className="mt-4 bg-yellow-50 p-4 rounded-lg shadow-inner">
                <h3 className="text-xl font-bold text-yellow-700 mb-2">ATS Match Score: {atsScore}%</h3>
                {atsMissingKeywords.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-lg font-semibold text-orange-700 mb-2">Missing Keywords:</h4>
                    <ul className="list-disc list-inside text-gray-800">
                      {atsMissingKeywords.map((keyword, index) => (
                        <li key={index}>{keyword}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {atsDetailedSuggestions && (Object.keys(atsDetailedSuggestions).length > 0) && (
                  <div className="mt-4">
                    <h4 className="text-lg font-semibold text-blue-700 mb-2">Suggestions for Improvement:</h4>
                    {Object.entries(atsDetailedSuggestions).map(([section, suggestion]) => (
                      suggestion && (
                        <div key={section} className="mb-2">
                          <p><strong>{section}:</strong></p>
                          <p className="whitespace-pre-wrap text-gray-800">{suggestion}</p>
                        </div>
                      )
                    ))}
                  </div>
                )}
                {atsMissingKeywords.length === 0 && (!atsDetailedSuggestions || Object.keys(atsDetailedSuggestions).length === 0) && (
                  <p className="mt-4 text-green-700">Your resume is highly optimized for this job description!</p>
                )}
              </div>
            )}
          </div>
        )}

        {resumeData && resumeData.raw_text && (
          <div className="mt-8">
            <h2 className="text-2xl font-semibold text-indigo-600 mb-4">AI Section Rewriter</h2>
            <div className="mb-4">
              <label htmlFor="sectionSelect" className="block text-sm font-medium text-gray-700 mb-2">Select Section to Rewrite</label>
              <select
                id="sectionSelect"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                value={selectedSectionToRewrite}
                onChange={(e) => setSelectedSectionToRewrite(e.target.value)}
              >
                <option value="">-- Select a section --</option>
                {resumeSections.map(section => (
                  <option key={section} value={section}>{section}</option>
                ))}
              </select>
            </div>

            {selectedSectionToRewrite && (
              <div className="mb-4">
                <label htmlFor="currentSectionContent" className="block text-sm font-medium text-gray-700 mb-2">Current 
                  {selectedSectionToRewrite} Content
                </label>
                <textarea
                  id="currentSectionContent"
                  className="w-full p-3 border border-gray-300 rounded-md bg-gray-50"
                  rows={5}
                  value={resumeData.raw_text || ''} // For simplicity, always show raw_text for now
                  readOnly
                ></textarea>
              </div>
            )}

            <button
              onClick={handleRewriteSection}
              disabled={loadingRewrite || !selectedSectionToRewrite || !resumeData.raw_text}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingRewrite ? 'Rewriting...' : 'Get AI Rewrite Suggestion'}
            </button>
            {rewriteError && <p className="mt-2 text-red-500 text-sm">{rewriteError}</p>}

            {rewrittenText && (
              <div className="mt-4 bg-gray-100 p-4 rounded-lg shadow-inner">
                <h3 className="text-xl font-bold text-gray-800 mb-2">Rewritten Suggestion:</h3>
                <textarea
                  className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  rows={10}
                  value={rewrittenText}
                  onChange={(e) => setRewrittenText(e.target.value)} // Allow editing of the suggestion
                ></textarea>
                <button
                  onClick={handleApplyRewrite}
                  className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-opacity-50"
                >
                  Apply Rewrite to Resume
                </button>
              </div>
            )}
          </div>
        )}

        {/* Resume Version Control */}
        <div className="mt-8 p-6 bg-white rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold text-indigo-600 mb-4">Resume Version Control</h2>
          {versionError && <p className="mt-2 text-red-500 text-sm">{versionError}</p>}

          {/* Save Current Version */}
          <div className="mb-6">
            <h3 className="text-xl font-bold text-indigo-700 mb-2">Save Current Resume</h3>
            <input
              type="text"
              placeholder="Enter a name for this version (e.g., 'Entry-Level Software Engineer')"
              className="w-full p-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              value={saveVersionName}
              onChange={(e) => setSaveVersionName(e.target.value)}
            />
            <button
              onClick={handleSaveResumeVersion}
              disabled={loadingVersions || !resumeData || !resumeData.raw_text}
              className="mt-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingVersions ? 'Saving...' : 'Save Current Version'}
            </button>
          </div>

          {/* Load Previous Version */}
          <div className="mb-4">
            <h3 className="text-xl font-bold text-indigo-700 mb-2">Load Previous Version</h3>
            <select
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              value={selectedVersionId}
              onChange={(e) => setSelectedVersionId(Number(e.target.value))}
              disabled={loadingVersions || resumeVersions.length === 0}
            >
              <option value="">-- Select a saved version --</option>
              {resumeVersions.map((version) => (
                <option key={version.id} value={version.id}>
                  {version.version_name} ({new Date(version.created_at).toLocaleString()})
                </option>
              ))}
            </select>
            <button
              onClick={handleLoadResumeVersion}
              disabled={loadingVersions || !selectedVersionId}
              className="mt-3 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-full focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingVersions ? 'Loading...' : 'Load Selected Version'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
