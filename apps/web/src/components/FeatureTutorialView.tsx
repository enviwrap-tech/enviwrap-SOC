import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Check,
  ShieldCheck,
  Satellite,
  Crosshair,
  Truck,
  Activity,
  Award,
  Database,
  Eye,
  FileCheck,
  ExternalLink,
  Code,
  Terminal,
  Play,
  RotateCcw,
  Sliders,
  Layers,
  MapPin,
  Clock,
  Scale,
  Users,
  Compass,
  FileText
} from 'lucide-react';

interface FeatureTutorialViewProps {
  featureId: string;
  onBack: () => void;
  onNavigateToLogin: () => void;
  onSelectFeature?: (id: string) => void;
}

export const FeatureTutorialView: React.FC<FeatureTutorialViewProps> = ({
  featureId,
  onBack,
  onNavigateToLogin,
  onSelectFeature
}) => {
  // Feature Tutorial Content Database
  const tutorialData: Record<string, any> = {
    'feat-1': {
      id: 'feat-1',
      title: 'PostGIS Spatial Parcel Boundary GIS',
      category: 'GIS & Database',
      badge: 'PostGIS 3.4 Spatial Engine',
      subtitle: 'Sub-Meter Field Polygon Mapping & Geodesic Acreage Calculation',
      image: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1200&q=80',
      icon: Satellite,
      accentColor: 'emerald',
      targetRoles: ['Field Officer', 'Technical GIS Analyst', 'Platform Administrator'],
      apiEndpoint: 'POST /api/plots & GET /api/plots',
      tableSchema: 'plots (id, farmer_id, plot_code, boundary_geom GEOMETRY(Polygon, 4326), area_ha NUMERIC)',
      overview: 'Agricultural carbon projects fail when farm boundaries are self-reported or loosely estimated with paper sketches. ENVIWRAP replaces rough acreages with sub-meter PostGIS polygon boundaries projected in WGS84 (EPSG:4326). Each polygon forms the cryptographic spatial geofence against which all future field activities and photographs are validated.',
      whyItMatters: [
        'Eliminates ghost farming and duplicate land enrollment across carbon programs.',
        'Enables automated Point-in-Polygon (PIP) geofence validation for photographic proof.',
        'Provides spatial foundation for Sentinel-2 satellite remote sensing and NDVI vegetative index tracking.',
        'Calculates geodesic surface area down to two decimal places (e.g. 1.85 ha) avoiding over-issuance.'
      ],
      tutorialSteps: [
        {
          step: 1,
          title: 'Navigate to Parcel Registration',
          instruction: 'Log into the ENVIWRAP platform and open the "Farmer & Field Ops" workspace from the navigation bar. Click the "+ Plot" button in the top header or click "Register Plot Boundary" on the plots table.',
          uiLocation: 'Farmer & Field Ops > Plot Boundary Register',
          badge: 'Field Ops Desk'
        },
        {
          step: 2,
          title: 'Select Smallholder Farmer & Crop Season',
          instruction: 'In the modal, select the enrolled farmer (e.g. "Rangasamy K. — TN-CBE-2026-4345") and choose the active crop season (e.g. "2026 Kharif") and current crop (e.g. "Paddy / Rice").',
          uiLocation: 'Plot Modal > Farmer Dropdown',
          badge: 'Metadata Association'
        },
        {
          step: 3,
          title: 'Input or Draw Polygon Boundary Coordinates',
          instruction: 'Enter the 4 or more corner coordinates in WGS84 format [Longitude, Latitude] recorded during your GPS field survey: [[76.9802, 10.8201], [76.9845, 10.8205], [76.9841, 10.8228], [76.9798, 10.8224]].',
          uiLocation: 'Plot Modal > WGS84 Coordinate Grid',
          badge: 'Spatial Geometry'
        },
        {
          step: 4,
          title: 'Automated PostGIS Geodesic Area Computation',
          instruction: 'Click "Register Plot Boundary". The backend PostGIS engine calculates the exact area (1.85 ha), verifies non-overlap with adjacent parcels, and creates a spatial GiST index for fast indexing.',
          uiLocation: 'PostgreSQL 18 > ST_GeomFromGeoJSON',
          badge: 'GiST Spatial Index'
        },
        {
          step: 5,
          title: 'Inspect Satellite Basemap Overlay',
          instruction: 'Open the "Technical & Satellite" workspace. The newly registered plot appears as an interactive emerald polygon overlay on high-resolution Sentinel-2 satellite imagery, ready for geofence validation.',
          uiLocation: 'Technical Workspace > Geospatial Plot Explorer',
          badge: 'Live Basemap'
        }
      ],
      interactiveTool: 'GIS_SIMULATOR'
    },

    'feat-2': {
      id: 'feat-2',
      title: 'AI Computer Vision Practice Recognition',
      subtitle: 'MobileNet Neural Vision Feature Detection for Regenerative Agriculture',
      category: 'AI Vision & Geofencing',
      badge: 'MobileNetV4 Neural Inference',
      image: 'https://images.unsplash.com/photo-1586771107445-d3ca888129ff?auto=format&fit=crop&w=1200&q=80',
      icon: Eye,
      accentColor: 'cyan',
      targetRoles: ['Field Officer', 'Reviewer / Auditor', 'Technical Analyst'],
      apiEndpoint: 'POST /api/verification/ai-classify',
      tableSchema: 'evidence_vault (ai_practice_detected, ai_confidence_pct, anti_tamper_score)',
      overview: 'Manual paper audits are vulnerable to fake claims and post-dated photo recycling. ENVIWRAP incorporates a neural computer vision model trained on agricultural regenerative field practices to automatically identify Alternate Wetting & Drying (AWD) Pani pipes, water depths, biochar furrow distribution, and stubble mulch coverage.',
      whyItMatters: [
        'Instantly confirms that required practice equipment (e.g. perforated AWD pipes) is physically present.',
        'Verifies water level depth (-5.2cm drying phase) to validate methane emission reduction.',
        'Runs pixel anti-tamper heuristics (0.02 score) to detect photo manipulation, filters, or screen re-captures.',
        'Dramatically accelerates auditor desk reviews by providing objective confidence metrics (97.4%).'
      ],
      tutorialSteps: [
        {
          step: 1,
          title: 'Open the Evidence Vault',
          instruction: 'Select "Evidence Vault" from the platform sidebar or navigation bar. Click the "+ Upload Photo / Document" button.',
          uiLocation: 'Evidence Vault > Upload Action',
          badge: 'Cryptographic Vault'
        },
        {
          step: 2,
          title: 'Select Captured Field Photo',
          instruction: 'Select a photo taken on-site by a field officer or farmer. The file can be JPEG or PNG with EXIF camera metadata.',
          uiLocation: 'Upload Modal > File Selector',
          badge: 'Raw Photographic File'
        },
        {
          step: 3,
          title: 'Associate Target Farm Parcel',
          instruction: 'Select the target plot boundary against which the practice was declared (e.g. "TN-CBE-2026-001 — Kinathukadavu South Farm").',
          uiLocation: 'Upload Modal > Plot Dropdown',
          badge: 'Parcel Linkage'
        },
        {
          step: 4,
          title: 'Automated Pre-Flight AI Scan',
          instruction: 'The platform instantly runs the computer vision inference engine. You will see real-time classification: "Alternate Wetting & Drying (AWD Pipe) — 97.4% Match" and "Anti-Tamper Score: 0.02 (Passed)".',
          uiLocation: 'Inference Engine > Pre-flight Scan',
          badge: '97.4% Confidence'
        },
        {
          step: 5,
          title: 'Commit and Seal into SHA-256 Vault',
          instruction: 'Click "Save & Ingest to Vault". The photo is cryptographically fingerprinted with SHA-256 and linked to the plot for auditor sign-off.',
          uiLocation: 'Evidence Vault > Verified Record',
          badge: 'Sealed & Hashed'
        }
      ],
      interactiveTool: 'AI_VISION_SIMULATOR'
    },

    'feat-3': {
      id: 'feat-3',
      title: 'Ray-Casting Point-in-Polygon Geofencing',
      subtitle: 'Mathematical Proof of Photographic Origin',
      category: 'AI Vision & Geofencing',
      badge: 'Ray-Casting WGS84 Algorithm',
      image: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=1200&q=80',
      icon: Crosshair,
      accentColor: 'teal',
      targetRoles: ['Field Officer', 'Reviewer / Auditor', 'Technical Analyst'],
      apiEndpoint: 'POST /api/verification/geofence-check',
      tableSchema: 'evidence_vault (capture_point GEOMETRY(Point, 4326), geofence_verified BOOLEAN)',
      overview: 'A photo of a great practice is worthless if it was taken on an un-enrolled farm or another district. ENVIWRAP implements the Jordan Curve Ray-Casting Point-in-Polygon algorithm to mathematically test camera latitude/longitude against the registered plot boundary. It measures perpendicular distance to the boundary and confirms Sentinel-2 NDVI correlation.',
      whyItMatters: [
        'Mathematically guarantees the photo was physically captured within the registered plot boundary.',
        'Calculates distance vector to perimeter (e.g. 14.8m inside boundary) to distinguish border drift from real field work.',
        'Correlates capture coordinate with Sentinel-2 satellite vegetative NDVI index (0.72) to verify green biomass growth.',
        'Automatically qualifies the evidence for Carbon Credit Issuance Recommendation.'
      ],
      tutorialSteps: [
        {
          step: 1,
          title: 'Locate Photo in Evidence Vault',
          instruction: 'Go to "Evidence Vault". Filter by "Field Photos". Locate the photo for the enrolled farmer.',
          uiLocation: 'Evidence Vault > Gallery Card',
          badge: 'Field Photos'
        },
        {
          step: 2,
          title: 'Click "Inspect Geofence"',
          instruction: 'Click the "Inspect Geofence" button on the thumbnail card or the quick action icon in the corner.',
          uiLocation: 'Evidence Card > Inspect Geofence Action',
          badge: '1-Click Inspector'
        },
        {
          step: 3,
          title: 'Examine Dual-Column Analysis Modal',
          instruction: 'The inspector launches. On the left is the photo with an AI bounding box overlay. On the right is the interactive SVG Ray-Casting Polygon Visualizer.',
          uiLocation: 'Geofence Inspector Modal',
          badge: 'SVG Mini-Map'
        },
        {
          step: 4,
          title: 'Verify Boundary Vector & Distance',
          instruction: 'Observe the green pulsating radar pin at coordinate [76.9821°E, 10.8214°N]. Note the dashed yellow distance line indicating "14.8m inside boundary" (VERIFIED_INSIDE).',
          uiLocation: 'Ray-Casting Engine > Vector Distance',
          badge: '14.8m Inside'
        },
        {
          step: 5,
          title: 'Review Carbon Credit Approval Stamp',
          instruction: 'Verify the issuance status stamp: "APPROVED FOR CARBON CREDIT ISSUANCE". The auditor can now sign off on the activity.',
          uiLocation: 'Modal Header > Issuance Recommendation',
          badge: 'Approved for Issuance'
        }
      ],
      interactiveTool: 'GEOFENCE_SIMULATOR'
    },

    'feat-4': {
      id: 'feat-4',
      title: 'Biomass Weighbridge & Quality Testing Hub',
      subtitle: 'Certified Scale Slips, Moisture Analyzer & Avoided Burning Index',
      category: 'Biomass Logistics',
      badge: 'Certified Weighbridge IoT',
      image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
      icon: Truck,
      accentColor: 'amber',
      targetRoles: ['Biomass Operator', 'Partner / FPO Manager', 'Platform Administrator'],
      apiEndpoint: 'POST /api/biomass/batches & GET /api/biomass/batches',
      tableSchema: 'biomass_batches (id, batch_number, gross_weight_kg, tare_weight_kg, net_weight_kg, moisture_pct)',
      overview: 'Open-field burning of crop stubble produces toxic particulate smog and release of greenhouse gases. ENVIWRAP coordinates the collection of cotton stalks, maize straw, and paddy stubble, routing them to certified weighbridges. Certified gross/tare weights and moisture tests qualify each batch for coal replacement in industrial furnaces.',
      whyItMatters: [
        'Directly eliminates open-field stubble burning smog across agricultural districts.',
        'Replaces fossil coal with clean 4,200 kcal/kg high-density biofuel briquettes.',
        'Enforces ISO quality moisture standards (<12%) and ash testing (<6%) before processing.',
        'Generates dual revenue: biomass sale proceeds for farmers and Scope 3 avoided burning credits for buyers.'
      ],
      tutorialSteps: [
        {
          step: 1,
          title: 'Open Biomass Operations Workspace',
          instruction: 'From the navigation bar, switch to the "Biomass Supply" workspace. This workspace is customized for weighbridge operators and logistics coordinators.',
          uiLocation: 'Navigation > Biomass Supply',
          badge: 'Weighbridge Hub'
        },
        {
          step: 2,
          title: 'Initiate New Intake Batch',
          instruction: 'Click the "+ Log Weighbridge Batch" button to open the certified weighbridge slip creation form.',
          uiLocation: 'Biomass View > Log Batch Button',
          badge: 'Batch Intake'
        },
        {
          step: 3,
          title: 'Record Gross and Tare Scale Weights',
          instruction: 'Input the incoming loaded truck weight (Gross: 14,280 kg) and the empty departing truck weight (Tare: 4,980 kg). The platform automatically computes Net Weight: 9,300 kg (9.3 Tonnes).',
          uiLocation: 'Weighbridge Form > Scale Inputs',
          badge: 'Net 9.3 T'
        },
        {
          step: 4,
          title: 'Input Feedstock Type & Lab Moisture %',
          instruction: 'Select feedstock (e.g. "Cotton Stalk Residue") and enter laboratory moisture meter reading (e.g. "9.8%"). If moisture exceeds 12%, a conditioning alert is triggered.',
          uiLocation: 'Weighbridge Form > Quality Testing',
          badge: 'Moisture <12%'
        },
        {
          step: 5,
          title: 'Automated Avoided Burning Calculation',
          instruction: 'Click "Submit Weighbridge Slip". The system calculates the avoided burning emissions (+18.6 tCO2e) and links the batch to the partner FPO for farmer payouts.',
          uiLocation: 'Biomass Registry > Avoided Burning Output',
          badge: '+18.6 tCO2e Avoided'
        }
      ],
      interactiveTool: 'WEIGHBRIDGE_SIMULATOR'
    },

    'feat-5': {
      id: 'feat-5',
      title: 'IPCC Tier 2 & Verra VM0042 Carbon Accounting',
      subtitle: 'Automated Baseline vs Project Greenhouse Gas Verification',
      category: 'Carbon Calculations',
      badge: 'IPCC Tier 2 / VM0042',
      image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80',
      icon: Activity,
      accentColor: 'indigo',
      targetRoles: ['Technical Analyst', 'Programme Manager', 'Platform Administrator'],
      apiEndpoint: 'POST /api/agriculture/calculations/run',
      tableSchema: 'calculations (id, baseline_total_tco2e, project_total_tco2e, net_reduction_tco2e)',
      overview: 'Corporate Scope 3 carbon accounting requires auditable, internationally compliant quantification. ENVIWRAP implements IPCC Tier 2 and Verra VM0042 assurance standards to certify baseline emissions against verified climate-smart interventions.',
      whyItMatters: [
        'Replaces error-prone manual spreadsheets with automated, audit-ready accounting.',
        'Applies certified water regime scaling aligned with alternate wetting and drying practices.',
        'Incorporates historical cultivation records, soil organic matter baselines, and regional climate profiles.',
        'Generates verified net reduction certificates (+124.4 tCO2e) ready for independent auditor sign-off.'
      ],
      tutorialSteps: [
        {
          step: 1,
          title: 'Open Technical Modeling Workspace',
          instruction: 'Navigate to "Technical & Satellite" workspace to inspect verified parcel modeling records.',
          uiLocation: 'Technical Workspace > Modeling Hub',
          badge: 'Modeling Hub'
        },
        {
          step: 2,
          title: 'Initiate Verified Carbon Run',
          instruction: 'Select "Execute Carbon Assessment" to review parcel baseline and project parameters.',
          uiLocation: 'Carbon View > Assessment Action',
          badge: 'Tier 2 Runner'
        },
        {
          step: 3,
          title: 'Select Target Parcel & Reporting Season',
          instruction: 'Choose the enrolled farm parcel and reporting period (e.g. 2026 Q3 Kharif Season).',
          uiLocation: 'Assessment Modal > Parcel Scope',
          badge: 'Crop Season Scope'
        },
        {
          step: 4,
          title: 'Verify Baseline & Intervention Inputs',
          instruction: 'Confirm verified cultivation duration, water management practice, and residue diversion inputs.',
          uiLocation: 'Assessment Modal > Verified Inputs',
          badge: 'VM0042 Compliance'
        },
        {
          step: 5,
          title: 'Transmit to Independent Auditor Queue',
          instruction: 'Submit to compute certified net abatement (+124.4 tCO2e) and route directly to the Auditor Verification Queue.',
          uiLocation: 'Verification Output > Net +124.4 tCO2e',
          badge: 'Pending Auditor Review'
        }
      ],
      interactiveTool: 'IPCC_CALCULATOR_SIMULATOR'
    },

    'feat-6': {
      id: 'feat-6',
      title: 'Cryptographic SHA-256 Evidence Vault',
      subtitle: 'Zero-Tamper Immutable Digital Chain of Custody & NABL Reports',
      category: 'Evidence Vault',
      badge: 'SHA-256 Cryptographic Vault',
      image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
      icon: ShieldCheck,
      accentColor: 'blue',
      targetRoles: ['Reviewer / Auditor', 'Technical Analyst', 'Corporate Customer'],
      apiEndpoint: 'GET /api/evidence & POST /api/evidence',
      tableSchema: 'evidence_vault (file_hash VARCHAR(64), file_url, capture_point, mime_type)',
      overview: 'A single altered timestamp or replaced photo can invalidate an entire carbon credit vintage. ENVIWRAP computes a unique 256-bit cryptographic digest (SHA-256) for every uploaded photograph, weighbridge slip, and NABL soil carbon test result. If even a single byte of a file changes, the checksum fails immediately.',
      whyItMatters: [
        'Guarantees mathematical immutability and tamper-evidence across the entire project lifecycle.',
        'Stores official NABL laboratory certificates for Walkley-Black soil organic carbon (SOC) titration.',
        'Enables third-party auditors (Bureau Veritas) to verify evidence provenance with one click.',
        'Provides corporate buyers with unassailable audit packages for SEC, CSRD, and SBTi disclosures.'
      ],
      tutorialSteps: [
        {
          step: 1,
          title: 'Open the Evidence Vault',
          instruction: 'Click "Evidence Vault" from the platform navigation bar. The dashboard displays total stored records, geotagged photos, and audited PDF lab certificates.',
          uiLocation: 'Navigation > Evidence Vault',
          badge: 'Vault Dashboard'
        },
        {
          step: 2,
          title: 'Filter by Media Type',
          instruction: 'Click "PDF Reports" to view official NABL accredited laboratory soil organic carbon test results and certified weighbridge scale tickets.',
          uiLocation: 'Vault View > Filter Tabs',
          badge: 'NABL Certificates'
        },
        {
          step: 3,
          title: 'Inspect Cryptographic Hash',
          instruction: 'Click the "Eye" inspection icon on any document card. The modal displays the complete 64-character SHA-256 cryptographic fingerprint: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855".',
          uiLocation: 'File Detail Modal > SHA-256 Checksum',
          badge: '64-Char Fingerprint'
        },
        {
          step: 4,
          title: 'Verify Geotag & Capture Timestamp',
          instruction: 'Verify the physical GPS coordinates (10.8214°N, 76.9821°E) and capture timestamp (2026-08-10 09:42:15 IST) recorded directly by the camera sensor.',
          uiLocation: 'File Detail Modal > EXIF Coordinates',
          badge: 'Hardware EXIF'
        },
        {
          step: 5,
          title: 'Export Raw Asset to Local Drive',
          instruction: 'Click "Download File to Local Drive". The raw uncompressed file is exported directly to your computer for offline audit inspection.',
          uiLocation: 'File Detail Modal > Download Action',
          badge: 'Local Disk Download'
        }
      ],
      interactiveTool: 'HASH_SIMULATOR'
    },

    'feat-7': {
      id: 'feat-7',
      title: 'Official Vector PDF Certificate Generator',
      subtitle: 'Audit-Ready Scope 3 Carbon Mitigation Declarations with Concentric Seals',
      category: 'Reports & Audit',
      badge: 'Client-Side Vector PDF Engine',
      image: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1200&q=80',
      icon: Award,
      accentColor: 'emerald',
      targetRoles: ['Corporate Customer', 'Auditor', 'Programme Manager', 'Platform Administrator'],
      apiEndpoint: 'GET /api/reports/overview & Client jsPDF',
      tableSchema: 'audit_reports (id, report_type, reporting_period, net_reduction_tco2e)',
      overview: 'Corporate customers purchasing Scope 3 carbon mitigation require formal, legally robust documentation. ENVIWRAP includes an automated client-side vector PDF generator that renders landscape A4 certificates with concentric guilloché emerald/gold security borders, Bureau Veritas verification seals, unique issuance serials, and cryptographic hash footers.',
      whyItMatters: [
        'Generates publication-quality certificates ready for corporate annual sustainability reports.',
        'Displays verified net carbon reductions (+124.4 tCO2e) alongside biomass avoided burning credits (+18.6 tCO2e).',
        'Includes cryptographic QR verification link and evidence vault root hash.',
        'Complies with ISO 14064-3 and GHG Protocol Scope 3 Guidance for Corporate Insetting.'
      ],
      tutorialSteps: [
        {
          step: 1,
          title: 'Navigate to Reports & Audit',
          instruction: 'Switch to the "Reports & Audit" workspace from the navigation bar. This module is available to corporate buyers, auditors, and administrators.',
          uiLocation: 'Navigation > Reports & Audit',
          badge: 'Audit Desk'
        },
        {
          step: 2,
          title: 'Review Scope 3 Insetting Overview',
          instruction: 'Inspect the executive overview card displaying total baseline emissions (412.8 tCO2e), project emissions (288.4 tCO2e), and net verified mitigation (+124.4 tCO2e).',
          uiLocation: 'Reports View > KPI Overview Card',
          badge: 'Net +124.4 tCO2e'
        },
        {
          step: 3,
          title: 'Click "Preview Official Certificate"',
          instruction: 'Click the "Preview Official Certificate" button to launch the parchment certificate preview modal.',
          uiLocation: 'Reports View > Certificate Preview Action',
          badge: 'Parchment Preview'
        },
        {
          step: 4,
          title: 'Inspect Certificate Visual Components',
          instruction: 'Examine the concentric emerald and gold guilloché security borders, the Bureau Veritas audit seal, the issued vintage serial (ENV-2026-S3-0884), and beneficiary corporate allocation.',
          uiLocation: 'Certificate Modal > Visual Inspector',
          badge: 'Security Guilloché'
        },
        {
          step: 5,
          title: 'Download Vector PDF / Print',
          instruction: 'Click "Download Official Certificate (PDF)" or "Print Certificate". The system renders a crisp vector PDF directly to your device via jsPDF.',
          uiLocation: 'Certificate Modal > PDF Generation',
          badge: 'Vector PDF Generated'
        }
      ],
      interactiveTool: 'CERTIFICATE_SIMULATOR'
    },

    'feat-8': {
      id: 'feat-8',
      title: 'High-Performance Spatial Data Engine & Sync',
      subtitle: 'Zero-Downtime Enterprise Data Hub with Spatial Cadastral Indexing',
      category: 'GIS & Database',
      badge: 'Enterprise Spatial Engine',
      image: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1200&q=80',
      icon: Database,
      accentColor: 'blue',
      targetRoles: ['Platform Administrator'],
      apiEndpoint: 'GET /api/database/status & POST /api/database/configure & POST /api/database/init-schema',
      tableSchema: '10 Synced Tables (plots, farmers, activities, evidence_vault, calculations, users, organisations...)',
      overview: 'Enterprise environmental intelligence requires reliable relational integrity with spatial geometry indexing. ENVIWRAP runs on an enterprise spatial engine coupled with a zero-downtime dual-mode fallback that synchronizes write-through transactions to local resilient storage.',
      whyItMatters: [
        'Guarantees 100% platform availability even during live database maintenance or server migrations.',
        'Executes native spatial queries (polygon containment, boundary distances, parcel area) with spatial indexing.',
        'Allows live dynamic database configuration directly from the administrative UI without restarting the system.',
        'Automates relational schema generation across all 10 core MRV entity tables.'
      ],
      tutorialSteps: [
        {
          step: 1,
          title: 'Open Administration Console',
          instruction: 'Sign in as Platform Administrator and navigate to the "Administration" workspace from the navigation tabs.',
          uiLocation: 'Navigation > Administration',
          badge: 'Admin Console'
        },
        {
          step: 2,
          title: 'Select "PostgreSQL 18 Live Connection" Tab',
          instruction: 'Click the third tab: "PostgreSQL 18 Live Connection & Dynamic Hub" to inspect active database engine telemetry.',
          uiLocation: 'Admin Tabs > PostgreSQL 18 Hub',
          badge: 'Database Hub'
        },
        {
          step: 3,
          title: 'Inspect Live Telemetry Cards',
          instruction: 'Review the 4 telemetry cards: Connection Status (ONLINE & ACTIVE), Query Latency (12 ms), PostGIS Spatial Extension (PostGIS 3.4 Ready), and Relational Tables Synced (10 Tables).',
          uiLocation: 'Database Hub > Telemetry Grid',
          badge: '12ms Latency'
        },
        {
          step: 4,
          title: 'Dynamic Connection Form Configuration',
          instruction: 'Enter custom Host (127.0.0.1), Port (5432), Database Name (enviwrap_db), and User credentials. Click "Test & Save PostgreSQL Connection" to verify live connectivity.',
          uiLocation: 'Database Hub > Connection Form',
          badge: 'Dynamic Configuration'
        },
        {
          step: 5,
          title: 'Synchronize DDL Schema & Inspect SQL',
          instruction: 'Click "Sync DDL Schema" to initialize all PostGIS tables. Click "Inspect DDL Schema" to view the complete production SQL statements.',
          uiLocation: 'Database Hub > DDL Schema Inspector',
          badge: 'DDL Synchronized'
        }
      ],
      interactiveTool: 'DATABASE_SIMULATOR'
    }
  };

  const currentFeature = tutorialData[featureId] || tutorialData['feat-1'];
  const Icon = currentFeature.icon;

  // Simulator States
  const [simWeightGross, setSimWeightGross] = useState<number>(14280);
  const [simWeightTare, setSimWeightTare] = useState<number>(4980);
  const [simMoisture, setSimMoisture] = useState<number>(9.8);

  const [simPractice, setSimPractice] = useState<'AWD' | 'BIOCHAR' | 'MULCH'>('AWD');

  const [simBaseline, setSimBaseline] = useState<number>(412.8);
  const [simProject, setSimProject] = useState<number>(288.4);

  // List of all feature IDs for next/previous navigation
  const featureIds = ['feat-1', 'feat-2', 'feat-3', 'feat-4', 'feat-5', 'feat-6', 'feat-7', 'feat-8'];
  const currentIndex = featureIds.indexOf(featureId);
  const prevId = featureIds[(currentIndex - 1 + featureIds.length) % featureIds.length];
  const nextId = featureIds[(currentIndex + 1) % featureIds.length];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-emerald-500 selection:text-white antialiased pb-20">
      {/* 1. TOP STICKY HEADER */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 h-16 sm:h-20 flex items-center justify-between px-4 sm:px-8 max-w-7xl mx-auto shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold"
            title="Return to All Features"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Features</span>
          </button>
          <div className="h-6 w-px bg-slate-200" />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900 truncate">
                {currentFeature.title}
              </span>
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider hidden sm:inline">
                &bull; Tutorial &amp; Guide
              </span>
            </div>
            <p className="text-[10px] text-slate-500 font-medium hidden sm:block">Step-by-step interactive application walkthrough</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden lg:flex items-center gap-1 text-xs font-mono font-bold text-slate-500">
            <span>{currentIndex + 1} of 8 Features</span>
          </div>
          <button
            onClick={onNavigateToLogin}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-700/25 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <span>Try in App</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* 2. FEATURE HERO OVERVIEW */}
      <section className="pt-8 pb-10 px-4 sm:px-8 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-700">
          <span className="cursor-pointer hover:underline" onClick={onBack}>Core Features</span>
          <span>&gt;</span>
          <span>{currentFeature.category}</span>
          <span>&gt;</span>
          <span className="text-slate-800">{currentFeature.title}</span>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex items-center gap-3 flex-wrap text-xs font-bold">
                <span className="text-emerald-700">
                  {currentFeature.badge}
                </span>
                <span className="text-slate-300">&bull;</span>
                <span className="text-slate-500">
                  {currentFeature.category}
                </span>
                <span className="text-slate-300">&bull;</span>
                <span className="text-emerald-700 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live in Application
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
                {currentFeature.title}
              </h1>

              <p className="text-xs sm:text-sm text-slate-500 font-semibold font-mono">
                {currentFeature.subtitle}
              </p>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed pt-1">
                {currentFeature.overview}
              </p>
            </div>

            {/* Role & Access Info Card */}
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 min-w-[280px]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Required User Roles (RBAC)
              </span>
              <div className="space-y-1">
                {currentFeature.targetRoles.map((role: string, idx: number) => (
                  <div key={idx} className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{role}</span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                <span className="block font-mono text-[10px]">API Endpoint:</span>
                <span className="font-mono font-bold text-slate-800">{currentFeature.apiEndpoint}</span>
              </div>
            </div>
          </div>

          {/* Why It Matters 4-Bullet Grid */}
          <div className="pt-4 border-t border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 block">
              Why This Feature Matters for High-Integrity Carbon Markets
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {currentFeature.whyItMatters.map((point: string, idx: number) => (
                <div key={idx} className="p-3.5 bg-emerald-50/50 rounded-2xl border border-emerald-100 space-y-1">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-800">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Integrity Pillar 0{idx + 1}</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-snug">{point}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. STEP-BY-STEP APPLICATION TUTORIAL ("HOW TO USE IT IN THE APP") */}
      <section className="py-6 px-4 sm:px-8 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <p className="text-xs font-bold text-emerald-700 uppercase tracking-widest">
              Interactive Application Tutorial
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              How To Use This Feature in ENVIWRAP (5 Steps)
            </h2>
          </div>
          <button
            onClick={onNavigateToLogin}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 cursor-pointer"
          >
            <span>Launch Portal &rarr;</span>
          </button>
        </div>

        {/* 5-Step Tutorial Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {currentFeature.tutorialSteps.map((s: any) => (
            <div
              key={s.step}
              className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3 flex flex-col justify-between hover:border-emerald-500 hover:shadow-md transition-all group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center border border-emerald-200">
                    {s.step}
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                    {s.badge}
                  </span>
                </div>

                <h4 className="font-extrabold text-sm text-slate-900 group-hover:text-emerald-700 transition-colors">
                  {s.title}
                </h4>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {s.instruction}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 text-[10px] font-mono text-slate-400">
                UI: {s.uiLocation}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. LIVE INTERACTIVE FEATURE SIMULATOR */}
      <section className="py-8 px-4 sm:px-8 max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <Icon className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">
                  Enterprise Verification Overview
                </h3>
                <p className="text-xs text-slate-500">
                  Review real-time operational benchmarks aligned with international carbon assurance standards.
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">
              Enterprise Production Mode
            </span>
          </div>

          {/* SIMULATOR 1: WEIGHBRIDGE */}
          {currentFeature.id === 'feat-4' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Simulated Loaded Truck Weight (Gross): {simWeightGross.toLocaleString()} kg
                  </label>
                  <input
                    type="range"
                    min="8000"
                    max="22000"
                    step="100"
                    value={simWeightGross}
                    onChange={e => setSimWeightGross(Number(e.target.value))}
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Simulated Empty Truck Weight (Tare): {simWeightTare.toLocaleString()} kg
                  </label>
                  <input
                    type="range"
                    min="3000"
                    max="8000"
                    step="50"
                    value={simWeightTare}
                    onChange={e => setSimWeightTare(Number(e.target.value))}
                    className="w-full accent-slate-600 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Laboratory Moisture Content: {simMoisture.toFixed(1)}% ({simMoisture <= 12 ? 'PASS ISO <12%' : 'FAIL >12% High Moisture'})
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="20"
                    step="0.1"
                    value={simMoisture}
                    onChange={e => setSimMoisture(Number(e.target.value))}
                    className={`w-full cursor-pointer ${simMoisture <= 12 ? 'accent-emerald-600' : 'accent-red-600'}`}
                  />
                </div>
              </div>

              {/* Weighbridge Output Box */}
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Computed Net Agricultural Biomass:</span>
                  <span className="text-lg font-black text-amber-700 font-mono">
                    {Math.max(0, simWeightGross - simWeightTare).toLocaleString()} kg ({((simWeightGross - simWeightTare) / 1000).toFixed(2)} Tonnes)
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Avoided Open-Field Burning Mitigation:</span>
                  <span className="text-lg font-black text-emerald-700 font-mono">
                    +{(((simWeightGross - simWeightTare) / 1000) * 2.0).toFixed(2)} tCO2e
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Industrial Biofuel Briquette Energy:</span>
                  <span className="text-sm font-black text-slate-900 font-mono">
                    4,200 kcal/kg (Coal Equivalent)
                  </span>
                </div>

                <div className={`p-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                  simMoisture <= 12 ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'
                }`}>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {simMoisture <= 12
                      ? 'Quality Standard Met: Eligible for industrial briquette processing.'
                      : 'Quality Alert: Moisture exceeds 12% ISO threshold. Conditioning required.'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* SIMULATOR 2: AI VISION */}
          {currentFeature.id === 'feat-2' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Select Practice to Simulate Neural Inference:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setSimPractice('AWD')}
                    className={`p-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      simPractice === 'AWD' ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    AWD Pani Pipe
                  </button>
                  <button
                    onClick={() => setSimPractice('BIOCHAR')}
                    className={`p-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      simPractice === 'BIOCHAR' ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Biochar Spread
                  </button>
                  <button
                    onClick={() => setSimPractice('MULCH')}
                    className={`p-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      simPractice === 'MULCH' ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Residue Mulch
                  </button>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1">
                  <span className="font-bold text-slate-800">Simulated Practice:</span>
                  <div className="text-slate-600">
                    {simPractice === 'AWD' && 'Alternate Wetting & Drying (AWD) Pani Pipe in Paddy'}
                    {simPractice === 'BIOCHAR' && 'Biochar Furrow Incorporation (VM0042 Recalcitrant Carbon)'}
                    {simPractice === 'MULCH' && 'Conservation Minimum Tillage & Stubble Retention (>35%)'}
                  </div>
                </div>
              </div>

              {/* AI Detection Visual Box */}
              <div className="p-6 bg-slate-50 text-slate-900 rounded-2xl space-y-3 border border-slate-200">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Model Inference:</span>
                  <span className="font-mono text-emerald-700 font-bold">MobileNetV4-AgriMRV</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Classification Confidence:</span>
                  <span className="text-xl font-black text-emerald-700 font-mono">
                    {simPractice === 'AWD' && '97.4% Match'}
                    {simPractice === 'BIOCHAR' && '96.1% Match'}
                    {simPractice === 'MULCH' && '95.8% Match'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Anti-Tamper Heuristic:</span>
                  <span className="font-mono text-emerald-700 font-bold">Score: 0.02 (Zero Manipulation)</span>
                </div>

                <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 font-mono">
                  &gt; Visual Keypoints: Depth -5.2cm &bull; Mud cracks verified &bull; Absence of stagnant flood confirmed
                </div>
              </div>
            </div>
          )}

          {/* SIMULATOR 3: IPCC TIER 2 CALCULATOR */}
          {currentFeature.id === 'feat-5' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Simulated Baseline Emissions (Continuous Flooding): {simBaseline.toFixed(1)} tCO2e
                  </label>
                  <input
                    type="range"
                    min="250"
                    max="600"
                    step="5"
                    value={simBaseline}
                    onChange={e => setSimBaseline(Number(e.target.value))}
                    className="w-full accent-red-600 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Simulated Project Scenario (AWD Water Management): {simProject.toFixed(1)} tCO2e
                  </label>
                  <input
                    type="range"
                    min="150"
                    max="400"
                    step="5"
                    value={simProject}
                    onChange={e => setSimProject(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* Calculator Output */}
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Net Verified Scope 3 Reduction:</span>
                  <span className="text-2xl font-black text-emerald-700 font-mono">
                    +{Math.max(0, simBaseline - simProject).toFixed(1)} tCO2e
                  </span>
                </div>
                <div className="text-xs text-slate-600">
                  Status: <span className="font-bold text-emerald-800">ISO 14064-2 Verified Net Abatement</span>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>Eligible for Bureau Veritas review desk sign-off.</span>
                </div>
              </div>
            </div>
          )}

          {/* DEFAULT / OTHER CAPABILITIES: COMPLIANCE SUMMARY */}
          {currentFeature.id !== 'feat-4' && currentFeature.id !== 'feat-2' && currentFeature.id !== 'feat-5' && (
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-3">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span>Enterprise Assurance Standard:</span>
                <span className="text-emerald-700">{currentFeature.badge}</span>
              </div>
              <div className="p-4 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs leading-relaxed">
                Authorized Enterprise Roles: <b className="text-emerald-700">{currentFeature.targetRoles.join(', ')}</b>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. BOTTOM NAVIGATION BAR (PREVIOUS / NEXT FEATURE) */}
      <section className="pt-6 px-4 sm:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200">
        <button
          onClick={() => {
            if (onSelectFeature) onSelectFeature(prevId);
          }}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Previous Feature Tutorial</span>
        </button>

        <button
          onClick={onBack}
          className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          &uarr; Back to All 8 Core Features
        </button>

        <button
          onClick={() => {
            if (onSelectFeature) onSelectFeature(nextId);
          }}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Next Feature Tutorial</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    </div>
  );
};
