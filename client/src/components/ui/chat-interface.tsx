import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { BiochemicalIndicator } from './biochemical-indicator';
import { biochemicalEngine } from '@/services/biochemical-engine';
import type { ChatMessage, Entity, BiochemicalSignal } from '@/types/ecosystem';
import type { BiochemicalContext } from '@/types/ecosystem';

interface ChatInterfaceProps {
  messages: ChatMessage[];
  selectedEntity: Entity | null;
  entities: Entity[];
  onSendMessage: (content: string) => void;
  isConnected: boolean;
  biochemicalContext: BiochemicalContext;
}

export default function ChatInterface({
  messages,
  selectedEntity,
  entities,
  onSendMessage,
  isConnected,
  biochemicalContext
}: ChatInterfaceProps) {
  const [messageInput, setMessageInput] = useState('');
  const [currentBiochemicalState, setCurrentBiochemicalState] = useState(biochemicalContext.currentState);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Update biochemical state periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentBiochemicalState(biochemicalEngine.getCurrentContext().currentState);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleSendMessage = () => {
    if (!messageInput.trim() || !isConnected) return;

    onSendMessage(messageInput.trim());
    setMessageInput('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const addChemicalExpression = (chemical: BiochemicalSignal) => {
    const expression = `*${chemical} levels rising* `;
    setMessageInput(prev => expression + prev);
    
    // Inject the chemical signal into the biochemical engine
    biochemicalEngine.injectSignal(chemical, 0.1);
  };

  const getEntityFromMessage = (message: ChatMessage): Entity | null => {
    if (message.entityId) {
      return entities.find(e => e.id === message.entityId) || null;
    }
    return null;
  };

  const formatTimestamp = (timestamp: number): string => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getDominantSignals = (signature: Record<BiochemicalSignal, number>): BiochemicalSignal[] => {
    return Object.entries(signature)
      .filter(([, value]) => value > 0.3)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 4)
      .map(([signal]) => signal as BiochemicalSignal);
  };

  return (
    <div className="w-96 bg-card border-l border-border flex flex-col" data-testid="chat-interface">
      {/* Chat Header */}
      <div className="p-4 border-b border-border">
        <h3 className="font-semibold text-foreground">Ecosystem Communication</h3>
        <p className="text-sm text-muted-foreground mt-1">Biochemical language interface</p>
      </div>

      {/* Active Conversation Entity */}
      {selectedEntity && (
        <div className="p-4 border-b border-border bg-muted/30">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-biochemical-wisdom to-biochemical-curiosity flex items-center justify-center">
              <span className="text-xs font-mono text-white">
                {selectedEntity.name.slice(0, 2).toUpperCase()}
              </span>
            </div>
            <div>
              <div className="font-medium text-sm">{selectedEntity.name}</div>
              <div className="text-xs text-muted-foreground">
                {selectedEntity.currentBiome.replace('_', ' ')} • {selectedEntity.personality.split(',')[0]}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chat Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef} data-testid="chat-messages">
        <div className="space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              <p className="text-sm">No messages yet.</p>
              <p className="text-xs mt-2">Start a conversation with the ecosystem entities.</p>
            </div>
          )}

          {messages.map((message) => {
            const entity = getEntityFromMessage(message);
            const dominantSignals = getDominantSignals(message.biochemicalSignature);

            return (
              <div
                key={message.id}
                className={`chat-message ${message.isUser ? 'flex justify-end' : 'flex justify-start'}`}
                data-testid={`chat-message-${message.id}`}
              >
                <div className={`max-w-[80%] ${message.isUser ? 'order-2' : 'order-1'}`}>
                  <div
                    className={`rounded-lg p-3 ${
                      message.isUser
                        ? 'bg-primary text-primary-foreground ml-8'
                        : 'bg-muted text-foreground'
                    }`}
                  >
                    <div className="text-sm whitespace-pre-wrap">{message.content}</div>
                    
                    {/* Biochemical Signature */}
                    <div className={`flex items-center justify-between mt-2 ${
                      message.isUser ? 'flex-row-reverse' : 'flex-row'
                    }`}>
                      <div className="flex space-x-1">
                        {dominantSignals.map((signal) => (
                          <BiochemicalIndicator
                            key={signal}
                            signal={signal}
                            value={message.biochemicalSignature[signal]}
                            size="xs"
                            showLabel={false}
                          />
                        ))}
                      </div>
                      <span className={`text-xs font-mono ${
                        message.isUser ? 'text-primary-foreground/75' : 'text-muted-foreground'
                      }`}>
                        {formatTimestamp(message.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Entity Avatar */}
                {!message.isUser && entity && (
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-biochemical-wisdom to-biochemical-curiosity flex-shrink-0 mr-3 flex items-center justify-center order-0">
                    <span className="text-xs font-mono text-white">
                      {entity.name.slice(0, 1)}
                    </span>
                  </div>
                )}

                {/* User Avatar */}
                {message.isUser && (
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-accent flex-shrink-0 ml-3 flex items-center justify-center order-3">
                    <span className="text-xs font-mono text-white">U</span>
                  </div>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Current Biochemical State Indicators */}
      <div className="p-4 border-t border-border bg-muted/20">
        <div className="text-xs font-medium text-muted-foreground mb-2">Current Biochemical State</div>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(currentBiochemicalState)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 6)
            .map(([signal, value]) => (
              <div key={signal} className="text-center">
                <BiochemicalIndicator
                  signal={signal as BiochemicalSignal}
                  value={value}
                  size="sm"
                  showLabel={false}
                  animated={value > 0.7}
                  className="justify-center mb-1"
                />
                <div className="text-xs capitalize">{signal}</div>
              </div>
            ))}
        </div>
      </div>

      {/* Message Input */}
      <div className="p-4 border-t border-border" data-testid="message-input-area">
        <div className="flex space-x-2 mb-3">
          <Input
            type="text"
            placeholder="Express your thoughts with biochemical resonance..."
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            onKeyPress={handleKeyPress}
            className="flex-1 text-sm"
            disabled={!isConnected}
            data-testid="input-message"
          />
          <Button
            onClick={handleSendMessage}
            disabled={!messageInput.trim() || !isConnected}
            className="px-4 py-2 flex items-center space-x-2"
            data-testid="button-send-message"
          >
            <span className="text-sm">Send</span>
            {isConnected && (
              <div className="w-2 h-2 rounded-full bg-primary-foreground animate-pulse"></div>
            )}
          </Button>
        </div>

        {/* Chemical Expression Tools */}
        <div className="flex items-center space-x-2 flex-wrap gap-1">
          <span className="text-xs text-muted-foreground">Express:</span>
          {(['curiosity', 'joy', 'trust', 'wisdom', 'inspiration', 'safety'] as BiochemicalSignal[]).map((chemical) => (
            <Button
              key={chemical}
              variant="ghost"
              size="sm"
              onClick={() => addChemicalExpression(chemical)}
              className={`px-2 py-1 h-6 text-xs bg-biochemical-${chemical}/20 hover:bg-biochemical-${chemical}/30 text-biochemical-${chemical} border border-biochemical-${chemical}/30`}
              data-testid={`button-chemical-${chemical}`}
            >
              {chemical}
            </Button>
          ))}
        </div>

        {/* Connection Status */}
        <div className="flex items-center justify-between mt-2 text-xs">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
            }`}></div>
            <span className="text-muted-foreground">
              {isConnected ? 'Biochemical network active' : 'Network disconnected'}
            </span>
          </div>
          
          {biochemicalContext.dominantSignals.length > 0 && (
            <Badge variant="outline" className="text-xs">
              Dominant: {biochemicalContext.dominantSignals[0]}
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}
