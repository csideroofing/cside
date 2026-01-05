import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, FileText, PenLine, CreditCard, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase, type Job, type Lead } from '@/lib/supabase';
import { toast } from 'sonner';

interface JobWithLead extends Job {
  lead: Lead;
}

export default function ContractDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [job, setJob] = useState<JobWithLead | null>(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    if (id) {
      fetchJob();
    }
  }, [id]);

  async function fetchJob() {
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*, lead:leads(*)')
        .eq('id', id)
        .single();

      if (error) throw error;
      setJob(data as JobWithLead);
    } catch (error) {
      console.error('Error fetching job:', error);
      toast.error('Failed to load contract');
    } finally {
      setLoading(false);
    }
  }

  function startDrawing(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.beginPath();
    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.moveTo(x, y);
  }

  function draw(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    
    ctx.lineTo(x, y);
    ctx.strokeStyle = 'hsl(var(--foreground))';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
    setHasSignature(true);
  }

  function stopDrawing() {
    setIsDrawing(false);
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  }

  async function submitSignature() {
    if (!job || !canvasRef.current) return;

    setSigning(true);
    try {
      // Convert canvas to blob
      const canvas = canvasRef.current;
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((b) => resolve(b!), 'image/png');
      });

      // Upload signature
      const fileName = `${job.id}/signature-${Date.now()}.png`;
      const { error: uploadError } = await supabase.storage
        .from('job-photos')
        .upload(fileName, blob);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('job-photos')
        .getPublicUrl(fileName);

      // Update job
      await supabase
        .from('jobs')
        .update({
          contract_signed: true,
          contract_signed_at: new Date().toISOString(),
          signature_url: urlData.publicUrl,
          status: 'deposit_pending',
        })
        .eq('id', job.id);

      setJob({ ...job, contract_signed: true, status: 'deposit_pending' });
      toast.success('Contract signed!');
    } catch (error) {
      console.error('Error signing contract:', error);
      toast.error('Failed to save signature');
    } finally {
      setSigning(false);
    }
  }

  async function collectDeposit() {
    if (!job) return;

    try {
      const depositAmount = (job.final_price || 0) * (job.deposit_percent / 100);

      await supabase
        .from('jobs')
        .update({
          deposit_collected: true,
          deposit_collected_at: new Date().toISOString(),
          deposit_amount: depositAmount,
          status: 'complete',
        })
        .eq('id', job.id);

      await supabase
        .from('leads')
        .update({ status: 'contracted' })
        .eq('id', job.lead_id);

      toast.success('Deposit collected! Ready for production handoff.');
      navigate('/contracts');
    } catch (error) {
      console.error('Error collecting deposit:', error);
      toast.error('Failed to record deposit');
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
        <Button variant="ghost" onClick={() => navigate('/contracts')} className="gap-2 mb-4">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <p className="text-center text-muted-foreground">Contract not found</p>
      </div>
    );
  }

  const depositAmount = (job.final_price || 0) * (job.deposit_percent / 100);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border p-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/contracts')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-bold truncate">{job.lead.name}</h1>
            <p className="text-sm text-muted-foreground truncate">{job.lead.address}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 p-4 space-y-4 overflow-y-auto pb-32">
        {/* Contract Summary */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Contract Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Roof Type</span>
              <span className="font-medium capitalize">{job.estimate_template}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Squares</span>
              <span className="font-medium">{job.total_squares}</span>
            </div>
            <div className="flex justify-between text-lg border-t pt-3">
              <span className="font-semibold">Total Price</span>
              <span className="font-bold text-primary">
                ${job.final_price?.toLocaleString()}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Signature Status */}
        <Card className={job.contract_signed ? 'border-success/50' : ''}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <PenLine className="h-4 w-4" />
              Signature
              {job.contract_signed && <Check className="h-4 w-4 text-success" />}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {job.contract_signed ? (
              <div className="text-center py-4">
                <Check className="h-12 w-12 mx-auto text-success mb-2" />
                <p className="font-medium">Contract Signed</p>
                <p className="text-sm text-muted-foreground">
                  {job.contract_signed_at && new Date(job.contract_signed_at).toLocaleString()}
                </p>
                {job.signature_url && (
                  <img
                    src={job.signature_url}
                    alt="Signature"
                    className="max-w-[200px] mx-auto mt-4 border rounded"
                  />
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Customer signature required. Sign in the box below:
                </p>
                <div className="border-2 border-dashed rounded-lg p-1">
                  <canvas
                    ref={canvasRef}
                    width={300}
                    height={150}
                    className="w-full bg-secondary/30 rounded cursor-crosshair touch-none"
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={clearSignature} disabled={!hasSignature}>
                    Clear
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={submitSignature}
                    disabled={!hasSignature || signing}
                  >
                    {signing ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Confirm Signature'
                    )}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Deposit */}
        {job.contract_signed && (
          <Card className={job.deposit_collected ? 'border-success/50' : 'border-primary/50'}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                Deposit ({job.deposit_percent}%)
                {job.deposit_collected && <Check className="h-4 w-4 text-success" />}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {job.deposit_collected ? (
                <div className="text-center py-4">
                  <Check className="h-12 w-12 mx-auto text-success mb-2" />
                  <p className="font-medium">Deposit Collected</p>
                  <p className="text-lg font-bold text-primary">
                    ${job.deposit_amount?.toLocaleString()}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    ✓ Ready for production handoff
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-center py-2">
                    <p className="text-2xl font-bold text-primary">
                      ${depositAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </p>
                    <p className="text-sm text-muted-foreground">Due now</p>
                  </div>
                  <Button className="w-full h-14 text-lg" onClick={collectDeposit}>
                    <CreditCard className="h-5 w-5 mr-2" />
                    Collect Deposit
                  </Button>
                  <p className="text-xs text-center text-muted-foreground">
                    Connect QuickBooks in Settings for payment processing
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Handoff Complete */}
        {job.deposit_collected && (
          <Card className="bg-success/10 border-success">
            <CardContent className="py-6 text-center">
              <Check className="h-16 w-16 mx-auto text-success mb-4" />
              <h2 className="text-xl font-bold mb-2">Sale Complete!</h2>
              <p className="text-muted-foreground">
                This job is ready to be handed off to production.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
