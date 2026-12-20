import { useEffect, useRef } from 'react';
import video from './loading.mp4';
import './loading-intro.css';

export default function LoadingIntro({ onComplete }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onComplete();
      return;
    }
    const playback = videoRef.current?.play();
    playback?.catch(() => onComplete());
  }, [onComplete]);

  return (
    <main className="loading-intro" aria-label="Hacknova 2K27 introduction">
      <video
        ref={videoRef}
        className="loading-intro-video"
        src={video}
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={onComplete}
        onError={onComplete}
      />
      <div className="loading-intro-ribbon loading-intro-ribbon-bottom">
        <span>HACKNOVA 2K27</span>
        <small>Winter Edition</small>
        <span className="loading-intro-ribbon-icon" aria-hidden="true">🎀</span>
      </div>
    </main>
  );
}
