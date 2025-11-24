import React, { useMemo } from 'react';
import { FinalReport, FeedbackPoint } from '../types';
import { RefreshIcon, DocumentTextIcon } from './icons/Icons';

interface ReportCardProps {
  report: FinalReport;
  onRestart: () => void;
}

const ScoreCircle: React.FC<{ score: number }> = ({ score }) => {
  const getScoreColor = (s: number) => {
    if (s >= 8) return 'text-green-400';
    if (s >= 5) return 'text-yellow-400';
    return 'text-red-400';
  };

  const colorClass = useMemo(() => getScoreColor(score), [score]);

  return (
    <div className={`relative w-24 h-24 flex items-center justify-center`}>
      <svg className="w-full h-full" viewBox="0 0 36 36">
        <path
          className="text-gray-700"
          d="M18 2.0845
             a 15.9155 15.9155 0 0 1 0 31.831
             a 15.9155 15.9155 0 0 1 0 -31.831"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          className={`${colorClass}`}
          d="M18 2.0845
             a 15.9155 15.9155 0 0 1 0 31.831
             a 15.9155 15.9155 0 0 1 0 -31.831"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray={`${score * 10}, 100`}
        />
      </svg>
      <span className={`absolute text-3xl font-bold ${colorClass}`}>{score.toFixed(1)}</span>
    </div>
  );
};

const FeedbackCategoryCard: React.FC<{ point: FeedbackPoint }> = ({ point }) => {
  return (
    <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-indigo-400">{point.category}</h3>
        <span className={`text-2xl font-bold ${point.score >= 8 ? 'text-green-400' : point.score >= 5 ? 'text-yellow-400' : 'text-red-400'}`}>
          {point.score.toFixed(1)} / 10
        </span>
      </div>
      <p className="text-gray-300 mb-4 italic">"{point.comment}"</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h4 className="font-semibold text-green-400 mb-2">Strengths:</h4>
          <ul className="list-disc list-inside text-gray-300 space-y-1">
            {point.strengths.split('- ').filter(s => s.trim()).map((s, i) => <li key={i}>{s.trim()}</li>)}
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-yellow-400 mb-2">Areas for Improvement:</h4>
          <ul className="list-disc list-inside text-gray-300 space-y-1">
            {point.areasForImprovement.split('- ').filter(s => s.trim()).map((s, i) => <li key={i}>{s.trim()}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
};

const FillerWordCounter: React.FC<{ counts: { [key: string]: number } }> = ({ counts }) => {
  const fillerWords = Object.entries(counts)
    .filter(([, count]) => (count as number) > 0)
    .sort(([, a], [, b]) => (b as number) - (a as number));

  if (fillerWords.length === 0) {
    return null;
  }

  return (
    <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
      <h2 className="text-2xl font-bold mb-3">Filler Word Analysis</h2>
      <p className="text-gray-400 mb-4">Reducing filler words can make your speech more impactful. Here's a breakdown of words detected:</p>
      <div className="flex flex-wrap gap-3">
        {fillerWords.map(([word, count]) => (
          <div key={word} className="bg-gray-700 rounded-full px-4 py-2 flex items-center gap-3">
            <span className="font-mono text-lg text-white capitalize">{word}</span>
            <span className="bg-indigo-500 text-white text-sm font-bold rounded-full w-6 h-6 flex items-center justify-center">{count as number}</span>
          </div>
        ))}
      </div>
    </div>
  );
};


const ReportCard: React.FC<ReportCardProps> = ({ report, onRestart }) => {
  return (
    <div className="w-full h-full flex flex-col p-2">
      <header className="flex-shrink-0 mb-6">
        <h1 className="text-4xl font-extrabold text-center">Your Feedback Report</h1>
      </header>
      
      <div className="flex-grow overflow-y-auto pr-4 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-gray-800 p-6 rounded-lg border border-gray-700 flex flex-col items-center justify-center text-center">
            <h2 className="text-2xl font-bold mb-4">Overall Score</h2>
            <ScoreCircle score={report.overallScore} />
          </div>
          <div className="lg:col-span-2 bg-gray-800 p-6 rounded-lg border border-gray-700">
            <h2 className="text-2xl font-bold mb-2">AI Coach Summary</h2>
            <p className="text-gray-300 text-lg">{report.summary}</p>
          </div>
        </div>
        
        {report.fillerWordCount && <FillerWordCounter counts={report.fillerWordCount} />}
        
        <div className="space-y-6">
          {report.feedbackPoints.map(point => (
            <FeedbackCategoryCard key={point.category} point={point} />
          ))}
        </div>

        <details className="bg-gray-800/50 rounded-lg p-1">
            <summary className="cursor-pointer text-lg font-semibold p-4 text-gray-300 hover:text-white">
                View Full Transcript
            </summary>
            <div className="p-4 border-t border-gray-700">
                <p className="text-sm text-gray-400 whitespace-pre-wrap font-mono max-h-60 overflow-y-auto">{report.transcript}</p>
            </div>
        </details>

      </div>

      <footer className="flex-shrink-0 mt-6 text-center">
        <button
          onClick={onRestart}
          className="flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-full transition-colors text-lg"
        >
          <RefreshIcon className="w-6 h-6" />
          Practice Again
        </button>
      </footer>
    </div>
  );
};

export default ReportCard;
