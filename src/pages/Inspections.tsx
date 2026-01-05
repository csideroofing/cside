import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Ruler, ChevronRight, MapPin } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { supabase, type Job, type Lead } from '@/lib/supabase';
import { toast } from 'sonner';

interface JobWithLead extends Job {
  lead: Lead;
}

const statusLabels: Record<string, string> = {
  inspection: 'Photos Needed',
  measuring: 'Measuring',
  estimating: 'Building Estimate',
  estimate_sent: 'Awaiting Response',
  signing: 'Ready to Sign',
  deposit_pending: 'Awaiting Deposit',
  complete: 'Complete',
  cancelled: 'Cancelled',
};

const statusIcons: Record<string, typeof Camera> = {
  inspection: Camera,
  measuring: Ruler,
};

export default function Inspections() {
  const [jobs, setJobs] = useState<JobWithLead[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchActiveJobs();
  }, []);

  async function fetchActiveJobs() {
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*, lead:leads(*)')
        .in('status', ['inspection', 'measuring', 'estimating'])
        .eq('handed_off', false)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setJobs(data as JobWithLead[]);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      toast.error('Failed to load inspections');
    } finally {
      setLoading(false);
    }
  }

  function handleJobClick(jobId: string) {
    navigate(`/inspections/${jobId}`);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground">Loading inspections...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border p-4">
        <h1 className="text-xl font-bold">Active Inspections</h1>
        <p className="text-sm text-muted-foreground">{jobs.length} in progress</p>
      </div>

      {/* Job List */}
      <div className="flex-1 p-4 space-y-3">
        {jobs.length === 0 ? (
          <div className="text-center py-12">
            <Camera className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No active inspections</p>
            <p className="text-sm text-muted-foreground mt-1">
              Start an inspection from a lead to begin
            </p>
          </div>
        ) : (
          jobs.map((job) => {
            const StatusIcon = statusIcons[job.status] || Camera;
            return (
              <Card
                key={job.id}
                className="cursor-pointer hover:bg-accent/50 transition-colors"
                onClick={() => handleJobClick(job.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <StatusIcon className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold truncate">{job.lead.name}</h3>
                        <span className="status-badge status-progress">
                          {statusLabels[job.status]}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3 w-3 flex-shrink-0" />
                        <span className="truncate">{job.lead.address}</span>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
