import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, PenTool, Sparkles } from 'lucide-react';
import './App.css';
import ToneVisualizer from './components/ToneVisualizer';
import CharacterTrainer from './components/CharacterTrainer';

function App() {
  const [activeTab, setActiveTab] = useState('tone'); // 'tone' or 'character'

  return (
    <div className="app-container">
      <header className="app-header glass-panel">
        <div className="logo-container">
          <Sparkles className="logo-icon" size={24} color="var(--success)" />
          <h1 className="logo-text">Shēng <span className="logo-translation">(声)</span></h1>
        </div>
        <nav className="tab-nav">
          <button 
            className={`tab-btn ${activeTab === 'tone' ? 'active' : ''}`}
            onClick={() => setActiveTab('tone')}
          >
            <Mic size={18} />
            Tone Visualizer
          </button>
          <button 
            className={`tab-btn ${activeTab === 'character' ? 'active' : ''}`}
            onClick={() => setActiveTab('character')}
          >
            <PenTool size={18} />
            Character Trainer
          </button>
        </nav>
      </header>

      <main className="main-content">
        <AnimatePresence mode="wait">
          {activeTab === 'tone' ? (
            <motion.div
              key="tone"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="tab-content"
            >
              <ToneVisualizer />
            </motion.div>
          ) : (
            <motion.div
              key="character"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="tab-content"
            >
              <CharacterTrainer />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;
