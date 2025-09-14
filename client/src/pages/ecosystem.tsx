import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import SystemSidebar from '../components/ui/system-sidebar';
import BiomeCard from '../components/ui/biome-card';
import ChatInterface from '../components/ui/chat-interface';
import ActivityFeed from '../components/ui/activity-feed';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { useWebSocket } from '@/hooks/use-websocket';
import { useLLM } from '@/hooks/use-llm';
import { biochemicalEngine } from '@/services/biochemical-engine';
import { llmService } from '@/services/llm-service';
import type { Entity, Biome, NetworkConnection, ActivityLog, ChatMessage } from '@/types/ecosystem';

export default function EcosystemPage() {
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  
  const { isConnected, sendChatMessage, lastMessage, connectionStatus } = useWebSocket();
  const { isLoaded: llmLoaded, isLoading: llmLoading, generateResponse, leftHemisphereActivity, rightHemisphereActivity, bridgeActive } = useLLM();

  // Fetch ecosystem data
  const { data: entities = [], isLoading: entitiesLoading } = useQuery<Entity[]>({
    queryKey: ['/api/entities'],
    refetchInterval: 5000
  });

  const { data: biomes = [], isLoading: biomesLoading } = useQuery<Biome[]>({
    queryKey: ['/api/biomes'],
    refetchInterval: 5000
  });

  const { data: networkConnections = [] } = useQuery<NetworkConnection[]>({
    queryKey: ['/api/network-connections'],
    refetchInterval: 3000
  });

  const { data: recentActivity = [] } = useQuery<ActivityLog[]>({
    queryKey: ['/api/activity'],
    refetchInterval: 2000
  });

  // Handle WebSocket messages
  useEffect(() => {
    if (lastMessage) {
      switch (lastMessage.type) {
        case 'chat_message':
          const chatMsg = lastMessage.payload as ChatMessage;
          setChatMessages(prev => [...prev, chatMsg]);
          break;
        case 'biochemical_signal':
          const { signal, intensity } = lastMessage.payload;
          biochemicalEngine.injectSignal(signal, intensity);
          break;
        case 'system_status':
          // Handle system updates
          break;
      }
    }
  }, [lastMessage]);

  const handleSendMessage = async (content: string) => {
    if (!content.trim()) return;

    // Process user input for biochemical signature
    const biochemicalSignature = biochemicalEngine.processUserInput(content);
    
    // Create user message
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      isUser: true,
      content,
      biochemicalSignature,
      timestamp: Date.now()
    };

    setChatMessages(prev => [...prev, userMessage]);
    sendChatMessage(content, biochemicalSignature);
  };

  const handleEntitySelect = (entity: Entity) => {
    setSelectedEntity(entity);
  };

  const handleBiomeEnter = (biomeId: string) => {
    const biome = biomes.find(b => b.id === biomeId);
    if (biome) {
      biochemicalEngine.updateFromBiome(biome.type as any, 0.1);
    }
  };

  // Initialize LLM service
  useEffect(() => {
    llmService.initialize().catch(console.error);
  }, []);

  const ecosystemStats = {
    totalEntities: entities.length,
    activeConnections: networkConnections.filter(c => c.isActive).length,
    biochemicalFlowRate: Math.round(networkConnections.reduce((sum, c) => 
      sum + Object.values(c.biochemicalFlow).reduce((a, b) => a + b, 0), 0) * 1000),
    ecosystemHarmony: Math.round(biomes.reduce((avg, b) => avg + b.healthScore, 0) / biomes.length * 100),
    wisdomLibrarySize: 1247 // This would come from wisdom entries in real implementation
  };

  if (entitiesLoading || biomesLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Awakening the digital ecosystem...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background" data-testid="ecosystem-page">
      {/* System Sidebar */}
      <SystemSidebar
        entities={entities}
        networkStats={ecosystemStats}
        llmStatus={{
          leftHemisphere: {
            isLoaded: llmLoaded,
            activity: leftHemisphereActivity,
            model: 'Gemma 300M'
          },
          rightHemisphere: {
            isLoaded: llmLoaded,
            activity: rightHemisphereActivity,
            model: 'Gemma 300M'
          },
          bridgeActive
        }}
        onEntitySelect={handleEntitySelect}
        data-testid="system-sidebar"
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Navigation */}
        <div className="bg-card border-b border-border p-4" data-testid="top-navigation">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h2 className="text-xl font-semibold">Biome Explorer</h2>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <div className={`w-2 h-2 rounded-full animate-pulse ${
                  isConnected ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
                <span>{isConnected ? 'WebSocket Connected' : 'Disconnected'}</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button 
                className={`px-3 py-1.5 text-sm rounded-md hover:opacity-90 transition-colors ${
                  viewMode === '3d' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
                }`}
                onClick={() => setViewMode(viewMode === '2d' ? '3d' : '2d')}
                data-testid="button-toggle-view"
              >
                {viewMode === '2d' ? '3D View' : '2D View'}
              </button>
              <button 
                className="px-3 py-1.5 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/90 transition-colors"
                data-testid="button-export"
              >
                Export
              </button>
            </div>
          </div>
        </div>

        {/* Biome Grid */}
        <div className="flex-1 p-6 overflow-y-auto" data-testid="biome-grid">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mb-8">
            {biomes.map((biome) => (
              <BiomeCard
                key={biome.id}
                biome={biome}
                entities={entities.filter(e => e.currentBiome === biome.id)}
                onEnter={() => handleBiomeEnter(biome.id)}
                data-testid={`biome-card-${biome.id}`}
              />
            ))}

            {/* Network Visualization Card */}
            <div className="biome-card rounded-xl p-6 relative overflow-hidden lg:col-span-2 xl:col-span-1" data-testid="network-visualization">
              <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-primary/5"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">Network Connections</h3>
                  <div className="w-3 h-3 rounded-full bg-accent animate-pulse"></div>
                </div>
                <p className="text-sm text-muted-foreground mb-4">Live mycorrhizal pathways</p>
                
                <div className="bg-muted rounded-lg p-4 h-32 relative overflow-hidden">
                  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 200 100">
                    {/* Render network nodes and connections */}
                    {entities.slice(0, 5).map((entity, index) => {
                      const x = 30 + (index * 35);
                      const y = 30 + (Math.sin(index) * 20);
                      return (
                        <circle
                          key={entity.id}
                          cx={x}
                          cy={y}
                          r="4"
                          className="fill-biochemical-trust"
                        />
                      );
                    })}
                    
                    {/* Network connections */}
                    {networkConnections.slice(0, 6).map((connection, index) => (
                      <line
                        key={connection.id}
                        x1={30 + (index % 3) * 35}
                        y1={30}
                        x2={30 + ((index + 1) % 5) * 35}
                        y2={50}
                        className="neural-pathway"
                      />
                    ))}
                  </svg>
                  <div className="absolute bottom-2 right-2 text-xs text-muted-foreground font-mono">
                    {ecosystemStats.activeConnections} connections active
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Activity Feed */}
          <ErrorBoundary>
            <ActivityFeed 
              activities={recentActivity} 
              entities={entities}
              biomes={biomes}
              data-testid="activity-feed"
            />
          </ErrorBoundary>
        </div>
      </div>

      {/* Chat Interface */}
      <ErrorBoundary>
        <ChatInterface
          messages={chatMessages}
          selectedEntity={selectedEntity}
          entities={entities}
          onSendMessage={handleSendMessage}
          isConnected={isConnected}
          biochemicalContext={biochemicalEngine.getCurrentContext()}
          data-testid="chat-interface"
        />
      </ErrorBoundary>

      {/* Connection Status Modal */}
      {connectionStatus === 'connecting' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" data-testid="connection-modal">
          <div className="bg-card rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Ecosystem Connection</h3>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full animate-pulse ${
                  isConnected ? 'bg-green-500' : 'bg-yellow-500'
                }`}></div>
                <span className="text-sm">WebSocket {isConnected ? 'Connected' : 'Connecting...'}</span>
              </div>
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full animate-pulse ${
                  llmLoaded ? 'bg-green-500' : 'bg-yellow-500'
                }`}></div>
                <span className="text-sm">Dual-LLM System {llmLoaded ? 'Active' : 'Loading...'}</span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm">Biochemical Signals Flowing</span>
              </div>
              {llmLoading && (
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
                  <span className="text-sm">Loading Gemma 300M Models...</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
