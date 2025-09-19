
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './card';
import { Button } from './button';
import { Badge } from './badge';
import { Progress } from './progress';
import { useToast } from '@/hooks/use-toast';
import type { Entity } from '@/types/ecosystem';

interface ProcreationProposal {
  id: string;
  initiatorId: string;
  partnersIds: string[];
  proposedAt: number;
  expiresAt: number;
  consensusRequired: number;
  currentConsensus: string[];
  biochemicalHarmony: Record<string, number>;
  offspringSpecs: {
    neuralNodes: number;
    maxParameters: number;
    inheritedTraits: string[];
  };
}

interface ProcreationPanelProps {
  entities: Entity[];
  currentEntityId?: string;
}

export function ProcreationPanel({ entities, currentEntityId }: ProcreationPanelProps) {
  const [proposals, setProposals] = useState<ProcreationProposal[]>([]);
  const [selectedPartners, setSelectedPartners] = useState<string[]>([]);
  const [cooldownInfo, setCooldownInfo] = useState<{ inCooldown: boolean; remainingMs: number }>({ inCooldown: false, remainingMs: 0 });
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const currentEntity = entities.find(e => e.id === currentEntityId);
  const availablePartners = entities.filter(e => e.id !== currentEntityId && e.isActive);

  useEffect(() => {
    const fetchProposals = async () => {
      try {
        const response = await fetch('/api/procreation/proposals');
        if (response.ok) {
          const data = await response.json();
          setProposals(data);
        }
      } catch (error) {
        console.error('Failed to fetch procreation proposals:', error);
      }
    };

    const fetchCooldown = async () => {
      if (currentEntityId) {
        try {
          const response = await fetch(`/api/procreation/cooldown/${currentEntityId}`);
          if (response.ok) {
            const data = await response.json();
            setCooldownInfo(data);
          }
        } catch (error) {
          console.error('Failed to fetch cooldown info:', error);
        }
      }
    };

    fetchProposals();
    fetchCooldown();

    const interval = setInterval(() => {
      fetchProposals();
      fetchCooldown();
    }, 10000);

    return () => clearInterval(interval);
  }, [currentEntityId]);

  const handleProposeProcreation = async () => {
    if (!currentEntityId || selectedPartners.length === 0) {
      toast({
        title: "Invalid Selection",
        description: "Please select at least one partner for procreation.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/procreation/propose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initiatorId: currentEntityId,
          partnerIds: selectedPartners,
          desiredTraits: ['cooperative', 'harmonious']
        })
      });

      const result = await response.json();
      
      if (result.success) {
        toast({
          title: "Procreation Proposed! 🌱",
          description: `Proposal sent to ${selectedPartners.length} partners. Awaiting consent.`,
        });
        setSelectedPartners([]);
      } else {
        toast({
          title: "Proposal Failed",
          description: result.reason,
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Network Error",
        description: "Failed to send procreation proposal",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConsent = async (proposalId: string) => {
    if (!currentEntityId) return;

    try {
      const response = await fetch('/api/procreation/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityId: currentEntityId,
          proposalId
        })
      });

      const result = await response.json();
      
      if (result.success) {
        toast({
          title: result.procreationReady ? "Procreation Commencing! 🎉" : "Consent Recorded 💕",
          description: result.reason,
        });
      } else {
        toast({
          title: "Consent Failed",
          description: result.reason,
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Network Error",
        description: "Failed to record consent",
        variant: "destructive"
      });
    }
  };

  const formatTimeRemaining = (ms: number): string => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const relevantProposals = proposals.filter(p => 
    p.initiatorId === currentEntityId || p.partnersIds.includes(currentEntityId || '')
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🌱 Cooperative Procreation
            {cooldownInfo.inCooldown && (
              <Badge variant="secondary">
                Cooldown: {formatTimeRemaining(cooldownInfo.remainingMs)}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {currentEntity && (
            <div>
              <p className="text-sm text-muted-foreground mb-3">
                Growth Stage: {(currentEntity.growthStage * 100).toFixed(1)}% • 
                Autonomy: {(currentEntity.autonomyLevel * 100).toFixed(1)}%
              </p>

              <div className="space-y-2">
                <label className="text-sm font-medium">Select Partners:</label>
                <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                  {availablePartners.map(partner => (
                    <label key={partner.id} className="flex items-center space-x-2 text-sm">
                      <input
                        type="checkbox"
                        checked={selectedPartners.includes(partner.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPartners([...selectedPartners, partner.id]);
                          } else {
                            setSelectedPartners(selectedPartners.filter(id => id !== partner.id));
                          }
                        }}
                        disabled={cooldownInfo.inCooldown}
                        className="rounded"
                      />
                      <span>{partner.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {(partner.growthStage * 100).toFixed(0)}%
                      </Badge>
                    </label>
                  ))}
                </div>
              </div>

              <Button 
                onClick={handleProposeProcreation}
                disabled={selectedPartners.length === 0 || cooldownInfo.inCooldown || loading}
                className="w-full"
              >
                {loading ? 'Proposing...' : `Propose Procreation with ${selectedPartners.length} Partners`}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {relevantProposals.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Active Proposals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {relevantProposals.map(proposal => {
              const initiator = entities.find(e => e.id === proposal.initiatorId);
              const partners = proposal.partnersIds.map(id => entities.find(e => e.id === id)).filter(Boolean);
              const consensusProgress = (proposal.currentConsensus.length / proposal.consensusRequired) * 100;
              const timeRemaining = proposal.expiresAt - Date.now();
              const hasConsented = proposal.currentConsensus.includes(currentEntityId || '');
              
              return (
                <div key={proposal.id} className="border rounded-lg p-3 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">
                        Proposal by {initiator?.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Partners: {partners.map(p => p?.name).join(', ')}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Neural Nodes: {proposal.offspringSpecs.neuralNodes} • 
                        LLM Params: {(proposal.offspringSpecs.maxParameters / 1_000_000).toFixed(0)}M
                      </p>
                    </div>
                    <Badge variant={timeRemaining > 0 ? 'default' : 'destructive'}>
                      {timeRemaining > 0 ? formatTimeRemaining(timeRemaining) : 'Expired'}
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>Consensus Progress</span>
                      <span>{proposal.currentConsensus.length}/{proposal.consensusRequired}</span>
                    </div>
                    <Progress value={consensusProgress} className="h-2" />
                  </div>

                  {currentEntityId && 
                   proposal.partnersIds.includes(currentEntityId) && 
                   !hasConsented && 
                   timeRemaining > 0 && (
                    <Button 
                      onClick={() => handleConsent(proposal.id)}
                      size="sm"
                      className="w-full"
                    >
                      Give Consent 💕
                    </Button>
                  )}

                  {hasConsented && (
                    <Badge variant="secondary" className="w-full justify-center">
                      ✓ You have consented
                    </Badge>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
