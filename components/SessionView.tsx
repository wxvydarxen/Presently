import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { SessionMode } from '../types';
import { createPcmBlob } from '../utils/audioUtils';
import { INTERVIEW_QUESTIONS } from '../constants';
import { MicrophoneIcon, StopCircleIcon, VideoCameraIcon, VideoCameraSlashIcon, ArrowRightCircleIcon } from './icons/Icons';
import FaceTrackingOverlay from './FaceTrackingOverlay';

interface SessionViewProps {
  mode: SessionMode;
  onFinish: (transcript: string) => void;
}

// Sub-component for the interview preparation screen, now designed as an overlay content
const InterviewPrepContent: React.FC<{
    question: { category: string, question: string };
    timeLeft: number;
    onStart: () => void;
}> = ({ question, timeLeft, onStart }) => {
    return (
        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-center p-6 z-10">
            <p className="text-xl font-semibold text-indigo-400">{question.category}</p>
            <h2 className="text-3xl md:text-4xl font-bold my-4 max-w-4xl">{question.question}</h2>
            <div className="my-8 flex flex-col items-center">
                <p className="text-lg text-gray-300 mb-2">Prepare your answer. You have:</p>
                <div className="text-7xl font-mono font-bold text-white bg-gray-800 rounded-2xl px-8 py-4">{timeLeft}</div>
            </div>
            <button onClick={onStart} className="flex items-center gap-3 bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-8 rounded-full transition-colors text-xl">
                <ArrowRightCircleIcon className="w-8 h-8"/>
                I'm Ready, Start Answering
            </button>
        </div>
    );
};


const SessionView: React.FC<SessionViewProps> = ({ mode, onFinish }) => {
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [status, setStatus] = useState('Initializing...');
  const [transcript, setTranscript] = useState('');
  const [elapsedTime, setElapsedTime] = useState(0);

  // Interview mode specific state
  type InterviewState = 'preparing' | 'answering';
  const [interviewState, setInterviewState] = useState<InterviewState>('preparing');
  const [questions, setQuestions] = useState<{ category: string; question: string; }[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [prepTimeLeft, setPrepTimeLeft] = useState(60);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const sessionPromiseRef = useRef<any>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const fullTranscriptRef = useRef('');
  const partialTranscriptRef = useRef('');
  const timerIntervalRef = useRef<number | null>(null);
  const prepTimerIntervalRef = useRef<number | null>(null);
  
  const stopAllTimers = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (prepTimerIntervalRef.current) clearInterval(prepTimerIntervalRef.current);
  };

  const startSession = useCallback(async () => {
    try {
        setStatus('Requesting permissions...');
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        mediaStreamRef.current = stream;
        if (videoRef.current) {
            videoRef.current.srcObject = stream;
        }
        setIsCameraOn(true);

        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        setStatus('Connecting to AI Coach...');

        sessionPromiseRef.current = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            callbacks: {
                onopen: () => {
                    // In presentation mode, start capturing immediately.
                    // In interview mode, we wait for the user to be ready.
                    if (mode === 'presentation') {
                        setStatus('Connected. Start speaking!');
                        startAnswering();
                    } else {
                        setStatus('Connected. Prepare your answer.');
                    }
                },
                onmessage: (message: LiveServerMessage) => {
                    if (message.serverContent?.inputTranscription) {
                        const text = message.serverContent.inputTranscription.text;
                        partialTranscriptRef.current += text;
                        // Show rolling transcript of the current answer
                        setTranscript(partialTranscriptRef.current.slice(-200)); 
                    }
                    if (message.serverContent?.turnComplete) {
                        partialTranscriptRef.current += ' ';
                    }
                },
                onerror: (e: ErrorEvent) => {
                    console.error('Live session error:', e);
                    setStatus('Connection error. Please try again.');
                    finishSession();
                },
                onclose: () => console.debug('Live session closed'),
            },
            config: {
                inputAudioTranscription: {},
                responseModalities: [Modality.AUDIO],
            },
        });
    } catch (err) {
      console.error('Error starting capture:', err);
      setStatus('Failed to access camera/microphone.');
    }
  }, [mode]);

  const startAnswering = useCallback(() => {
    if (!mediaStreamRef.current) return;
    
    stopAllTimers();
    setInterviewState('answering');
    partialTranscriptRef.current = ''; // Reset for new answer
    setTranscript('');
    
    // Start audio processing
    // FIX: Cast window to `any` to allow access to vendor-prefixed `webkitAudioContext` for broader browser support.
    if (!inputAudioContextRef.current) {
        inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    }

    const source = inputAudioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
    scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);

    scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
        const pcmBlob = createPcmBlob(inputData);
        sessionPromiseRef.current?.then((session: any) => {
            session.sendRealtimeInput({ media: pcmBlob });
        });
    };
    source.connect(scriptProcessorRef.current);
    scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
    
    setIsSessionActive(true);
    setStatus('Recording... Speak now.');

    // Start elapsed timer
    timerIntervalRef.current = window.setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);

  }, []);
  
  const finishSession = useCallback(() => {
    stopAllTimers();
    setIsSessionActive(false);

    mediaStreamRef.current?.getTracks().forEach(track => track.stop());
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    scriptProcessorRef.current?.disconnect();
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
        inputAudioContextRef.current.close();
    }

    sessionPromiseRef.current?.then((session: any) => session.close());

    onFinish(fullTranscriptRef.current);
  }, [onFinish]);

  const handleFinishAnswer = useCallback(() => {
    // Append the last answer to the full transcript
    const currentQuestion = questions[currentQuestionIndex];
    fullTranscriptRef.current += `\n\n---\n\n**Question ${currentQuestionIndex + 1}: ${currentQuestion.question}**\n\n${partialTranscriptRef.current}`;
    
    scriptProcessorRef.current?.disconnect();
    stopAllTimers();
    setIsSessionActive(false);

    if (currentQuestionIndex < questions.length - 1) {
        // Move to next question
        setCurrentQuestionIndex(prev => prev + 1);
        setInterviewState('preparing');
        setPrepTimeLeft(60);
    } else {
        // Finish the interview
        finishSession();
    }
  }, [currentQuestionIndex, questions, finishSession]);

  useEffect(() => {
    if (mode === 'interview') {
        const shuffle = (array: any[]) => [...array].sort(() => Math.random() - 0.5);
        const randomQuestions = shuffle(INTERVIEW_QUESTIONS).slice(0, 5);
        setQuestions(randomQuestions);
    }
    startSession();

    return () => {
        finishSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, startSession]); // Intentionally not including finishSession to avoid re-running

  useEffect(() => {
      if (mode === 'interview' && interviewState === 'preparing') {
          stopAllTimers();
          prepTimerIntervalRef.current = window.setInterval(() => {
              setPrepTimeLeft(prev => {
                  if (prev <= 1) {
                      startAnswering();
                      return 0;
                  }
                  return prev - 1;
              });
          }, 1000);
      }
      return () => {
        if(prepTimerIntervalRef.current) clearInterval(prepTimerIntervalRef.current);
      }
  }, [mode, interviewState, startAnswering]);
  
  const toggleCamera = () => {
    if (mediaStreamRef.current) {
        const videoTrack = mediaStreamRef.current.getVideoTracks()[0];
        if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled;
            setIsCameraOn(videoTrack.enabled);
        }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const isInterviewPrepping = mode === 'interview' && interviewState === 'preparing';

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-4xl flex justify-between items-start mb-4">
            <h2 className="text-2xl font-bold bg-gray-800 px-4 py-2 rounded-lg">
                Mode: <span className="capitalize text-indigo-400">{mode}</span>
            </h2>
            {!isInterviewPrepping && (
                <div className="text-2xl font-mono bg-gray-800 px-4 py-2 rounded-lg">{formatTime(elapsedTime)}</div>
            )}
        </div>

        <div className="relative w-full max-w-4xl aspect-video bg-black rounded-xl overflow-hidden shadow-2xl shadow-indigo-500/20">
            <video ref={videoRef} autoPlay muted className="w-full h-full object-cover transform -scale-x-100"></video>
            <FaceTrackingOverlay videoElement={videoRef.current} />
            
            {!isCameraOn && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-20">
                    <VideoCameraSlashIcon className="w-24 h-24 text-gray-500" />
                </div>
            )}

            {isInterviewPrepping && questions.length > 0 && (
                <InterviewPrepContent 
                    question={questions[currentQuestionIndex]} 
                    timeLeft={prepTimeLeft} 
                    onStart={startAnswering} 
                />
            )}

            {!isInterviewPrepping && (
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                    <p className="text-lg font-semibold flex items-center">
                        <MicrophoneIcon className={`w-6 h-6 mr-2 ${isSessionActive ? 'text-red-500 animate-pulse' : 'text-gray-400'}`} />
                        {status}
                    </p>
                </div>
            )}
        </div>
        
        <div className="w-full max-w-4xl h-24 bg-gray-800/50 rounded-lg p-3 text-gray-300 overflow-y-auto mt-4">
            <p className="font-mono text-sm">{transcript || "Live transcript will appear here..."}</p>
        </div>

        <div className="mt-6 flex items-center justify-center gap-4 w-full max-w-4xl" style={{minHeight: '68px'}}>
            {!isInterviewPrepping && (
                <>
                    <button
                        onClick={toggleCamera}
                        className="p-4 bg-gray-700 rounded-full hover:bg-gray-600 transition-colors"
                        title={isCameraOn ? "Turn Camera Off" : "Turn Camera On"}
                    >
                        {isCameraOn ? <VideoCameraIcon className="w-7 h-7" /> : <VideoCameraSlashIcon className="w-7 h-7" />}
                    </button>

                    {mode === 'presentation' ? (
                        <button
                            onClick={finishSession}
                            disabled={!isSessionActive}
                            className="flex items-center gap-3 bg-red-600 hover:bg-red-700 disabled:bg-red-900 disabled:text-gray-400 text-white font-bold py-4 px-8 rounded-full transition-colors text-xl"
                            >
                            <StopCircleIcon className="w-8 h-8"/>
                            Finish & Get Feedback
                        </button>
                    ) : (
                        <button
                            onClick={handleFinishAnswer}
                            disabled={!isSessionActive}
                            className="flex items-center gap-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-900 disabled:text-gray-400 text-white font-bold py-4 px-8 rounded-full transition-colors text-xl"
                        >
                            {currentQuestionIndex < questions.length - 1 ? 
                                <><ArrowRightCircleIcon className="w-8 h-8"/> Next Question</> :
                                <><StopCircleIcon className="w-8 h-8"/> Finish Interview</>
                            }
                        </button>
                    )}
                
                    <div className="w-16"></div> {/* Spacer to balance the layout */}
                </>
            )}
        </div>
    </div>
  );
};

export default SessionView;
