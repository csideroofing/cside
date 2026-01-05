import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Send, AlertTriangle, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { supabase, type Job, type Lead, type EstimateTemplate } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface JobWithLead extends Job {
  lead: Lead;
}

export default function EstimateBuilder() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isManager } = useAuth();
  const [job, setJob] = useState<JobWithLead | null>(null);
  const [templates, setTemplates] = useState<EstimateTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<EstimateTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [marginPercent, setMarginPercent] = useState(35);
  const [upgrades, setUpgrades] = useState<Record<string, boolean>>({});
  const [minMargin, setMinMargin] = useState(25);

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  async function fetchData() {
    try {
      const [jobResult, templatesResult, settingsResult] = await Promise.all([
        supabase.from('jobs').select('*, lead:leads(*)').eq('id', id).single(),
        supabase.from('estimate_templates').select('*').eq('is_active', true),
        supabase.from('app_settings').select('*').eq('key', 'minimum_margin').single(),
      ]);

      if (jobResult.error) throw jobResult.error;
      
      const jobData = jobResult.data as JobWithLead;
      setJob(jobData);
      setTemplates((templatesResult.data as EstimateTemplate[]) || []);

      // Load existing estimate data
      if (jobData.margin_percent) {
        setMarginPercent(jobData.margin_percent);
      }
      if (jobData.estimate_template) {
        const template = templatesResult.data?.find(t => t.name === jobData.estimate_template);
        if (template) {
          setSelectedTemplate(template as EstimateTemplate);
        }
      }
      if (jobData.estimate_data && typeof jobData.estimate_data === 'object') {
        setUpgrades((jobData.estimate_data as { upgrades?: Record<string, boolean> }).upgrades || {});
      }

      // Load min margin setting
      if (settingsResult.data?.value) {
        const settingValue = settingsResult.data.value as { percent?: number };
        setMinMargin(settingValue.percent || 25);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load estimate');
    } finally {
      setLoading(false);
    }
  }

  function calculateCosts() {
    if (!job || !selectedTemplate) {
      return { jobCost: 0, grossProfit: 0, finalPrice: 0 };
    }

    const squares = job.total_squares || 0;
    const materials = selectedTemplate.base_materials as Record<string, { cost_per_unit: number }>;
    const labor = selectedTemplate.labor_baseline as { base_per_square: number; complexity_multiplier: number };
    const waste = selectedTemplate.waste_percent / 100;

    // Calculate base material cost
    let materialCost = 0;
    Object.values(materials).forEach((item) => {
      materialCost += item.cost_per_unit * squares;
    });

    // Add waste
    materialCost *= 1 + waste;

    // Calculate labor
    const laborCost = labor.base_per_square * squares * labor.complexity_multiplier;

    // Calculate upgrades
    let upgradeCost = 0;
    const templateUpgrades = selectedTemplate.upgrades as Record<string, { cost: number; per: string }>;
    Object.entries(upgrades).forEach(([key, enabled]) => {
      if (enabled && templateUpgrades[key]) {
        const upgrade = templateUpgrades[key];
        if (upgrade.per === 'square') {
          upgradeCost += upgrade.cost * squares;
        } else {
          upgradeCost += upgrade.cost;
        }
      }
    });

    const jobCost = materialCost + laborCost + upgradeCost;
    const marginMultiplier = 1 + marginPercent / 100;
    const finalPrice = jobCost * marginMultiplier;
    const grossProfit = finalPrice - jobCost;

    return { jobCost, grossProfit, finalPrice };
  }

  async function saveEstimate() {
    if (!job || !selectedTemplate) return;

    const { jobCost, grossProfit, finalPrice } = calculateCosts();

    try {
      await supabase
        .from('jobs')
        .update({
          estimate_template: selectedTemplate.name,
          estimate_data: { upgrades },
          job_cost: jobCost,
          margin_percent: marginPercent,
          gross_profit: grossProfit,
          final_price: finalPrice,
        })
        .eq('id', job.id);

      toast.success('Estimate saved');
    } catch (error) {
      console.error('Error saving estimate:', error);
      toast.error('Failed to save estimate');
    }
  }

  async function lockAndSend() {
    if (!job || !user) return;

    const { jobCost, grossProfit, finalPrice } = calculateCosts();

    try {
      await supabase
        .from('jobs')
        .update({
          estimate_template: selectedTemplate?.name,
          estimate_data: { upgrades },
          job_cost: jobCost,
          margin_percent: marginPercent,
          gross_profit: grossProfit,
          final_price: finalPrice,
          estimate_locked: true,
          estimate_locked_at: new Date().toISOString(),
          estimate_locked_by: user.id,
          status: 'estimate_sent',
          estimate_sent_at: new Date().toISOString(),
          estimate_sent_via: 'sms',
        })
        .eq('id', job.id);

      await supabase
        .from('leads')
        .update({ status: 'estimate_sent' })
        .eq('id', job.lead_id);

      toast.success('Estimate locked and sent!');
      navigate('/estimates');
    } catch (error) {
      console.error('Error locking estimate:', error);
      toast.error('Failed to lock estimate');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="p-4">
        <Button variant="ghost" onClick={() => navigate('/estimates')} className="gap-2 mb-4">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <p className="text-center text-muted-foreground">Job not found</p>
      </div>
    );
  }

  const { jobCost, grossProfit, finalPrice } = calculateCosts();
  const isBelowMinMargin = marginPercent < minMargin;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border p-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/estimates')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-bold truncate">{job.lead.name}</h1>
            <p className="text-sm text-muted-foreground">
              {job.total_squares} squares • {job.pitch}
            </p>
          </div>
          {job.estimate_locked && (
            <Lock className="h-5 w-5 text-muted-foreground" />
          )}
        </div>
      </div>

      <div className="flex-1 p-4 space-y-4 overflow-y-auto pb-32">
        {/* Template Selection */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Roof Type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              {templates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => !job.estimate_locked && setSelectedTemplate(template)}
                  disabled={job.estimate_locked}
                  className={`p-4 rounded-lg border-2 transition-colors text-left ${
                    selectedTemplate?.id === template.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  } ${job.estimate_locked ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <p className="font-semibold">{template.display_name}</p>
                  <p className="text-xs text-muted-foreground">{template.description}</p>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Upgrades */}
        {selectedTemplate && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Upgrades</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(selectedTemplate.upgrades as Record<string, { name: string; cost: number; per: string }>).map(
                ([key, upgrade]) => (
                  <div key={key} className="flex items-center justify-between">
                    <div>
                      <Label htmlFor={key} className="font-medium">
                        {upgrade.name}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        ${upgrade.cost}/{upgrade.per.replace('_', ' ')}
                      </p>
                    </div>
                    <Switch
                      id={key}
                      checked={upgrades[key] || false}
                      onCheckedChange={(checked) => {
                        if (!job.estimate_locked) {
                          setUpgrades({ ...upgrades, [key]: checked });
                        }
                      }}
                      disabled={job.estimate_locked}
                    />
                  </div>
                )
              )}
            </CardContent>
          </Card>
        )}

        {/* Margin Control */}
        {selectedTemplate && (
          <Card className={isBelowMinMargin ? 'border-warning' : ''}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                Margin Control
                {isBelowMinMargin && (
                  <AlertTriangle className="h-4 w-4 text-warning" />
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Margin</span>
                  <span className="text-2xl font-bold">{marginPercent}%</span>
                </div>
                <Slider
                  value={[marginPercent]}
                  onValueChange={([value]) => !job.estimate_locked && setMarginPercent(value)}
                  min={10}
                  max={60}
                  step={1}
                  disabled={job.estimate_locked}
                  className="touch-target"
                />
                {isBelowMinMargin && (
                  <p className="text-xs text-warning flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    Below minimum margin ({minMargin}%)
                    {isManager && ' - Manager override available'}
                  </p>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-3 pt-4 border-t">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Job Cost</span>
                  <span className="font-medium">${jobCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Gross Profit</span>
                  <span className="font-medium text-success">
                    ${grossProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="flex justify-between text-lg border-t pt-3">
                  <span className="font-semibold">Final Price</span>
                  <span className="font-bold text-primary">
                    ${finalPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Bottom Actions */}
      {selectedTemplate && !job.estimate_locked && (
        <div className="fixed bottom-20 left-0 right-0 p-4 bg-background border-t border-border">
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={saveEstimate}>
              <FileText className="h-4 w-4 mr-2" />
              Save Draft
            </Button>
            <Button
              className="flex-1"
              onClick={lockAndSend}
              disabled={isBelowMinMargin && !isManager}
            >
              <Send className="h-4 w-4 mr-2" />
              Lock & Send
            </Button>
          </div>
        </div>
      )}

      {job.estimate_locked && (
        <div className="fixed bottom-20 left-0 right-0 p-4 bg-background border-t border-border">
          <Button className="w-full" onClick={() => navigate(`/contracts/${job.id}`)}>
            Proceed to Contract
          </Button>
        </div>
      )}
    </div>
  );
}
