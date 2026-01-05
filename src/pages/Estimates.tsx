import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Send, ChevronRight, MapPin, DollarSign, Lock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { supabase, type Job, type Lead } from '@/lib/supabase';
import { toast } from 'sonner';

interface JobWithLead extends Job {
  lead: Lead;
}

export default function Estimates() {
  const [jobs, setJobs] = useState<JobWithLead[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchEstimateJobs();
  }, []);

  async function fetchEstimateJobs() {
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*, lead:leads(*)')
        .in('status', ['estimating', 'estimate_sent'])
        .eq('handed_off', false)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setJobs(data as JobWithLead[]);
    } catch (error) {
      console.error('Error fetching estimates:', error);
      toast.error('Failed to load estimates');
    } finally {
      setLoading(false);
    }
  }

  function handleJobClick(jobId: string) {
    navigate(`/estimates/${jobId}`);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground">Loading estimates...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border p-4">
        <h1 className="text-xl font-bold">Estimates</h1>
        <p className="text-sm text-muted-foreground">{jobs.length} pending</p>
      </div>

      {/* Job List */}
      <div className="flex-1 p-4 space-y-3">
        {jobs.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No estimates in progress</p>
            <p className="text-sm text-muted-foreground mt-1">
              Complete an inspection to build an estimate
            </p>
          </div>
        ) : (
          jobs.map((job) => (
            <Card
              key={job.id}
              className="cursor-pointer hover:bg-accent/50 transition-colors"
              onClick={() => handleJobClick(job.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    {job.estimate_locked ? (
                      <Lock className="h-6 w-6 text-primary" />
                    ) : job.status === 'estimate_sent' ? (
                      <Send className="h-6 w-6 text-primary" />
                    ) : (
                      <FileText className="h-6 w-6 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold truncate">{job.lead.name}</h3>
                      <span
                        className={`status-badge ${
                          job.estimate_locked ? 'status-locked' : job.status === 'estimate_sent' ? 'status-complete' : 'status-progress'
                        }`}
                      >
                        {job.estimate_locked ? 'Locked' : job.status === 'estimate_sent' ? 'Sent' : 'Draft'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-3 w-3 flex-shrink-0" />
                      <span className="truncate">{job.lead.address}</span>
                    </div>
                    {job.final_price && (
                      <div className="flex items-center gap-1 text-sm font-semibold text-primary mt-1">
                        <DollarSign className="h-3 w-3" />
                        {job.final_price.toLocaleString()}
                      </div>
                    )}
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
