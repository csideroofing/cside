import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileSignature, Check, ChevronRight, MapPin, DollarSign, CreditCard } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { supabase, type Job, type Lead } from '@/lib/supabase';
import { toast } from 'sonner';

interface JobWithLead extends Job {
  lead: Lead;
}

export default function Contracts() {
  const [jobs, setJobs] = useState<JobWithLead[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchContractJobs();
  }, []);

  async function fetchContractJobs() {
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*, lead:leads(*)')
        .eq('estimate_locked', true)
        .in('status', ['estimate_sent', 'signing', 'deposit_pending', 'complete'])
        .eq('handed_off', false)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setJobs(data as JobWithLead[]);
    } catch (error) {
      console.error('Error fetching contracts:', error);
      toast.error('Failed to load contracts');
    } finally {
      setLoading(false);
    }
  }

  function handleJobClick(jobId: string) {
    navigate(`/contracts/${jobId}`);
  }

  function getStatusLabel(job: JobWithLead) {
    if (job.deposit_collected) return 'Ready for Production';
    if (job.contract_signed) return 'Awaiting Deposit';
    return 'Awaiting Signature';
  }

  function getStatusClass(job: JobWithLead) {
    if (job.deposit_collected) return 'status-complete';
    if (job.contract_signed) return 'status-progress';
    return 'status-new';
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground">Loading contracts...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border p-4">
        <h1 className="text-xl font-bold">Contracts</h1>
        <p className="text-sm text-muted-foreground">{jobs.length} pending</p>
      </div>

      {/* Job List */}
      <div className="flex-1 p-4 space-y-3">
        {jobs.length === 0 ? (
          <div className="text-center py-12">
            <FileSignature className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No contracts pending</p>
            <p className="text-sm text-muted-foreground mt-1">
              Lock and send an estimate to create a contract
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
                    {job.deposit_collected ? (
                      <Check className="h-6 w-6 text-success" />
                    ) : job.contract_signed ? (
                      <CreditCard className="h-6 w-6 text-primary" />
                    ) : (
                      <FileSignature className="h-6 w-6 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold truncate">{job.lead.name}</h3>
                      <span className={`status-badge ${getStatusClass(job)}`}>
                        {getStatusLabel(job)}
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
