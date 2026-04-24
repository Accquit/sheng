import { useEffect, useRef, useState } from 'react';
import { Play, Square, Settings, Volume2 } from 'lucide-react';
import { detectPitch } from 'pitchfinder';
import './ToneVisualizer.css';

const TONES = [
  { id: 1, name: 'Flat (1st Tone)', color: 'var(--tone-1)' },
  { id: 2, name: 'Rising (2nd Tone)', color: 'var(--tone-2)' },
  { id: 3, name: 'Dip (3rd Tone)', color: 'var(--tone-3)' },
  { id: 4, name: 'Falling (4th Tone)', color: 'var(--tone-4)' }
];

export default function ToneVisualizer() {
  const canvasRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);
  const reqIdRef = useRef(null);
  
  const [isListening, setIsListening] = useState(false);
  const [activeTone, setActiveTone] = useState(1);
  const [pitchHistory, setPitchHistory] = useState([]);

  // Setup AMDF pitch detection from pitchfinder
  const detect = useRef(null);

  const startListening = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      audioCtxRef.current = audioCtx;
      
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 4096; // Higher resolution
      analyserRef.current = analyser;
      
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      
      detect.current = detectPitch('AMDF', { sampleRate: audioCtx.sampleRate });
      
      setIsListening(true);
      setPitchHistory([]);
      renderLoop();
    } catch (err) {
      console.error('Error accessing microphone:', err);
    }
  };

  const stopListening = () => {
    if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (audioCtxRef.current) audioCtxRef.current.close();
    
    setIsListening(false);
  };

  useEffect(() => {
    return () => stopListening(); // Cleanup on unmount
  }, []);

  const renderLoop = () => {
    if (!analyserRef.current || !canvasRef.current) return;
    
    const analyser = analyserRef.current;
    const bufferLength = analyser.fftSize;
    const dataArray = new Float32Array(bufferLength);
    
    // Get time domain data as floats (between -1.0 and 1.0)
    analyser.getFloatTimeDomainData(dataArray);
    
    // Calculate volume
    let sumSquares = 0;
    for (let i = 0; i < bufferLength; i++) {
      sumSquares += dataArray[i] * dataArray[i];
    }
    const rms = Math.sqrt(sumSquares / bufferLength);
    
    // Only detect pitch if volume is above threshold
    let pitch = null;
    if (rms > 0.01) {
      pitch = detect.current(dataArray);
    }

    setPitchHistory(prev => {
      const newHistory = [...prev, pitch];
      if (newHistory.length > 100) newHistory.shift(); // Keep last 100 samples
      return newHistory;
    });

    draw(pitchHistory); // We'll use the functional state via a ref if needed, but doing it directly won't capture state well.
    // Actually, Better to draw inline with current calculated array so it's fresh.
    
    reqIdRef.current = requestAnimationFrame(renderLoop);
  };

  // Safe draw function utilizing refs to avoid state closures
  const historyRef = useRef([]);
  useEffect(() => {
    historyRef.current = pitchHistory;
    drawCanvas();
  }, [pitchHistory, activeTone]); // Re-draw when history changes

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Draw Tone Guideline
    drawGuideline(ctx, width, height);

    // Draw Pitch History
    const history = historyRef.current;
    if (history.length === 0) return;

    ctx.beginPath();
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    const sliceWidth = width / 100;
    
    // Simple normalization bounds
    const maxPitch = 500; // Expected max Hz for normal speech
    const minPitch = 50;  // Expected min Hz
    
    let isDrawing = false;

    for (let i = 0; i < history.length; i++) {
      const p = history[i];
      const x = i * sliceWidth;
      
      if (p && p > minPitch && p < maxPitch) {
        // Log scale makes pitch visually better, but linear is ok for simple visualizer
        const normalizedY = Math.max(0, Math.min(1, (p - 100) / 300)); 
        const y = height - (normalizedY * height * 0.8) - (height * 0.1); // Pad top/bottom
        
        // Color based on active tone logic later. For now, solid neon
        ctx.strokeStyle = '#fff';
        
        if (!isDrawing) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          isDrawing = true;
        } else {
          ctx.lineTo(x, y);
        }
      } else {
        if (isDrawing) {
          ctx.stroke();
          isDrawing = false;
        }
      }
    }
    
    if (isDrawing) {
      ctx.stroke();
    }
  };

  const drawGuideline = (ctx, width, height) => {
    ctx.beginPath();
    ctx.lineWidth = 6;
    ctx.setLineDash([10, 15]);
    
    const toneColor = TONES.find(t => t.id === activeTone).color;
    ctx.strokeStyle = toneColor + '40'; // Low opacity
    
    const padX = width * 0.1;
    const drawW = width * 0.8;
    const padY = height * 0.2;
    const drawH = height * 0.6;
    const baseY = height - padY;
    
    // Tone shapes
    if (activeTone === 1) {
      // Flat (high)
      ctx.moveTo(padX, padY);
      ctx.lineTo(padX + drawW, padY);
    } else if (activeTone === 2) {
      // Rising (starts mid, ends high)
      ctx.moveTo(padX, baseY - drawH * 0.3);
      ctx.lineTo(padX + drawW, padY);
    } else if (activeTone === 3) {
      // Dip (mid-low, dip low, then high)
      ctx.moveTo(padX, baseY - drawH * 0.2);
      ctx.lineTo(padX + drawW * 0.3, baseY);
      ctx.lineTo(padX + drawW, padY);
    } else if (activeTone === 4) {
      // Falling (starts high, ends low)
      ctx.moveTo(padX, padY);
      ctx.lineTo(padX + drawW, baseY);
    }
    
    ctx.stroke();
    ctx.setLineDash([]);
  };

  return (
    <div className="feature-container">
      <div className="visualizer-header">
        <div>
          <h2>Tone Visualizer</h2>
          <p className="subtitle">Match your pitch to the target tone curve</p>
        </div>
        <button 
          className={isListening ? 'accent' : 'primary'} 
          onClick={isListening ? stopListening : startListening}
        >
          {isListening ? <><Square size={16} /> Stop Recording</> : <><Play size={16} /> Start Microphone</>}
        </button>
      </div>

      <div className="tone-selector">
        {TONES.map(t => (
          <button 
            key={t.id} 
            className={`tone-btn ${activeTone === t.id ? 'active' : ''}`}
            onClick={() => setActiveTone(t.id)}
            style={{ '--tone-color': t.color }}
          >
            {t.name}
          </button>
        ))}
      </div>

      <div className="canvas-wrapper glass-panel">
        <canvas 
          ref={canvasRef} 
          width={800} 
          height={400} 
          className="visualizer-canvas"
        />
        {!isListening && (
          <div className="canvas-overlay">
            <Volume2 size={48} className="pulse-icon" />
            <p>Click "Start Microphone" to practice</p>
          </div>
        )}
      </div>
    </div>
  );
}
