-- ============================================================================
-- ENVIWRAP ENTERPRISE — UNIFIED 18-TABLE MYSQL 8 / MARIADB SCHEMA (v2.0)
-- Designed specifically for Hostinger MySQL & Managed Cloud MySQL
-- Covers Scope 3 / SOC / Dairy Biogas / Biomass + Verra VM0042 Cadastral dMRV
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Organisations
CREATE TABLE IF NOT EXISTS organisations (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  address TEXT,
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Enterprise Users & RBAC Accounts
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64),
  email VARCHAR(255) NOT NULL UNIQUE,
  first_name VARCHAR(128) NOT NULL,
  last_name VARCHAR(128) NOT NULL,
  phone VARCHAR(32),
  role VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_users_org (org_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Climate & Carbon Programmes
CREATE TABLE IF NOT EXISTS programmes (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64),
  name VARCHAR(255) NOT NULL,
  vertical VARCHAR(64) NOT NULL,
  start_date VARCHAR(64),
  end_date VARCHAR(64),
  target_metric VARCHAR(128),
  target_value DECIMAL(14, 2) DEFAULT 0,
  current_value DECIMAL(14, 2) DEFAULT 0,
  enrolled_farmers_count INT DEFAULT 0,
  enrolled_area_ha DECIMAL(12, 2) DEFAULT 0,
  status VARCHAR(32) DEFAULT 'ACTIVE',
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Farmers (Smallholder Participants & Consent Registry)
CREATE TABLE IF NOT EXISTS farmers (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64),
  farmer_code VARCHAR(64) NOT NULL UNIQUE,
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(32),
  village VARCHAR(128),
  district VARCHAR(128),
  state VARCHAR(128) DEFAULT 'Tamil Nadu',
  consent_recorded TINYINT(1) DEFAULT 1,
  active_programmes JSON,
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_farmers_district (district)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Farms (Aggregated Holding Identity)
CREATE TABLE IF NOT EXISTS farms (
  id VARCHAR(64) PRIMARY KEY,
  farmer_id VARCHAR(64),
  name VARCHAR(255) NOT NULL,
  total_area_ha DECIMAL(12, 4) DEFAULT 0,
  plots_count INT DEFAULT 0,
  cluster_id VARCHAR(64),
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_farms_farmer (farmer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Plots (Geodesic Polygons, Cadastral Patta-Chitta & Land Exclusions)
CREATE TABLE IF NOT EXISTS plots (
  id VARCHAR(64) PRIMARY KEY,
  farm_id VARCHAR(64),
  farmer_id VARCHAR(64),
  farmer_name VARCHAR(255),
  plot_code VARCHAR(64) NOT NULL UNIQUE,
  area_ha DECIMAL(10, 4) NOT NULL,
  excluded_area_ha DECIMAL(10, 4) DEFAULT 0,
  excluded_area_type VARCHAR(128),
  net_eligible_area_ha DECIMAL(10, 4),
  overlap_detected TINYINT(1) DEFAULT 0,
  gps_accuracy_metres DECIMAL(8, 2),
  crop_season VARCHAR(64),
  current_crop VARCHAR(128),
  status VARCHAR(32) DEFAULT 'ACTIVE',
  assigned_officer_id VARCHAR(64),
  boundary_geojson JSON NOT NULL,
  cadastral_json JSON,
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_plots_farmer (farmer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Versioned Plot Boundary Audit History
CREATE TABLE IF NOT EXISTS plot_boundaries (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64),
  version INT DEFAULT 1,
  is_active TINYINT(1) DEFAULT 1,
  area_ha DECIMAL(10, 4) NOT NULL,
  coordinates_geojson JSON NOT NULL,
  source VARCHAR(64) DEFAULT 'GPS_WALK',
  captured_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_pb_plot (plot_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Farm Agronomic Activities
CREATE TABLE IF NOT EXISTS activities (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64),
  crop_season_id VARCHAR(64),
  activity_type VARCHAR(64) NOT NULL,
  activity_date VARCHAR(64) NOT NULL,
  quantity DECIMAL(12, 2) DEFAULT 0,
  unit VARCHAR(32),
  details JSON,
  review_status VARCHAR(32) DEFAULT 'PENDING',
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_activities_plot (plot_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Sentinel-2 Observations & Yield-Vegetation Zoning
CREATE TABLE IF NOT EXISTS satellite_observations (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64),
  acquisition_date VARCHAR(64),
  provider VARCHAR(64) DEFAULT 'SENTINEL_2',
  cloud_coverage_pct DECIMAL(6, 2) DEFAULT 0,
  mean_ndvi DECIMAL(6, 3),
  mean_ndmi DECIMAL(6, 3),
  valid_pixel_ratio DECIMAL(6, 3),
  vegetation_zones JSON,
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_sat_plot (plot_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. SOC Core Samples & Lab Assays
CREATE TABLE IF NOT EXISTS soc_samples (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64),
  sample_code VARCHAR(64) NOT NULL UNIQUE,
  collector_name VARCHAR(128),
  latitude DECIMAL(10, 6),
  longitude DECIMAL(10, 6),
  depth_start_cm DECIMAL(6, 2) DEFAULT 0,
  depth_end_cm DECIMAL(6, 2) DEFAULT 30,
  soc_percentage DECIMAL(6, 3),
  bulk_density_gcm3 DECIMAL(6, 3),
  lab_name VARCHAR(128),
  status VARCHAR(32) DEFAULT 'COLLECTED',
  collected_at VARCHAR(64),
  verified_at VARCHAR(64),
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_soc_plot (plot_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. GHG / Carbon Calculation Runs
CREATE TABLE IF NOT EXISTS calculation_runs (
  id VARCHAR(64) PRIMARY KEY,
  programme_id VARCHAR(64),
  reporting_period VARCHAR(64),
  methodology_version VARCHAR(64),
  factor_source VARCHAR(64),
  baseline_total_tco2e DECIMAL(14, 4),
  project_total_tco2e DECIMAL(14, 4),
  net_reduction_tco2e DECIMAL(14, 4),
  status VARCHAR(32) DEFAULT 'CALCULATED',
  executed_by VARCHAR(128),
  executed_at VARCHAR(64)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Dairy & Biogas Methane Digesters
CREATE TABLE IF NOT EXISTS biogas_digesters (
  id VARCHAR(64) PRIMARY KEY,
  facility_name VARCHAR(255) NOT NULL,
  model_type VARCHAR(64),
  capacity_m3 DECIMAL(10, 2),
  commissioning_date VARCHAR(64),
  daily_gas_production_avg_m3 DECIMAL(10, 2) DEFAULT 0,
  current_methane_pct DECIMAL(6, 2) DEFAULT 60,
  status VARCHAR(32) DEFAULT 'OPERATIONAL',
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Biomass Weighbridge Feedstock Batches
CREATE TABLE IF NOT EXISTS biomass_batches (
  id VARCHAR(64) PRIMARY KEY,
  batch_number VARCHAR(64) NOT NULL UNIQUE,
  supplier_name VARCHAR(255),
  feedstock_type VARCHAR(64),
  gross_weight_kg DECIMAL(12, 2),
  tare_weight_kg DECIMAL(12, 2),
  net_weight_kg DECIMAL(12, 2),
  moisture_pct DECIMAL(6, 2),
  ash_pct DECIMAL(6, 2),
  avoided_burning_tco2e DECIMAL(12, 4),
  collection_date VARCHAR(64),
  status VARCHAR(32) DEFAULT 'COLLECTED',
  buyer_name VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  latitude DECIMAL(10, 6),
  longitude DECIMAL(10, 6),
  geofence_status VARCHAR(64),
  geofence_distance_meters DECIMAL(10, 2),
  ai_practice_detected VARCHAR(255),
  ai_confidence_pct DECIMAL(5, 2),
  captured_at VARCHAR(64),
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Ground Soil & Irrigation Land Test Reports
CREATE TABLE IF NOT EXISTS land_test_reports (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64),
  farmer_id VARCHAR(64),
  report_date VARCHAR(64),
  payload JSON NOT NULL,
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. dMRV Automated QA/QC Flags (30-Rule Engine)
CREATE TABLE IF NOT EXISTS qaqc_flags (
  id VARCHAR(64) PRIMARY KEY,
  plot_id VARCHAR(64),
  rule_number INT NOT NULL,
  severity VARCHAR(24) NOT NULL,
  field_name VARCHAR(64),
  message TEXT NOT NULL,
  resolved TINYINT(1) DEFAULT 0,
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Verra / ISO Verification & Issuance Log
CREATE TABLE IF NOT EXISTS verifications (
  id VARCHAR(64) PRIMARY KEY,
  programme_id VARCHAR(64),
  verifier_name VARCHAR(128),
  reporting_period VARCHAR(64),
  vcu_credits_issued DECIMAL(14, 2) DEFAULT 0,
  status VARCHAR(32) DEFAULT 'PENDING',
  verified_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  details JSON,
  timestamp VARCHAR(64),
  INDEX idx_audit_entity (entity_type, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
