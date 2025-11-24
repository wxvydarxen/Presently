
import React, { useState, useCallback } from 'react';
import { SessionMode, AppState, FinalReport } from './types';
import ModeSelector from './components/ModeSelector';
import SessionView from './components/SessionView';
import ReportCard from './components/ReportCard';
import { generateFinalReport } from './services/geminiService';
import { SparklesIcon, DocumentMagnifyingGlassIcon } from './components/icons/Icons';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>('idle');
  const [sessionMode, setSessionMode] = useState<SessionMode>('presentation');
  const [finalReport, setFinalReport] = useState<FinalReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelectMode = (mode: SessionMode) => {
    setSessionMode(mode);
    setAppState('in_session');
    setError(null);
    setFinalReport(null);
  };

  const handleFinishSession = useCallback(async (transcript: string) => {
    setAppState('analyzing');
    setError(null);
    try {
      const report = await generateFinalReport(transcript, sessionMode);
      setFinalReport(report);
      setAppState('report');
    } catch (e) {
      console.error("Failed to generate report:", e);
      setError("Sorry, I couldn't generate your feedback report. Please try again.");
      setAppState('idle');
    }
  }, [sessionMode]);

  const handleRestart = () => {
    setAppState('idle');
    setFinalReport(null);
    setError(null);
  };

  const renderContent = () => {
    switch (appState) {
      case 'in_session':
        return <SessionView mode={sessionMode} onFinish={handleFinishSession} />;
      case 'analyzing':
        return (
          <div className="flex flex-col items-center justify-center h-full text-center p-4">
            <DocumentMagnifyingGlassIcon className="w-24 h-24 text-indigo-400 animate-pulse" />
            <h2 className="text-3xl font-bold mt-6">Analyzing Your Performance...</h2>
            <p className="text-lg text-gray-400 mt-2">Your AI coach is reviewing your session and preparing detailed feedback. This might take a moment.</p>
          </div>
        );
      case 'report':
        return finalReport ? <ReportCard report={finalReport} onRestart={handleRestart} /> : null;
      case 'idle':
      default:
        return (
            <div className="flex flex-col items-center justify-center h-full text-center p-4">
                {error && <div className="bg-red-900 border border-red-600 text-red-200 px-4 py-3 rounded-lg mb-8" role="alert">{error}</div>}
                <div className="flex items-center text-4xl sm:text-5xl font-extrabold text-white mb-2">
                    <SparklesIcon className="w-12 h-12 sm:w-16 sm:h-16 text-indigo-400 mr-3" />
                    <h1>Presently</h1>
                </div>
                <p className="text-lg text-gray-300 mb-10 max-w-2xl">
                    Get real-time feedback on your presentation and interview skills. Choose a mode below to start your practice session.
                </p>
                <ModeSelector onSelectMode={handleSelectMode} />
            </div>
        );
    }
  };

  return (
    <main className="bg-gray-900 min-h-screen w-full flex flex-col items-center justify-center font-sans">
        <div className="w-full h-screen max-w-7xl mx-auto p-4">
            {renderContent()}
        </div>
    </main>
  );
};

export default App;