import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { PlayCircle, Edit3, CheckCircle2, RotateCcw } from 'lucide-react';
import { hsk1 } from '../utils/hskData';
import './CharacterTrainer.css';

export default function CharacterTrainer() {
  const writerRef = useRef(null);
  const containerRef = useRef(null);
  const [currentChar, setCurrentChar] = useState(hsk1[0]);
  const [mode, setMode] = useState('view'); // 'view' or 'quiz'
  const [quizStatus, setQuizStatus] = useState(null); // null, 'in-progress', 'success'

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize HanziWriter once
    if (!writerRef.current) {
      writerRef.current = HanziWriter.create(containerRef.current, currentChar.char, {
        width: 300,
        height: 300,
        padding: 20,
        strokeColor: '#f0f0f5', // text-main
        radicalColor: '#00ff88', // green highlight
        outlineColor: '#333344',
        drawingColor: '#00ff88',
        drawingWidth: 16,
        showOutline: true,
        showCharacter: false,
        strokeAnimationSpeed: 1.5,
        delayBetweenStrokes: 200,
      });
    } else {
      // Update character
      writerRef.current.setCharacter(currentChar.char);
    }
    
    setMode('view');
    setQuizStatus(null);
  }, [currentChar]);

  const animateStrokes = () => {
    if (writerRef.current) {
      setMode('animate');
      writerRef.current.animateCharacter({
        onComplete: () => setMode('view')
      });
    }
  };

  const startQuiz = () => {
    if (writerRef.current) {
      setMode('quiz');
      setQuizStatus('in-progress');
      writerRef.current.quiz({
        onComplete: () => {
          setQuizStatus('success');
          // Add a little celebration animation here later
        },
        onMistake: (strokeData) => {
          console.log('Mistake!', strokeData);
        }
      });
    }
  };

  const resetQuiz = () => {
    if (writerRef.current && mode === 'quiz') {
      writerRef.current.cancelQuiz();
      startQuiz();
    }
  };

  return (
    <div className="feature-container">
      <div className="trainer-header">
        <div>
          <h2>Character Trainer</h2>
          <p className="subtitle">Learn stroke order and practice writing</p>
        </div>
      </div>

      <div className="trainer-grid">
        <div className="character-list glass-panel">
          <h3 className="section-title">HSK Level 1</h3>
          <div className="grid-list">
            {hsk1.map((item, idx) => (
              <button 
                key={idx}
                className={`char-btn ${currentChar.char === item.char ? 'active' : ''}`}
                onClick={() => setCurrentChar(item)}
              >
                <div className="char-symbol">{item.char}</div>
                <div className="char-pinyin">{item.pinyin}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="canvas-section glass-panel">
          <div className="char-info">
            <h1 className="main-char">{currentChar.char}</h1>
            <div className="pinyin-meaning">
              <span className="pinyin">{currentChar.pinyin}</span>
              <span className="dot">•</span>
              <span className="meaning">{currentChar.meaning}</span>
            </div>
          </div>

          <div className="writer-container" ref={containerRef}>
            {/* SVG injected via HanziWriter */}
          </div>

          <div className="controls">
            <button className="primary" onClick={animateStrokes} disabled={mode === 'quiz'}>
              <PlayCircle size={18} /> Watch
            </button>
            
            {mode === 'quiz' ? (
              <button className="secondary" onClick={resetQuiz}>
                <RotateCcw size={18} /> Restart Quiz
              </button>
            ) : (
              <button className="accent" onClick={startQuiz}>
                <Edit3 size={18} /> Draw
              </button>
            )}
          </div>

          {quizStatus === 'success' && (
            <div className="success-banner">
              <CheckCircle2 color="var(--success)" size={24} />
              <span>Perfect! Stroke order is correct.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
