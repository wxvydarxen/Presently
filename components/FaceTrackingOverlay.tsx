import React, { useEffect, useRef, useState } from 'react';

// Declare MediaPipe types for TypeScript
declare const FaceMesh: any;

interface FaceTrackingOverlayProps {
  videoElement: HTMLVideoElement | null;
}

const WARNING_TIMEOUT = 2000; // ms to display warning

// Simple state to track head position warnings
type WarningState = 'none' | 'left' | 'right';

const FaceTrackingOverlay: React.FC<FaceTrackingOverlayProps> = ({ videoElement }) => {
  const [warning, setWarning] = useState<WarningState>('none');
  const warningTimeoutRef = useRef<number | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!videoElement) return;

    let faceMesh: any = null;

    function onResults(results: any) {
      let newWarning: WarningState = 'none';

      if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
        const landmarks = results.multiFaceLandmarks[0];

        // Heuristic for Yaw (looking left/right) using cheek landmarks
        const p1 = landmarks[234]; // Left cheek
        const p2 = landmarks[454]; // Right cheek
        const nose = landmarks[1]; // Nose tip

        if (p1 && p2 && nose) {
            const leftDist = nose.x - p1.x;
            const rightDist = p2.x - nose.x;
            const ratio = leftDist / rightDist;

            if (ratio > 1.8) {
              newWarning = 'right';
            } else if (ratio < 0.55) {
              newWarning = 'left';
            }
        }
      }
      
      setWarning(currentWarning => {
        if (newWarning !== 'none' && currentWarning !== newWarning) {
            if(warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current);
            warningTimeoutRef.current = window.setTimeout(() => {
                setWarning('none');
            }, WARNING_TIMEOUT);
            return newWarning;
        }
        return currentWarning;
      });
    }

    const startProcessing = () => {
        faceMesh = new FaceMesh({
            locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
        });

        faceMesh.setOptions({
            maxNumFaces: 1,
            refineLandmarks: true,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5,
        });

        faceMesh.onResults(onResults);
        
        const processVideo = async () => {
            try {
                if (videoElement.videoWidth > 0 && videoElement.videoHeight > 0) {
                   await faceMesh.send({ image: videoElement });
                }
            } catch(e) {
                console.error("FaceMesh processing error:", e);
            }
            animationFrameIdRef.current = requestAnimationFrame(processVideo);
        };
        processVideo();
    };

    if (videoElement.readyState >= 2) { // HAVE_CURRENT_DATA
        startProcessing();
    } else {
        videoElement.oncanplay = () => {
            startProcessing();
        };
    }

    return () => {
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
      if (faceMesh) {
        faceMesh.close();
      }
      if (warningTimeoutRef.current) {
        clearTimeout(warningTimeoutRef.current);
      }
    };
  }, [videoElement]);

  const getWarningMessage = () => {
      switch(warning) {
          case 'left':
          case 'right':
              return 'Center your face to the camera';
          default:
              return null;
      }
  }

  const message = getWarningMessage();
  if (!message) return null;

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300">
      <div className="bg-black/60 text-white px-6 py-3 rounded-lg flex items-center gap-3 border border-yellow-400 shadow-lg">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <span className="font-semibold">{message}</span>
      </div>
    </div>
  );
};

export default FaceTrackingOverlay;