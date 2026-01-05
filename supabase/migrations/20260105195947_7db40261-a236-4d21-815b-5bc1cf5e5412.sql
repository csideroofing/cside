-- Create app roles enum
CREATE TYPE public.app_role AS ENUM ('admin', 'manager', 'rep');

-- Create user_roles table for role-based access
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'rep',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to get user's highest role
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = _user_id
  ORDER BY 
    CASE role 
      WHEN 'admin' THEN 1 
      WHEN 'manager' THEN 2 
      WHEN 'rep' THEN 3 
    END
  LIMIT 1
$$;

-- Profiles table for user info
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Lead status enum
CREATE TYPE public.lead_status AS ENUM ('new', 'contacted', 'inspecting', 'estimate_sent', 'contracted', 'lost');

-- Leads table
CREATE TABLE public.leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT NOT NULL,
    city TEXT,
    state TEXT,
    zip TEXT,
    status lead_status NOT NULL DEFAULT 'new',
    notes TEXT,
    assigned_rep_id UUID REFERENCES auth.users(id),
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- Job/Inspection status enum
CREATE TYPE public.job_status AS ENUM ('inspection', 'measuring', 'estimating', 'estimate_sent', 'signing', 'deposit_pending', 'complete', 'cancelled');

-- Jobs table (an active inspection/estimate process)
CREATE TABLE public.jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE NOT NULL,
    status job_status NOT NULL DEFAULT 'inspection',
    assigned_rep_id UUID REFERENCES auth.users(id),
    
    -- Measurement data
    measurement_type TEXT, -- 'auto' or 'manual'
    total_squares NUMERIC(10,2),
    pitch TEXT,
    roof_planes INTEGER,
    measurement_confidence NUMERIC(5,2),
    measurement_data JSONB,
    measurement_verified BOOLEAN DEFAULT false,
    measurement_override_reason TEXT,
    
    -- Estimate data
    estimate_template TEXT, -- 'shingle', 'tile', 'metal', 'specialty'
    estimate_data JSONB,
    job_cost NUMERIC(12,2),
    margin_percent NUMERIC(5,2),
    gross_profit NUMERIC(12,2),
    final_price NUMERIC(12,2),
    estimate_locked BOOLEAN DEFAULT false,
    estimate_locked_at TIMESTAMP WITH TIME ZONE,
    estimate_locked_by UUID REFERENCES auth.users(id),
    
    -- Delivery tracking
    estimate_sent_via TEXT, -- 'sms', 'email', 'both'
    estimate_sent_at TIMESTAMP WITH TIME ZONE,
    estimate_viewed_at TIMESTAMP WITH TIME ZONE,
    estimate_pdf_url TEXT,
    
    -- Contract data
    contract_signed BOOLEAN DEFAULT false,
    contract_signed_at TIMESTAMP WITH TIME ZONE,
    contract_pdf_url TEXT,
    signature_url TEXT,
    
    -- Deposit data
    deposit_percent NUMERIC(5,2) DEFAULT 50,
    deposit_amount NUMERIC(12,2),
    deposit_collected BOOLEAN DEFAULT false,
    deposit_collected_at TIMESTAMP WITH TIME ZONE,
    quickbooks_invoice_id TEXT,
    quickbooks_payment_id TEXT,
    
    -- Handoff
    handed_off BOOLEAN DEFAULT false,
    handed_off_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

-- Job photos table
CREATE TABLE public.job_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE NOT NULL,
    category TEXT NOT NULL, -- 'front_elevation', 'rear_elevation', 'roof_overview', 'damage', 'attic'
    storage_path TEXT NOT NULL,
    public_url TEXT,
    captured_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    captured_by UUID REFERENCES auth.users(id)
);

ALTER TABLE public.job_photos ENABLE ROW LEVEL SECURITY;

-- Estimate templates table (admin configurable)
CREATE TABLE public.estimate_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL, -- 'shingle', 'tile', 'metal', 'specialty'
    display_name TEXT NOT NULL,
    description TEXT,
    base_materials JSONB,
    labor_baseline JSONB,
    waste_percent NUMERIC(5,2) DEFAULT 10,
    upgrades JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.estimate_templates ENABLE ROW LEVEL SECURITY;

-- Settings table for app configuration
CREATE TABLE public.app_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key TEXT UNIQUE NOT NULL,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_by UUID REFERENCES auth.users(id)
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Trigger to create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id, 
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    NEW.raw_user_meta_data ->> 'avatar_url'
  );
  
  -- Assign default 'rep' role to new users
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'rep');
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_leads_updated_at BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS Policies

-- User roles: users can see their own roles, admins can see all
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Profiles: users can see all profiles, update own
CREATE POLICY "Anyone can view profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Leads: all authenticated users can view and manage leads
CREATE POLICY "Authenticated users can view leads" ON public.leads FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create leads" ON public.leads FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update leads" ON public.leads FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Admins can delete leads" ON public.leads FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- Jobs: all authenticated users can view and manage jobs
CREATE POLICY "Authenticated users can view jobs" ON public.jobs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create jobs" ON public.jobs FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update jobs" ON public.jobs FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Admins can delete jobs" ON public.jobs FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- Job photos: all authenticated users can manage photos
CREATE POLICY "Authenticated users can view job photos" ON public.job_photos FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create job photos" ON public.job_photos FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can delete own photos" ON public.job_photos FOR DELETE USING (captured_by = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- Estimate templates: all can view, only admins can modify
CREATE POLICY "Anyone can view estimate templates" ON public.estimate_templates FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage estimate templates" ON public.estimate_templates FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- App settings: all can view, only admins can modify
CREATE POLICY "Anyone can view app settings" ON public.app_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage app settings" ON public.app_settings FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Insert default estimate templates
INSERT INTO public.estimate_templates (name, display_name, description, base_materials, labor_baseline, waste_percent, upgrades) VALUES
('shingle', 'Asphalt Shingle', 'Standard architectural shingle roof', 
  '{"shingles": {"unit": "square", "cost_per_unit": 125}, "underlayment": {"unit": "square", "cost_per_unit": 45}, "nails": {"unit": "box", "cost_per_unit": 35}}'::jsonb,
  '{"base_per_square": 150, "complexity_multiplier": 1.0}'::jsonb,
  10,
  '{"ice_water_shield": {"name": "Ice & Water Shield", "cost": 85, "per": "square"}, "ridge_vent": {"name": "Ridge Ventilation", "cost": 450, "per": "job"}, "drip_edge": {"name": "Drip Edge", "cost": 8, "per": "linear_foot"}}'::jsonb
),
('tile', 'Tile Roof', 'Clay or concrete tile roofing', 
  '{"tiles": {"unit": "square", "cost_per_unit": 350}, "underlayment": {"unit": "square", "cost_per_unit": 65}, "battens": {"unit": "square", "cost_per_unit": 45}}'::jsonb,
  '{"base_per_square": 275, "complexity_multiplier": 1.3}'::jsonb,
  15,
  '{"custom_color": {"name": "Custom Color Tile", "cost": 150, "per": "square"}, "copper_flashing": {"name": "Copper Flashing", "cost": 1200, "per": "job"}}'::jsonb
),
('metal', 'Standing Seam Metal', 'Premium standing seam metal roof', 
  '{"panels": {"unit": "square", "cost_per_unit": 450}, "underlayment": {"unit": "square", "cost_per_unit": 55}, "clips": {"unit": "box", "cost_per_unit": 125}}'::jsonb,
  '{"base_per_square": 325, "complexity_multiplier": 1.2}'::jsonb,
  8,
  '{"snow_guards": {"name": "Snow Guards", "cost": 18, "per": "linear_foot"}, "kynar_finish": {"name": "Kynar 500 Finish", "cost": 75, "per": "square"}}'::jsonb
),
('specialty', 'Specialty Roofing', 'Custom or specialty roofing systems', 
  '{"materials": {"unit": "square", "cost_per_unit": 500}}'::jsonb,
  '{"base_per_square": 400, "complexity_multiplier": 1.5}'::jsonb,
  12,
  '{}'::jsonb
);

-- Insert default app settings
INSERT INTO public.app_settings (key, value) VALUES
('minimum_margin', '{"percent": 25, "warning_threshold": 30}'::jsonb),
('default_deposit', '{"percent": 50}'::jsonb),
('sms_template', '{"message": "Hi {{name}}, this is {{rep}} with C-Side Roofing. Your roof estimate is ready: {{link}}"}'::jsonb);