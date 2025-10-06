'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const [user, setUser] = useState<{ username: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      router.push('/login');
      return;
    }

    // In a real application, you would verify the token with your backend
    // For this placeholder, we'll just assume the token is valid for now
    // and decode the username from it (this is client-side only and not secure for production)
    const decodeToken = (token: string) => {
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            return JSON.parse(jsonPayload);
        } catch (error) {
            console.error("Error decoding token:", error);
            return null;
        }
    };

    const decoded = decodeToken(token);
    if (decoded && decoded.sub) {
        setUser({ username: decoded.sub });
    } else {
        router.push('/login');
    }
    setLoading(false);

  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    router.push('/login');
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-100">Loading...</div>;
  }

  if (!user) {
    return null; // Should redirect to login via useEffect
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto bg-white p-6 rounded shadow-md">
        <h1 className="text-3xl font-bold text-indigo-700 mb-6">Welcome to your Dashboard, {user.username}!</h1>
        <p className="text-gray-700 mb-4">This is a protected page. You are successfully logged in.</p>
        <button
          onClick={handleLogout}
          className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
        >
          Logout
        </button>
        {/* Placeholder for future dashboard content */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-indigo-600 mb-4">Your Job Assistant Tools</h2>
          <ul className="space-y-2">
            <li><a href="/resume-enhancement" className="text-blue-600 hover:underline">Resume Enhancement</a></li>
            <li><a href="/cover-letter-generation" className="text-blue-600 hover:underline">Cover Letter Generation</a></li>
            <li><a href="/job-tracking" className="text-blue-600 hover:underline">Job Tracking Dashboard</a></li>
            <li><a href="/skill-gap-analysis" className="text-blue-600 hover:underline">Skill Gap Analysis</a></li>
            <li><a href="/interview-preparation" className="text-blue-600 hover:underline">Interview Preparation Tool</a></li>
            <li><a href="/career-insights" className="text-blue-600 hover:underline">Career Insights & Guidance</a></li>
          </ul>
        </div>
      </div>
    </div>
  );
}
