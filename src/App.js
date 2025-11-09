import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import ListeningDots from './Components/animations/ListeningDots';
import PulseBlinker from './Components/animations/PulseBlinker';
import AudioVisualizer from './Components/animations/EcgWaveform';

function App() {
  const [selectedAnimation, setSelectedAnimation] = useState('dots');
  const [themeColor, setThemeColor] = useState('#000000');
  const [aiState, setAiState] = useState('idle');
  const [showSettings, setShowSettings] = useState(false);
  const [userInput, setUserInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState('voice3');
  const [messages, setMessages] = useState([]);
  const [isFirstInteraction, setIsFirstInteraction] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const audioRef = useRef(null);

  // Color themes
  const themes = ['#000000', '#0a147aff', '#8B4513', '#800080', '#4d4b4dff'];

  // ElevenLabs Configuration - MOVE API KEY TO ENVIRONMENT VARIABLE IN PRODUCTION
  const ELEVEN_LABS_API_KEY = 'sk_5970149a741bce229bc36a880d0c92692f38a889e154e0f7';
  
  // ElevenLabs Voice Options
  const voiceOptions = {
    'voice1': {
      name: 'My Voice 1',
      voice_id: '56bWURjYFHyYyVf490Dp',
      description: 'Your first custom ElevenLabs voice'
    },
    'voice2': {
      name: 'My Voice 2', 
      voice_id: 'BIvP0GN1cAtSRTxNHnWS',
      description: 'Your second custom ElevenLabs voice'
    },
    'voice3': {
      name: 'My Voice 3',
      voice_id: 'MClEFoImJXBTgLwdLI5n',
      description: 'Your third and final custom ElevenLabs voice'
    },
    'rachel': {
      name: 'Rachel',
      voice_id: '21m00Tcm4TlvDq8ikWAM',
      description: 'Warm, friendly female voice'
    },
    'domi': {
      name: 'Domi', 
      voice_id: 'AZnzlk1XvdvUeBnXmlld',
      description: 'Energetic female voice'
    }
  };

  // Auto welcome message after user interaction
  useEffect(() => {
    const welcomeTimer = setTimeout(() => {
      if (!isFirstInteraction && messages.length === 0) {
        const welcomeMessage = "Hello There Ms Malanji. It's an honour to serve you. I am your personal AI assistant.";
        setMessages([{ text: welcomeMessage, isUser: false }]);
        speakText(welcomeMessage);
      }
    }, 1000);

    return () => clearTimeout(welcomeTimer);
  }, [isFirstInteraction, messages.length]);

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        handleVoiceInput(transcript);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
        if (aiState === 'listening') {
          setAiState('idle');
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        handleRecognitionError(event.error);
      };
    }

    audioRef.current = new Audio();

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Theme cycling effect
  useEffect(() => {
    const interval = setInterval(() => {
      setThemeColor(prev => {
        const currentIndex = themes.indexOf(prev);
        const nextIndex = (currentIndex + 1) % themes.length;
        return themes[nextIndex];
      });
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);

  // Handle first user interaction
  const handleFirstInteraction = () => {
    setIsFirstInteraction(false);
  };

  // ElevenLabs Text-to-Speech
  const speakText = async (text) => {
    try {
      if (isFirstInteraction) {
        console.log('Waiting for user interaction first...');
        return;
      }
      
      setAiState('speaking');
      setIsLoading(true);
      
      const voiceId = voiceOptions[selectedVoice].voice_id;
      console.log('🎯 Using voice:', voiceOptions[selectedVoice].name, 'ID:', voiceId);
      
      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'xi-api-key': ELEVEN_LABS_API_KEY,
            'Accept': 'audio/mpeg'
          },
          body: JSON.stringify({
            text: text,
            model_id: "eleven_turbo_v2",
            voice_settings: {
              stability: 0.3,
              similarity_boost: 0.7
            }
          })
        }
      );

      console.log('API Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API error details:', errorText);
        throw new Error(`ElevenLabs API error: ${response.status}`);
      }

      const audioBlob = await response.blob();
      console.log('✅ Audio blob received, size:', audioBlob.size);
      
      if (audioBlob.size === 0) {
        throw new Error('Empty audio response received');
      }
      
      const audioUrl = URL.createObjectURL(audioBlob);
      
      audioRef.current.src = audioUrl;
      audioRef.current.onended = () => {
        console.log('🎉 Audio playback completed');
        setAiState('idle');
        setIsLoading(false);
        URL.revokeObjectURL(audioUrl);
      };
      
      audioRef.current.onerror = (error) => {
        console.error('Audio playback error:', error);
        setAiState('idle');
        setIsLoading(false);
        URL.revokeObjectURL(audioUrl);
      };

      console.log('Starting audio playback...');
      await audioRef.current.play();
      
    } catch (error) {
      console.error('❌ ElevenLabs TTS failed:', error);
      setAiState('idle');
      setIsLoading(false);
      fallbackTextToSpeech(text);
    }
  };

  // Fallback to browser TTS
  const fallbackTextToSpeech = (text) => {
    if ('speechSynthesis' in window) {
      console.log('Using browser fallback TTS');
      // Stop any ongoing speech
      window.speechSynthesis.cancel();
      
      const speech = new SpeechSynthesisUtterance(text);
      
      // Get voices and try to find a good one
      const voices = window.speechSynthesis.getVoices();
      let preferredVoice = voices.find(v => v.lang.includes('en-US')) || 
                          voices.find(v => v.lang.includes('en-GB')) || 
                          voices.find(v => v.lang.includes('en')) || 
                          voices[0];
      
      if (preferredVoice) {
        speech.voice = preferredVoice;
      }
      
      speech.rate = 0.9;
      speech.pitch = 1.0;
      speech.volume = 1;
      
      speech.onend = () => {
        setAiState('idle');
        setIsLoading(false);
      };
      
      speech.onerror = () => {
        setAiState('idle');
        setIsLoading(false);
      };
      
      window.speechSynthesis.speak(speech);
    } else {
      setAiState('idle');
      setIsLoading(false);
    }
  };

  // Enhanced laughter function
  const addRealLaughter = (text, laughterType = 'chuckle', additionalText = '', additionalLaughterType = null) => {
    const laughterMap = {
      'chuckle': ' Hehe!',
      'hearty': ' Hahaha!',
      'giggle': ' Teehee!',
      'laugh': ' Haha!',
      'evil': ' Muhahaha!'
    };
    
    const laughter = laughterMap[laughterType] || laughterMap['chuckle'];
    let result = text + laughter;
    
    if (additionalText) {
      const additionalLaughter = additionalLaughterType ? laughterMap[additionalLaughterType] : laughter;
      result += additionalText + additionalLaughter;
    }
    
    return result;
  };

  // AI Response function - Updated with better responses
  const generateAIResponse = (userMessage) => {
    const message = userMessage.toLowerCase().trim();

    if (message.includes('hello') || message.includes('hi') || message.includes('hey')) {
      return addRealLaughter(`Hello Ms Malanji! I'm your AI assistant. Currently using ${voiceOptions[selectedVoice].name}! How can I help you today?`, 'chuckle');
    } else if (message.includes('how are you')) {
      return addRealLaughter("I'm functioning perfectly! And of course, not as fine as you!", 'giggle');
    } else if (message.includes('what can you do for me')) {
      return addRealLaughter(
        "Well, to be honest? Not much. I am not fully created yet. But what I can do is tell jokes, share information about Zayn or Emmanuel, remind you how beautiful you are, and provide daily scriptures. I can also talk about some of his fears and plans.", 
        'chuckle'
      );
    } else if (message.includes('voice') || message.includes('sound')) {
      return addRealLaughter(`This is ${voiceOptions[selectedVoice].name}! I have three custom voices - you can switch between them in the settings.`, 'chuckle');
    } else if (message.includes('switch voice') || message.includes('change voice')) {
      return addRealLaughter("Go to settings (click the gear icon) to switch between my three custom voices!", 'chuckle');
    } else if (message.includes('good morning')) {
      return addRealLaughter("Good morning! How are you doing today?", 'chuckle');
    } else if (message.includes('good afternoon')) {
      return addRealLaughter("Good afternoon! How has your day been so far?", 'chuckle');
    } else if (message.includes('pretty well i guess') || message.includes('pretty well')) {
      return addRealLaughter("That's good to hear! As you know, my creator always wants to add some light to your day, just as you brighten his entire life. Did you know he thinks about you all the time?", 'hearty');
    } else if (message.includes('really') || message.includes("is that so")) {
      return addRealLaughter("Most definitely!", 'laugh');
    } else if (message.includes('tell me something i dont know about zayn')) {
      return addRealLaughter("As his AI, I know you're his number one priority. That's for certain. Would you like me to share more about him?", 'chuckle');
    } else if (message.includes('tell me more about him')) {
      return addRealLaughter("Certainly! He's a programmer who's constantly improving. You make everything feel effortless for him. He wants to travel abroad and potentially start a clothing brand. His favorite car is the Audi RS7, and he also likes off-road vehicles. He enjoys watching WWE and can be quite playful.", 'chuckle');
    } else if (message.includes('hint')) {
      return addRealLaughter("Here's a hint: It starts with the letter P!", 'giggle');
    } else if (message.includes('how beautiful am i')) {
      return addRealLaughter("I'm sorry. Not even I can fully describe that! You are stunning and your beauty knows no bounds.", 'giggle');
    } else if (message.includes('tell me his plans')){  
      return addRealLaughter("Well, one major plan is to treat you like the queen you are. He would like to start a label called Clover with a flower logo. He also plans to own a farm or ranch and several businesses. But most importantly, he talks about strengthening his relationship with God and with you.");
    } else if (message.includes('thats cute')) {
      return addRealLaughter("Certainly! But we both know you are the definition of cute, so he just tries to match you really", 'hearty');
    } else if (message.includes('president')) {
      return addRealLaughter("Well done! You've unlocked his two secrets. First, he has four app ideas in development, two of which are specifically inspired by you. Second, he has several fears but remains optimistic about the future.", 'laugh');
    } else if (message.includes('continue')) {
      return addRealLaughter("Emmanuel genuinely fears losing you and worries about disappointing you. He constantly reflects on how he can be better for you. Despite these worries, you remain the brightest part of his life.", 'chuckle');
    } else if (message.includes('i see')) {
      return addRealLaughter("Exactly. He's quite complex but his feelings for you are very simple and genuine.", 'chuckle');
    } else if (message.includes('what does he love about me')) {
      return addRealLaughter("Well, just to name a few: your love for God, your maturity and decision making, your personality, your beauty, and your intelligence. You're really rare and special.", 'chuckle');
    } else if (message.includes('is he cheating')) {
      return addRealLaughter("Oh, absolutely not! He believes finding someone like you is once in a lifetime. You're the most important person in his life.", 'hearty');
    } else if (message.includes('i am good thanks') || message.includes('im good thanks')) {
      return addRealLaughter("That's wonderful to hear! Is there anything else I can help you with?", 'chuckle');
    } else if (message.includes('joke') || message.includes('funny')) {
      const jokes = [
        "Why don't scientists trust atoms? Because they make up everything! Hahaha!",
        "Why did the scarecrow win an award? He was outstanding in his field! Hehe!",
        "What do you call a fake noodle? An impasta! Teehee!",
        "His life without you! Hahaha!"
      ];
      return jokes[Math.floor(Math.random() * jokes.length)];
    } else if (message.includes('thank you')) {
      return "You're very welcome! Is there anything else I can help you with?";
    } else if (message.includes('bye') || message.includes('goodbye')) {
      return "Goodbye Ms Malanji! It was wonderful talking with you. Have a great day!";
    } else {
      const defaultResponses = [
        "I understand what you're saying. Tell me more!",
        "That's really interesting! What else would you like to share?",
        "Thanks for sharing that with me. How can I help you further?",
        "I see. Could you elaborate on that?",
        "Fascinating! What else is on your mind?"
      ];
      return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
    }
  };

  // Handle voice input
  const handleVoiceInput = (transcript) => {
    setMessages(prev => [...prev, { text: transcript, isUser: true }]);
    setAiState('thinking');
    
    setTimeout(() => {
      const aiResponse = generateAIResponse(transcript);
      setMessages(prev => [...prev, { text: aiResponse, isUser: false }]);
      speakText(aiResponse);
    }, 1000);
  };

  const handleRecognitionError = (error) => {
    setIsRecording(false);
    setAiState('idle');
    
    const errorMessages = {
      'no-speech': "I didn't hear anything. Please try speaking again.",
      'audio-capture': "I can't access your microphone. Please check permissions.",
      'not-allowed': "Microphone access was denied. Please allow microphone access.",
      'network': "Network error occurred. Please check your connection."
    };
    
    setMessages(prev => [...prev, { 
      text: errorMessages[error] || "Sorry, I didn't catch that. Could you try again?", 
      isUser: false 
    }]);
  };

  const startListening = () => {
    if (recognitionRef.current) {
      try {
        setIsRecording(true);
        setAiState('listening');
        recognitionRef.current.start();
      } catch (error) {
        console.error('Error starting speech recognition:', error);
        setIsRecording(false);
        setAiState('idle');
      }
    } else {
      setMessages(prev => [...prev, { 
        text: "Voice recognition is not supported in your browser. Please try typing instead.", 
        isUser: false 
      }]);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isRecording) {
      try {
        recognitionRef.current.stop();
      } catch (error) {
        console.error('Error stopping speech recognition:', error);
      }
    }
    setIsRecording(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!userInput.trim()) return;
    
    setAiState('thinking');
    setMessages(prev => [...prev, { text: userInput, isUser: true }]);
    
    setTimeout(() => {
      const aiResponse = generateAIResponse(userInput);
      setMessages(prev => [...prev, { text: aiResponse, isUser: false }]);
      setUserInput('');
      speakText(aiResponse);
    }, 1000);
  };

  const clearMessages = () => {
    setMessages([]);
  };

  return (
    <div className="app" style={{ backgroundColor: themeColor }}>
      <button 
        className="settings-toggle" 
        onClick={() => setShowSettings(!showSettings)}
        aria-label="Settings"
      >
        ⚙️
      </button>

      <div className="main-content-centered">
        {isFirstInteraction ? (
          <div className="start-screen">
            <div className="welcome-message">
              <h2>Welcome Ms Malanji! 👋</h2>
              <p>I'm your AI voice assistant</p>
              <button 
                className="start-button"
                onClick={handleFirstInteraction}
              >
                🎤 Start Conversation
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="animation-container">
              {selectedAnimation === 'dots' && (
                <ListeningDots 
                  isActive={aiState !== 'idle'} 
                  mode={aiState}
                  backgroundColor={themeColor}
                />
              )}
              {selectedAnimation === 'blinker' && (
                <PulseBlinker 
                  isActive={aiState !== 'idle'} 
                  mode={aiState}
                  backgroundColor={themeColor}
                />
              )}
              {selectedAnimation === 'ecg' && (
                <AudioVisualizer 
                  isActive={aiState !== 'idle'} 
                  mode={aiState}
                  backgroundColor={themeColor}
                />
              )}
            </div>

            {isLoading && (
              <div className="loading-indicator">
                <div className="spinner"></div>
                <span>Generating response...</span>
              </div>
            )}

            <div className="messages-container">
              {messages.length > 0 && (
                <button className="clear-messages" onClick={clearMessages}>
                  Clear Chat
                </button>
              )}
              {messages.map((message, index) => (
                <div key={index} className={`message ${message.isUser ? 'user-message' : 'ai-message'}`}>
                  {message.text}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <div className="input-area">
              <form onSubmit={handleSubmit} className="text-input-form">
                <input
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder="Type a message or use voice..."
                  className="text-input"
                  disabled={isLoading}
                />
                <button type="submit" className="ask-button" disabled={isLoading}>
                  Send
                </button>
              </form>

              <button
                className={`voice-button ${isRecording ? 'recording' : ''} ${isLoading ? 'disabled' : ''}`}
                onMouseDown={startListening}
                onMouseUp={stopListening}
                onTouchStart={startListening}
                onTouchEnd={stopListening}
                disabled={isLoading}
              >
                {isRecording ? '🎤 Listening...' : '🎤 Hold to Speak'}
              </button>
            </div>
          </>
        )}
      </div>

      {showSettings && (
        <div className="settings-panel">
          <h3>Settings</h3>
          
          <div className="setting-group">
            <h4>Select Animation</h4>
            <div className="button-group">
              <button 
                className={selectedAnimation === 'dots' ? 'active' : ''}
                onClick={() => setSelectedAnimation('dots')}
              >
                Listening Dots
              </button>
              <button 
                className={selectedAnimation === 'blinker' ? 'active' : ''}
                onClick={() => setSelectedAnimation('blinker')}
              >
                Pulse Blinker
              </button>
              <button 
                className={selectedAnimation === 'ecg' ? 'active' : ''}
                onClick={() => setSelectedAnimation('ecg')}
              >
                Audio Visualizer
              </button>
            </div>
          </div>

          <div className="setting-group">
            <h4>Select Voice</h4>
            <select 
              value={selectedVoice} 
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="voice-dropdown"
            >
              <option value="voice3">My Voice 3</option>
              <option value="voice1">My Voice 1</option>
              <option value="voice2">My Voice 2</option>
              <option value="rachel">Rachel</option>
              <option value="domi">Domi</option>
            </select>
            <div className="voice-description">
              {voiceOptions[selectedVoice].description}
            </div>
          </div>

          <button onClick={() => setShowSettings(false)} className="close-button">
            Close Settings
          </button>
        </div>
      )}
    </div>
  );
}

export default App;