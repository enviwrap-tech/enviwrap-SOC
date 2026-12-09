-- ============================================================================
-- ENVIWRAP ENTERPRISE — UNIFIED RELATIONAL & dMRV POSTGRESQL SCHEMA (v2.0)
-- Compatible with PostgreSQL 15/16/17/18, Supabase & Hostinger PostgreSQL
-- Integrates Scope 3 / SOC / Dairy Biogas / Biomass + VM0042 Cadastral dMRV
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Organisations (FPOs, Agribusinesses, Buyers, Labs, Operators)
CREATE TABLE IF NOT EXISTS organisations (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Enterprise Users & RBAC Accounts
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) REFERENCES organisations(id) ON DELETE SET NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  first_name VARCHAR(128) NOT NULL,
  last_name VARCHAR(128) NOT NULL,
  phone VARCHAR(32),
  role VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. Climate & Carbon Programmes
CREATE TABLE IF NOT EXISTS programmes (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) REFERENCES organisations(id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  vertical VARCHAR(64) NOT NULL,
  start_date VARCHAR(64),
  end_date VARCHAR(64),
  target_metric VARCHAR(128),
  target_value NUMERIC(14, 2) DEFAULT 0,
  current_value NUMERIC(14, 2) DEFAULT 0,
  enrolled_farmers_count INTEGER DEFAULT 0,
  enrolled_area_ha NUMERIC(12, 2) DEFAULT 0,
  status VARCHAR(32) DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. Farmers (Smallholder Participants & Consent Registry)
CREATE TABLE IF NOT EXISTS farmers (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) REFERENCES organisations(id) ON DELETE SET NULL,
  farmer_code VARCHAR(64) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(32),
  village VARCHAR(128),
  district VARCHAR(128),
  state VARCHAR(128) DEFAULT 'Tamil Nadu',
  consent_recorded BOOLEAN DEFAULT TRUE,
  active_programmes JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 5. Farms (Aggregated Holding Identity + dMRV Metadata)
CREATE TABLE IF NOT EXISTS farms (
  id VARCHAR(64) PRIMARY KEY,
  farmer_id VARCHAR(64) REFERENCES farmers(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  total_area_ha NUMERIC(12, 4) DEFAULT 0,
  plots_count INTEGER DEFAULT 0,
  cluster_id VARCHAR(64),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 6. Plots (Accurate Geodesic Polygons, Cadastral Patta-Chitta & Exclusions)
CREATE TABLE IF NOT EXISTS plots (
  id VARCHAR(64) PRIMARY KEY,
  farm_id VARCHAR(64) REFERENCES farms(id) ON DELETE SET NULL,
  farmer_id VARCHAR(64) REFERENCES farmers(id) ON DELETE CASCADE,
  farmer_name VARCHAR(255),
  plot_code VARCHAR(64) UNIQUE NOT NULL,
  area_ha NUMERIC(10, 4) NOT NULL,
  excluded_area_ha NUMERIC(10, 4) DEFAULT 0,
  excluded_area_type VARCHAR(128),
  net_eligible_area_ha NUMERIC(10, 4),
  overlap_detected BOOLEAN DEFAULT FALSE,
  gps_accuracy_metres NUMERIC(8, 2),
  crop_season VARCHAR(64),
  current_crop VARCHAR(128),
  status VARCHAR(32) DEFAULT 'ACTIVE',
  assigned_officer_id VARCHAR(64),
  boundary_geojson JSONB NOT NULL,
  cadastral_json JSONB,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 7. Versioned Plot Boundary Audit History
CREATE TABLE IF NOT EXISTS plot_boundaries (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64) REFERENCES plots(id) ON DELETE CASCADE,
  version INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT TRUE,
  area_ha NUMERIC(10, 4) NOT NULL,
  coordinates_geojson JSONB NOT NULL,
  source VARCHAR(64) DEFAULT 'GPS_WALK',
  captured_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 8. Farm Agronomic Activities (Tillage, Fertilizer, Cover Crop, Residue, Irrigation)
CREATE TABLE IF NOT EXISTS activities (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64) REFERENCES plots(id) ON DELETE CASCADE,
  crop_season_id VARCHAR(64),
  activity_type VARCHAR(64) NOT NULL,
  activity_date VARCHAR(64) NOT NULL,
  quantity NUMERIC(12, 2) DEFAULT 0,
  unit VARCHAR(32),
  details JSONB DEFAULT '{}'::jsonb,
  review_status VARCHAR(32) DEFAULT 'PENDING',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 9. Sentinel-2 & Optical Satellite Observations
CREATE TABLE IF NOT EXISTS satellite_observations (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64) REFERENCES plots(id) ON DELETE CASCADE,
  acquisition_date VARCHAR(64),
  provider VARCHAR(64) DEFAULT 'SENTINEL_2',
  cloud_coverage_pct NUMERIC(6, 2) DEFAULT 0,
  mean_ndvi NUMERIC(6, 3),
  mean_ndmi NUMERIC(6, 3),
  valid_pixel_ratio NUMERIC(6, 3),
  vegetation_zones JSONB,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 10. SOC Core Samples & Lab Assay Results
CREATE TABLE IF NOT EXISTS soc_samples (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64) REFERENCES plots(id) ON DELETE CASCADE,
  sample_code VARCHAR(64) UNIQUE NOT NULL,
  collector_name VARCHAR(128),
  latitude NUMERIC(10, 6),
  longitude NUMERIC(10, 6),
  depth_start_cm NUMERIC(6, 2) DEFAULT 0,
  depth_end_cm NUMERIC(6, 2) DEFAULT 30,
  soc_percentage NUMERIC(6, 3),
  bulk_density_gcm3 NUMERIC(6, 3),
  lab_name VARCHAR(128),
  status VARCHAR(32) DEFAULT 'COLLECTED',
  collected_at VARCHAR(64),
  verified_at VARCHAR(64),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 11. GHG / Carbon Calculation Runs
CREATE TABLE IF NOT EXISTS calculation_runs (
  id VARCHAR(64) PRIMARY KEY,
  programme_id VARCHAR(64) REFERENCES programmes(id) ON DELETE SET NULL,
  reporting_period VARCHAR(64),
  methodology_version VARCHAR(64),
  factor_source VARCHAR(64),
  baseline_total_tco2e NUMERIC(14, 4),
  project_total_tco2e NUMERIC(14, 4),
  net_reduction_tco2e NUMERIC(14, 4),
  status VARCHAR(32) DEFAULT 'CALCULATED',
  executed_by VARCHAR(128),
  executed_at VARCHAR(64)
);

-- 12. Dairy & Biogas Methane Digesters
CREATE TABLE IF NOT EXISTS biogas_digesters (
  id VARCHAR(64) PRIMARY KEY,
  facility_name VARCHAR(255) NOT NULL,
  model_type VARCHAR(64),
  capacity_m3 NUMERIC(10, 2),
  commissioning_date VARCHAR(64),
  daily_gas_production_avg_m3 NUMERIC(10, 2) DEFAULT 0,
  current_methane_pct NUMERIC(6, 2) DEFAULT 60,
  status VARCHAR(32) DEFAULT 'OPERATIONAL',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 13. Biomass Feedstock Weighbridge Batches
CREATE TABLE IF NOT EXISTS biomass_batches (
  id VARCHAR(64) PRIMARY KEY,
  batch_number VARCHAR(64) UNIQUE NOT NULL,
  supplier_name VARCHAR(255),
  feedstock_type VARCHAR(64),
  gross_weight_kg NUMERIC(12, 2),
  tare_weight_kg NUMERIC(12, 2),
  net_weight_kg NUMERIC(12, 2),
  moisture_pct NUMERIC(6, 2),
  ash_pct NUMERIC(6, 2),
  avoided_burning_tco2e NUMERIC(12, 4),
  collection_date VARCHAR(64),
  status VARCHAR(32) DEFAULT 'COLLECTED',
  buyer_name VARCHAR(255)
);

-- 14. Geofenced Evidence Files Vault
CREATE TABLE IF NOT EXISTS evidence_files (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64),
  uploader_id VARCHAR(64),
  plot_id VARCHAR(64),
  plot_code VARCHAR(64),
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT NOT NULL,
  file_hash VARCHAR(128) NOT NULL,
  mime_type VARCHAR(64) NOT NULL,
  latitude NUMERIC(10, 6),
  longitude NUMERIC(10, 6),
  geofence_status VARCHAR(64),
  geofence_distance_meters NUMERIC(10, 2),
  ai_practice_detected VARCHAR(255),
  ai_confidence_pct NUMERIC(5, 2),
  captured_at VARCHAR(64),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 15. Ground Soil & Irrigation Land Test Reports
CREATE TABLE IF NOT EXISTS land_test_reports (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64),
  farmer_id VARCHAR(64),
  report_date VARCHAR(64),
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 16. dMRV Automated QA/QC Flags (30-Rule Engine)
CREATE TABLE IF NOT EXISTS qaqc_flags (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64),
  rule_number INTEGER NOT NULL,
  severity VARCHAR(24) NOT NULL,
  field_name VARCHAR(64),
  message TEXT NOT NULL,
  resolved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 17. Verra / ISO Verification & Registry Issuance Log
CREATE TABLE IF NOT EXISTS verifications (
  id VARCHAR(64) PRIMARY KEY,
  programme_id VARCHAR(64),
  verifier_name VARCHAR(128),
  reporting_period VARCHAR(64),
  vcu_credits_issued NUMERIC(14, 2) DEFAULT 0,
  status VARCHAR(32) DEFAULT 'PENDING',
  verified_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 18. Immutable Enterprise Audit Trail
CREATE TABLE IF NOT EXISTS audit_events (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64),
  user_id VARCHAR(64),
  user_email VARCHAR(255),
  user_role VARCHAR(64),
  action VARCHAR(64) NOT NULL,
  entity_type VARCHAR(64) NOT NULL,
  entity_id VARCHAR(64) NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_plots_farmer ON plots(farmer_id);
CREATE INDEX IF NOT EXISTS idx_activities_plot ON activities(plot_id);
CREATE INDEX IF NOT EXISTS idx_soc_plot ON soc_samples(plot_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_events(entity_type, entity_id);
