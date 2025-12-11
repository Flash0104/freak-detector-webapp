import { useEffect, useRef } from 'react';
import { useFreakDetector } from './hooks/useFreakDetector';

const MEME_PATHS: Record<string, string> = {
  tongue_shake: '/memes/freaky-orca.gif',
  hand_chin: '/memes/monkeythink.jpg',
  head_nod: '/memes/ishowspeed.gif',
  one_finger_up: '/memes/monkeyrealize.jpeg',
  hands_on_head: '/memes/ishowspeed-wow.gif',
  rubbing_palms: '/memes/happymerchand1.jpg',
  idle: '/memes/monkeytruth.jpg',
};

function App() {
  const internalVideoRef = useRef<HTMLVideoElement>(null);

  const activeMeme = useFreakDetector(internalVideoRef);

  useEffect(() => {
    if (activeMeme === 'rubbing_palms') {
      const audio = new Audio('/memes/Hava Nagila Original.mp3');
      audio.loop = true;
      audio.play().catch(e => console.error("Audio play failed", e));

      return () => {
        audio.pause();
        audio.currentTime = 0;
      };
    }
  }, [activeMeme]);

  const memePath = activeMeme ? MEME_PATHS[activeMeme] : MEME_PATHS['idle'];
  const isVideo = memePath?.endsWith('.mp4');

  return (
    <div className="min-h-screen w-full bg-neutral-900 text-white flex flex-col items-center justify-center p-4 font-sans">
      <h1 className="text-4xl font-bold mb-8 bg-gradient-to-r from-purple-400 to-pink-600 bg-clip-text text-transparent">
        Freak Detector
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-6xl aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-neutral-800">
        {/* Webcam Section */}
        <div className="relative h-full bg-neutral-800 flex items-center justify-center overflow-hidden">
          <RawWebcam videoRef={internalVideoRef} />

          <div className="absolute bottom-4 left-4 bg-black/50 px-3 py-1 rounded-full text-sm font-medium backdrop-blur-sm">
            Live Feed
          </div>
        </div>

        {/* Meme Section */}
        <div className="relative h-full bg-neutral-800 flex items-center justify-center overflow-hidden">
          {memePath && (
            isVideo ? (
              <video
                src={memePath}
                autoPlay
                loop
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={memePath}
                alt="Reaction"
                className="w-full h-full object-cover"
              />
            )
          )}

          <div className="absolute bottom-4 right-4 bg-black/50 px-3 py-1 rounded-full text-sm font-medium backdrop-blur-sm">
            Reaction: {activeMeme?.replace('_', ' ').toUpperCase() || 'IDLE'}
          </div>
        </div>
      </div>

      <div className="mt-8 text-neutral-400 text-sm text-center">
        <p>Gestures: Tongue Shake 😛 | Head Nod 🟢 | Hand on Chin 🤔 | One Finger ☝️ | Hands on Head 😩 | Rubbing Palms 🤲</p>
      </div>
    </div>
  );
}

const RawWebcam = ({ videoRef }: { videoRef: React.RefObject<HTMLVideoElement | null> }) => {
  useEffect(() => {
    async function setupCamera() {
      if (!videoRef.current) return;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480 }
        });

        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      } catch (err) {
        console.error("Error accessing webcam:", err);
      }
    }

    setupCamera();
  }, [videoRef]);

  return (
    <video
      ref={videoRef}
      className="absolute inset-0 w-full h-full object-cover transform scale-x-[-1]"
      playsInline
      muted
    />
  );
};

export default App;
