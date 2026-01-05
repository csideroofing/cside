import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Check, Ruler, FileText, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase, type Job, type Lead, type JobPhoto } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';

interface JobWithLead extends Job {
  lead: Lead;
}

const photoCategories = [
  { id: 'front_elevation', label: 'Front Elevation', required: true },
  { id: 'rear_elevation', label: 'Rear Elevation', required: true },
  { id: 'roof_overview', label: 'Roof Overview', required: true },
  { id: 'damage', label: 'Damage/Wear', required: false },
  { id: 'attic', label: 'Attic/Interior', required: false },
];

export default function InspectionDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [job, setJob] = useState<JobWithLead | null>(null);
  const [photos, setPhotos] = useState<JobPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('photos');
  const [capturing, setCapturing] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (id) {
      fetchJobData();
    }
  }, [id]);

  async function fetchJobData() {
    try {
      const [jobResult, photosResult] = await Promise.all([
        supabase.from('jobs').select('*, lead:leads(*)').eq('id', id).single(),
        supabase.from('job_photos').select('*').eq('job_id', id),
      ]);

      if (jobResult.error) throw jobResult.error;
      setJob(jobResult.data as JobWithLead);
      setPhotos((photosResult.data as JobPhoto[]) || []);
    } catch (error) {
      console.error('Error fetching job:', error);
      toast.error('Failed to load inspection');
    } finally {
      setLoading(false);
    }
  }

  function getPhotosForCategory(categoryId: string) {
    return photos.filter((p) => p.category === categoryId);
  }

  const requiredPhotosComplete = photoCategories
    .filter((c) => c.required)
    .every((c) => getPhotosForCategory(c.id).length > 0);

  const photoProgress = Math.round(
    (photoCategories.filter((c) => getPhotosForCategory(c.id).length > 0).length /
      photoCategories.length) *
      100
  );

  function handleCaptureClick(categoryId: string) {
    setCapturing(categoryId);
    fileInputRef.current?.click();
  }

  async function handleFileCapture(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !capturing || !job || !user) return;

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${job.id}/${capturing}/${Date.now()}.${fileExt}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('job-photos')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('job-photos')
        .getPublicUrl(fileName);

      // Save photo record
      const { data: photoData, error: insertError } = await supabase
        .from('job_photos')
        .insert({
          job_id: job.id,
          category: capturing,
          storage_path: fileName,
          public_url: urlData.publicUrl,
          captured_by: user.id,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      setPhotos([...photos, photoData as JobPhoto]);
      toast.success('Photo captured');
    } catch (error) {
      console.error('Error uploading photo:', error);
      toast.error('Failed to upload photo');
    } finally {
      setCapturing(null);
      event.target.value = '';
    }
  }

  async function handleProceedToMeasurement() {
    if (!job) return;

    try {
      await supabase.from('jobs').update({ status: 'measuring' }).eq('id', job.id);
      setJob({ ...job, status: 'measuring' });
      setActiveTab('measure');
      toast.success('Ready for measurement');
    } catch (error) {
      console.error('Error updating job:', error);
      toast.error('Failed to update job status');
    }
  }

  async function handleProceedToEstimate() {
    if (!job) return;

    try {
      await supabase.from('jobs').update({ status: 'estimating' }).eq('id', job.id);
      navigate(`/estimates/${job.id}`);
    } catch (error) {
      console.error('Error updating job:', error);
      toast.error('Failed to proceed to estimate');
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
        <Button variant="ghost" onClick={() => navigate('/inspections')} className="gap-2 mb-4">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <p className="text-center text-muted-foreground">Inspection not found</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Hidden file input for camera */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileCapture}
      />

      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border p-4">
        <div className="flex items-center gap-3 mb-2">
          <Button variant="ghost" size="icon" onClick={() => navigate('/inspections')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-bold truncate">{job.lead.name}</h1>
            <p className="text-sm text-muted-foreground truncate">{job.lead.address}</p>
          </div>
        </div>
        <Progress value={photoProgress} className="h-2" />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="grid w-full grid-cols-2 mx-4 mt-4">
          <TabsTrigger value="photos" className="gap-2">
            <Camera className="h-4 w-4" />
            Photos
          </TabsTrigger>
          <TabsTrigger value="measure" className="gap-2">
            <Ruler className="h-4 w-4" />
            Measure
          </TabsTrigger>
        </TabsList>

        <TabsContent value="photos" className="flex-1 p-4 space-y-3">
          {photoCategories.map((category) => {
            const categoryPhotos = getPhotosForCategory(category.id);
            const hasPhotos = categoryPhotos.length > 0;

            return (
              <Card
                key={category.id}
                className={hasPhotos ? 'border-success/50' : category.required ? 'border-warning/50' : ''}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {hasPhotos ? (
                        <div className="h-10 w-10 rounded-lg bg-success/10 flex items-center justify-center">
                          <Check className="h-5 w-5 text-success" />
                        </div>
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center">
                          <Camera className="h-5 w-5 text-muted-foreground" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium">
                          {category.label}
                          {category.required && <span className="text-destructive ml-1">*</span>}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {categoryPhotos.length} photo{categoryPhotos.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant={hasPhotos ? 'outline' : 'default'}
                      size="sm"
                      onClick={() => handleCaptureClick(category.id)}
                      disabled={capturing !== null}
                    >
                      <Camera className="h-4 w-4 mr-2" />
                      {hasPhotos ? 'Add' : 'Capture'}
                    </Button>
                  </div>

                  {/* Photo thumbnails */}
                  {categoryPhotos.length > 0 && (
                    <div className="flex gap-2 mt-3 overflow-x-auto">
                      {categoryPhotos.map((photo) => (
                        <img
                          key={photo.id}
                          src={photo.public_url || ''}
                          alt={category.label}
                          className="h-16 w-16 rounded-md object-cover flex-shrink-0"
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {/* Proceed Button */}
          {requiredPhotosComplete && job.status === 'inspection' && (
            <Button onClick={handleProceedToMeasurement} className="w-full h-14 text-lg mt-4">
              Proceed to Measurement
              <ChevronRight className="h-5 w-5 ml-2" />
            </Button>
          )}
        </TabsContent>

        <TabsContent value="measure" className="flex-1 p-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Auto Measure</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Connect your Cloudflare measurement API to automatically calculate roof area from
                satellite imagery.
              </p>
              <Button variant="outline" className="w-full" disabled>
                Configure API in Settings
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Manual Entry</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Total Squares</label>
                  <input
                    type="number"
                    placeholder="0"
                    className="w-full h-12 px-3 rounded-md border border-input bg-background text-lg"
                    value={job.total_squares || ''}
                    onChange={async (e) => {
                      const value = parseFloat(e.target.value) || null;
                      setJob({ ...job, total_squares: value });
                      await supabase.from('jobs').update({ total_squares: value }).eq('id', job.id);
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Pitch</label>
                  <select
                    className="w-full h-12 px-3 rounded-md border border-input bg-background"
                    value={job.pitch || ''}
                    onChange={async (e) => {
                      const value = e.target.value || null;
                      setJob({ ...job, pitch: value });
                      await supabase.from('jobs').update({ pitch: value }).eq('id', job.id);
                    }}
                  >
                    <option value="">Select</option>
                    {['4/12', '5/12', '6/12', '7/12', '8/12', '9/12', '10/12', '12/12'].map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Roof Planes</label>
                <input
                  type="number"
                  placeholder="Number of roof sections"
                  className="w-full h-12 px-3 rounded-md border border-input bg-background"
                  value={job.roof_planes || ''}
                  onChange={async (e) => {
                    const value = parseInt(e.target.value) || null;
                    setJob({ ...job, roof_planes: value });
                    await supabase.from('jobs').update({ roof_planes: value }).eq('id', job.id);
                  }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Proceed to Estimate */}
          {job.total_squares && job.total_squares > 0 && (
            <Button onClick={handleProceedToEstimate} className="w-full h-14 text-lg">
              <FileText className="h-5 w-5 mr-2" />
              Build Estimate
            </Button>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
