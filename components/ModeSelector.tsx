
import React from 'react';
import { SessionMode } from '../types';
import { PresentationIcon, InterviewIcon } from './icons/Icons';

interface ModeSelectorProps {
  onSelectMode: (mode: SessionMode) => void;
}

const ModeSelector: React.FC<ModeSelectorProps> = ({ onSelectMode }) => {
  return (
    <div className="flex flex-col sm:flex-row gap-6">
      <button
        onClick={() => onSelectMode('presentation')}
        className="group flex flex-col items-center justify-center bg-gray-800 hover:bg-indigo-600 border border-gray-700 rounded-xl p-8 w-64 h-64 transition-all duration-300 transform hover:-translate-y-1 hover:shadow-2xl hover:shadow-indigo-500/30"
      >
        <PresentationIcon className="w-20 h-20 text-gray-400 group-hover:text-white transition-colors" />
        <span className="mt-4 text-2xl font-bold text-white">Presentation Mode</span>
        <span className="mt-1 text-sm text-gray-400 group-hover:text-gray-200">Practice your speeches</span>
      </button>
      <button
        onClick={() => onSelectMode('interview')}
        className="group flex flex-col items-center justify-center bg-gray-800 hover:bg-purple-600 border border-gray-700 rounded-xl p-8 w-64 h-64 transition-all duration-300 transform hover:-translate-y-1 hover:shadow-2xl hover:shadow-purple-500/30"
      >
        <InterviewIcon className="w-20 h-20 text-gray-400 group-hover:text-white transition-colors" />
        <span className="mt-4 text-2xl font-bold text-white">Interview Mode</span>
        <span className="mt-1 text-sm text-gray-400 group-hover:text-gray-200">Nail your Q&A</span>
      </button>
    </div>
  );
};

export default ModeSelector;
