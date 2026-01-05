import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Percent, MessageSquare, Users, Key } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase, type AppSetting } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export default function Settings() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [minMargin, setMinMargin] = useState(25);
  const [warningThreshold, setWarningThreshold] = useState(30);
  const [defaultDeposit, setDefaultDeposit] = useState(50);
  const [smsTemplate, setSmsTemplate] = useState(
    'Hi {{name}}, this is {{rep}} with C-Side Roofing. Your roof estimate is ready: {{link}}'
  );

  useEffect(() => {
    if (!isAdmin) {
      navigate('/leads');
      return;
    }
    fetchSettings();
  }, [isAdmin, navigate]);

  async function fetchSettings() {
    try {
      const { data, error } = await supabase.from('app_settings').select('*');

      if (error) throw error;

      const settings = data as AppSetting[];
      settings.forEach((setting) => {
        const value = setting.value as Record<string, unknown>;
        switch (setting.key) {
          case 'minimum_margin':
            setMinMargin((value.percent as number) || 25);
            setWarningThreshold((value.warning_threshold as number) || 30);
            break;
          case 'default_deposit':
            setDefaultDeposit((value.percent as number) || 50);
            break;
          case 'sms_template':
            setSmsTemplate((value.message as string) || '');
            break;
        }
      });
    } catch (error) {
      console.error('Error fetching settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  }

  async function saveSettings() {
    setSaving(true);
    try {
      const updates = [
        {
          key: 'minimum_margin',
          value: { percent: minMargin, warning_threshold: warningThreshold },
        },
        {
          key: 'default_deposit',
          value: { percent: defaultDeposit },
        },
        {
          key: 'sms_template',
          value: { message: smsTemplate },
        },
      ];

      for (const update of updates) {
        await supabase
          .from('app_settings')
          .update({ value: update.value, updated_at: new Date().toISOString() })
          .eq('key', update.key);
      }

      toast.success('Settings saved');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border p-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/leads')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold">Settings</h1>
        </div>
      </div>

      <div className="flex-1 p-4 space-y-4 overflow-y-auto pb-32">
        {/* Margin Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Percent className="h-4 w-4" />
              Margin Controls
            </CardTitle>
            <CardDescription>
              Set minimum margin thresholds for estimates
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="minMargin">Minimum Margin %</Label>
                <Input
                  id="minMargin"
                  type="number"
                  value={minMargin}
                  onChange={(e) => setMinMargin(parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="warning">Warning Threshold %</Label>
                <Input
                  id="warning"
                  type="number"
                  value={warningThreshold}
                  onChange={(e) => setWarningThreshold(parseInt(e.target.value) || 0)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Deposit Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Percent className="h-4 w-4" />
              Deposit Settings
            </CardTitle>
            <CardDescription>
              Default deposit percentage for new contracts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="deposit">Default Deposit %</Label>
              <Input
                id="deposit"
                type="number"
                value={defaultDeposit}
                onChange={(e) => setDefaultDeposit(parseInt(e.target.value) || 0)}
              />
            </div>
          </CardContent>
        </Card>

        {/* SMS Template */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              SMS Template
            </CardTitle>
            <CardDescription>
              Message sent when estimates are delivered. Use {'{{name}}'}, {'{{rep}}'}, {'{{link}}'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={smsTemplate}
              onChange={(e) => setSmsTemplate(e.target.value)}
              rows={4}
            />
          </CardContent>
        </Card>

        {/* API Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Key className="h-4 w-4" />
              API Configuration
            </CardTitle>
            <CardDescription>
              Connect your Cloudflare Workers and QuickBooks APIs
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Measurement API</Label>
              <Input placeholder="https://your-worker.workers.dev/measure" disabled />
              <p className="text-xs text-muted-foreground">Coming soon - configure in project secrets</p>
            </div>
            <div className="space-y-2">
              <Label>SMS API</Label>
              <Input placeholder="https://your-worker.workers.dev/sms" disabled />
              <p className="text-xs text-muted-foreground">Coming soon - configure in project secrets</p>
            </div>
            <div className="space-y-2">
              <Label>QuickBooks</Label>
              <Button variant="outline" className="w-full" disabled>
                Connect QuickBooks (Coming Soon)
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* User Management */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4" />
              User Management
            </CardTitle>
            <CardDescription>
              Manage team roles and permissions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full" disabled>
              Manage Users (Coming Soon)
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Save Button */}
      <div className="fixed bottom-20 left-0 right-0 p-4 bg-background border-t border-border">
        <Button className="w-full" onClick={saveSettings} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
    </div>
  );
}
