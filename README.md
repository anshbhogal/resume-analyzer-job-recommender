# Resume Analyzer & Job Recommender

An intelligent AI-powered application that analyzes resumes, provides ATS (Applicant Tracking System) scoring, and recommends relevant job opportunities. Built with FastAPI backend and Next.js frontend.

## 🚀 Features

### Resume Analysis
- **PDF Resume Parsing**: Extract structured data from PDF resumes
- **ATS Scoring**: Get compatibility scores (0-100%) for specific job applications
- **Keyword Analysis**: Identify missing keywords from job descriptions
- **Resume Review**: AI-powered general resume improvement suggestions
- **Section Rewriting**: AI assistance for rewriting resume sections with better impact

### Job Search
- **Skill-based Job Search**: Find relevant jobs based on extracted skills
- **Google Jobs Integration**: Fetch real-time job listings
- **Job-Recommendation Matching**: Connect resume skills with job requirements

### User Management
- **Secure Authentication**: JWT-based user authentication
- **Resume Version Control**: Save and manage multiple resume versions
- **User Dashboard**: Track resume versions and analysis history

## 🏗️ Architecture

### Backend (FastAPI)
- **API Server**: RESTful API with automatic documentation
- **Authentication**: JWT tokens with bcrypt password hashing
- **Database**: SQLAlchemy with MySQL support
- **AI Integration**: Google Gemini AI for resume analysis and suggestions
- **File Processing**: PDF parsing and temporary file handling

### Frontend (Next.js)
- **Modern UI**: React 19 with TypeScript
- **Styling**: Tailwind CSS for responsive design
- **Authentication**: Secure login/register forms
- **Dashboard**: User-friendly interface for all features

## 📋 Prerequisites

- Python 3.8+
- Node.js 18+
- MySQL database
- Google AI API key (for Gemini)

## 🛠️ Installation

### Backend Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/resume-analyzer-job-recommender.git
   cd resume-analyzer-job-recommender
   ```

2. **Install Python dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Environment Configuration**
   Create a `.env` file in the root directory:
   ```env
   GOOGLE_API_KEY=your_google_gemini_api_key
   SECRET_KEY=your_jwt_secret_key
   DATABASE_URL=mysql://username:password@localhost:3306/resume_analyzer
   ```

4. **Database Setup**
   ```bash
   # Create MySQL database
   mysql -u root -p
   CREATE DATABASE resume_analyzer;
   ```

5. **Run the backend server**
   ```bash
   python app.py
   ```
   The API will be available at `http://localhost:8000`

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```
   The frontend will be available at `http://localhost:3000`

## 📚 API Documentation

Once the backend is running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

### Key Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/register` | POST | User registration |
| `/token` | POST | User login |
| `/parse-resume/` | POST | Parse PDF resume |
| `/search-jobs/` | POST | Search jobs by skills |
| `/ats-analysis/` | POST | Get ATS compatibility score |
| `/resume-review/` | POST | General resume review |
| `/keyword-analysis/` | POST | Analyze missing keywords |
| `/rewrite-section/` | POST | AI-powered section rewriting |
| `/resume-versions/` | GET/POST | Manage resume versions |

## 🔧 Usage

### 1. User Registration & Login
- Register a new account or login with existing credentials
- JWT tokens are automatically handled for authenticated requests

### 2. Resume Upload & Parsing
- Upload a PDF resume through the dashboard
- The system extracts: name, email, phone, skills, education, projects, experience

### 3. Job Search
- Based on extracted skills, search for relevant job opportunities
- View job listings with titles, descriptions, and application links

### 4. ATS Analysis
- Compare your resume against specific job descriptions
- Receive compatibility scores and improvement suggestions
- Get missing keywords to include in your resume

### 5. Resume Enhancement
- Use AI-powered suggestions to improve resume sections
- Rewrite sections for better impact and clarity
- Save multiple versions of your resume

## 🗂️ Project Structure

```
resume-analyzer-job-recommender/
├── app.py                 # FastAPI main application
├── models.py              # Pydantic data models
├── database.py            # Database configuration
├── resume_parser.py       # PDF parsing logic
├── job_fetcher.py         # Job search functionality
├── requirements.txt       # Python dependencies
├── backend/               # Backend services
│   ├── resume_service.py  # Resume processing service
│   ├── job_service.py     # Job search service
│   └── ats_service.py     # ATS analysis service
└── frontend/              # Next.js frontend
    ├── src/app/           # React components
    ├── package.json       # Node.js dependencies
    └── tsconfig.json      # TypeScript configuration
```

## 🔐 Security Features

- **Password Hashing**: bcrypt for secure password storage
- **JWT Authentication**: Stateless authentication with configurable expiration
- **CORS Protection**: Configured for secure cross-origin requests
- **Input Validation**: Pydantic models for request validation
- **File Type Validation**: PDF-only resume uploads

## 🤖 AI Integration

The application leverages Google Gemini AI for:
- Resume analysis and scoring
- Keyword extraction and matching
- Content improvement suggestions
- Section rewriting with job-specific optimization

## 🚀 Deployment

### Backend Deployment
- Use production ASGI server like Gunicorn with Uvicorn workers
- Configure environment variables for production
- Set up MySQL database with proper credentials
- Use HTTPS in production

### Frontend Deployment
- Build the Next.js application: `npm run build`
- Deploy to Vercel, Netlify, or any static hosting service
- Configure API endpoints for production backend

## 📝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support, email your-email@example.com or create an issue in the repository.

## 🔮 Future Enhancements

- [ ] Resume templates and formatting
- [ ] Cover letter generation
- [ ] Interview preparation tools
- [ ] Salary analysis and recommendations
- [ ] Multi-language support
- [ ] Advanced analytics dashboard