-- Create storage bucket for job photos
INSERT INTO storage.buckets (id, name, public) VALUES ('job-photos', 'job-photos', true);

-- Storage policies for job photos
CREATE POLICY "Authenticated users can upload job photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'job-photos');

CREATE POLICY "Authenticated users can view job photos"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'job-photos');

CREATE POLICY "Users can delete their own photos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'job-photos');