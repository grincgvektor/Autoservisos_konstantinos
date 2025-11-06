import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';

interface CameraViewProps {
  isVisible: boolean;
  isSessionActive: boolean;
  sendImage: (base64Data: string) => void;
}

export interface CameraViewRef {
  triggerScreenshot: () => void;
}

const FRAME_RATE = 2; // Send 2 frames per second
const JPEG_QUALITY = 0.7;

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64data = reader.result as string;
      // remove the data URL prefix e.g. "data:image/jpeg;base64,"
      resolve(base64data.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};


export const CameraView = forwardRef<CameraViewRef, CameraViewProps>(({ isVisible, isSessionActive, sendImage }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameIntervalRef = useRef<number | null>(null);

  useImperativeHandle(ref, () => ({
    triggerScreenshot: () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState >= 2 && video.videoWidth > 0) {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        
        const dataUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `konstantinos-autoservisos-${new Date().toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-')}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    }
  }));

  useEffect(() => {
    const setupCamera = async () => {
      if (isVisible) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
          if (videoRef.current) {
            streamRef.current = stream;
            videoRef.current.srcObject = stream;
          }
        } catch (err) {
          console.error("Error accessing camera:", err);
        }
      } else {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
          if (videoRef.current) {
            videoRef.current.srcObject = null;
          }
        }
      }
    };
    setupCamera();
    
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [isVisible]);

  useEffect(() => {
    if (isVisible && isSessionActive) {
      frameIntervalRef.current = window.setInterval(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState >= 2) { // HAVE_CURRENT_DATA
          const ctx = canvas.getContext('2d');
          if (ctx) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
            canvas.toBlob(
              async (blob) => {
                if (blob) {
                  const base64Data = await blobToBase64(blob);
                  sendImage(base64Data);
                }
              },
              'image/jpeg',
              JPEG_QUALITY
            );
          }
        }
      }, 1000 / FRAME_RATE);
    } else {
      if (frameIntervalRef.current) {
        clearInterval(frameIntervalRef.current);
        frameIntervalRef.current = null;
      }
    }

    return () => {
      if (frameIntervalRef.current) {
        clearInterval(frameIntervalRef.current);
      }
    };
  }, [isVisible, isSessionActive, sendImage]);


  return (
    <div className={`w-full aspect-video bg-black rounded-lg overflow-hidden shadow-lg border border-gray-700 flex items-center justify-center flex-shrink-0 transition-all duration-300 ${isVisible ? 'max-h-96' : 'max-h-0 !p-0 !border-0'}`}>
      <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
});