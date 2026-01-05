import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, MapPin, Mail, Calendar, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase, type Lead, type Job } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const statusLabels = {
  new: 'New',
  contacted: 'Contacted',
  inspecting: 'Inspecting',
  estimate_sent: 'Estimate Sent',
  contracted: 'Contracted',
  lost: 'Lost',
};

export default function LeadDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [lead, setLead] = useState<Lead | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingInspection, setStartingInspection] = useState(false);

  useEffect(() => {
    if (id) {
      fetchLeadAndJobs();
    }
  }, [id]);

  async function fetchLeadAndJobs() {
    try {
      const [leadResult, jobsResult] = await Promise.all([
        supabase.from('leads').select('*').eq('id', id).single(),
        supabase.from('jobs').select('*').eq('lead_id', id).order('created_at', { ascending: false }),
      ]);

      if (leadResult.error) throw leadResult.error;
      setLead(leadResult.data as Lead);
      setJobs((jobsResult.data as Job[]) || []);
    } catch (error) {
      console.error('Error fetching lead:', error);
      toast.error('Failed to load lead details');
    } finally {
      setLoading(false);
    }
  }

  async function handleStartInspection() {
    if (!lead || !user) return;

    setStartingInspection(true);
    try {
      // Create a new job for this lead
      const { data: job, error } = await supabase
        .from('jobs')
        .insert({
          lead_id: lead.id,
          assigned_rep_id: user.id,
          status: 'inspection',
        })
        .select()
        .single();

      if (error) throw error;

      // Update lead status
      await supabase
        .from('leads')
        .update({ status: 'inspecting' })
        .eq('id', lead.id);

      toast.success('Inspection started');
      navigate(`/inspections/${job.id}`);
    } catch (error) {
      console.error('Error starting inspection:', error);
      toast.error('Failed to start inspection');
    } finally {
      setStartingInspection(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="p-4">
        <Button variant="ghost" onClick={() => navigate('/leads')} className="gap-2 mb-4">
          <ArrowLeft className="h-4 w-4" />
          Back to Leads
        </Button>
        <p className="text-center text-muted-foreground">Lead not found</p>
      </div>
    );
  }

  const activeJob = jobs.find((j) => !j.handed_off && j.status !== 'cancelled');
  const canStartInspection = !activeJob && lead.status !== 'contracted';

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border p-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/leads')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold">{lead.name}</h1>
            <span className={`status-badge status-${lead.status === 'new' ? 'new' : lead.status === 'contracted' ? 'complete' : 'progress'}`}>
              {statusLabels[lead.status]}
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 space-y-4">
        {/* Contact Info */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Contact Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <a
              href={`tel:${lead.phone}`}
              className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
            >
              <Phone className="h-5 w-5 text-primary" />
              <span className="font-medium">{lead.phone}</span>
            </a>
            {lead.email && (
              <a
                href={`mailto:${lead.email}`}
                className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
              >
                <Mail className="h-5 w-5 text-primary" />
                <span className="font-medium">{lead.email}</span>
              </a>
            )}
            <div className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
              <MapPin className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <span className="font-medium">{lead.address}</span>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        {canStartInspection && (
          <Card className="border-primary/50 bg-primary/5">
            <CardContent className="p-4">
              <Button
                onClick={handleStartInspection}
                disabled={startingInspection}
                className="w-full h-14 text-lg gap-3"
              >
                <Play className="h-5 w-5" />
                {startingInspection ? 'Starting...' : 'Start Inspection'}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Active Job */}
        {activeJob && (
          <Card
            className="cursor-pointer hover:bg-accent/50 transition-colors"
            onClick={() => navigate(`/inspections/${activeJob.id}`)}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Active Inspection</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium capitalize">{activeJob.status.replace('_', ' ')}</p>
                  <p className="text-sm text-muted-foreground">
                    Started {new Date(activeJob.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Button variant="outline" size="sm">
                  Continue
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Job History */}
        {jobs.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/30"
                >
                  <div>
                    <p className="font-medium capitalize">{job.status.replace('_', ' ')}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(job.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {job.final_price && (
                    <span className="font-semibold">${job.final_price.toLocaleString()}</span>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
