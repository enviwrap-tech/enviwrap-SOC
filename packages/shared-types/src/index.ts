export type UserRole =
  | 'PLATFORM_ADMIN'
  | 'SUPER_ADMIN'
  | 'ENVIWRAP_ADMIN'
  | 'PROGRAMME_MGR'
  | 'CORPORATE_CUSTOMER'
  | 'CORPORATE_USER'
  | 'FIELD_OFFICER'
  | 'PARTNER_MGR'
  | 'FPO_MANAGER'
  | 'FIELD_MGR'
  | 'TECHNICAL_ANALYST'
  | 'MRV_ANALYST'
  | 'LABORATORY_USER'
  | 'SOIL_SPECIALIST'
  | 'DAIRY_OPERATOR'
  | 'BIOMASS_OPERATOR'
  | 'AUDITOR'
  | 'REVIEWER'
  | 'FARMER';

export interface Permission {
  id: string;
  code: string;
  name: string;
  module: string;
  description: string;
}

export interface AuditEvent {
  id: string;
  userId: string;
  userEmail: string;
  userRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  organisationId: string;
  details?: Record<string, any>;
  timestamp: string;
  ipAddress?: string;
}

export interface ProgrammeAssignment {
  id: string;
  programmeId: string;
  userId: string;
  role: string;
  assignedAt: string;
  status: 'ACTIVE' | 'REVOKED';
}

export interface AuditReport {
  id: string;
  reportNumber: string;
  title: string;
  programmeId: string;
  reportingPeriod: string;
  generatedBy: string;
  generatedAt: string;
  netReductionTco2e: number;
  status: 'DRAFT' | 'VERIFIED' | 'PUBLISHED';
  fileUrl: string;
  fileSizeKb: number;
}

export type WorkspaceType = 'OPERATIONS' | 'FIELD' | 'REVIEW' | 'CORPORATE';

export interface User {
  id: string;
  orgId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface Organisation {
  id: string;
  name: string;
  type: 'AGRIBUSINESS' | 'FPO' | 'BUYER' | 'LAB' | 'OPERATOR';
  status: 'ACTIVE' | 'INACTIVE';
  address?: string;
  createdAt: string;
}

export type ProgrammeVertical = 'SCOPE_3' | 'SOC' | 'DAIRY' | 'BIOMASS';

export interface Programme {
  id: string;
  orgId: string;
  name: string;
  vertical: ProgrammeVertical;
  startDate: string;
  endDate?: string;
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
  targetMetric: string;
  targetValue: number;
  currentValue: number;
  enrolledFarmersCount: number;
  enrolledAreaHa: number;
  createdAt: string;
}

export interface Farmer {
  id: string;
  orgId: string;
  farmerCode: string;
  fullName: string;
  phone: string;
  village: string;
  district: string;
  state: string;
  consentRecorded: boolean;
  activeProgrammes: string[];
  createdAt: string;
}

export interface Farm {
  id: string;
  farmerId: string;
  name: string;
  totalAreaHa: number;
  plotsCount: number;
}

export interface GeoJsonPolygon {
  type: 'Polygon';
  coordinates: number[][][]; // [ [ [lng, lat], ... ] ]
}

export interface CadastralLandDetails {
  pattaNumber: string; // e.g. "Patta No. 1428" (பட்டா எண்)
  surveyNumber: string; // e.g. "Survey No. 184/1A" (புல எண் / உட்பிரிவு எண்)
  district: string; // e.g. "Coimbatore" (கோயம்புத்தூர்)
  taluk: string; // e.g. "Annur Taluk" (அன்னூர் வட்டம்)
  revenueVillage: string; // e.g. "Annur" / "Pasur" / "Kariampalayam" / "Pogalur" (வருவாய் கிராமம்)
  wardNumber?: string; // e.g. "Ward 08"
  blockNumber?: string; // e.g. "Block 04"
  panchayatOrMunicipality: string; // e.g. "Annur Town Panchayat / Union"
  assemblyConstituency: string; // e.g. "No. 112 - Avanashi (SC) / Mettupalayam"
  parliamentaryConstituency: string; // e.g. "Nilgiris (SC) / Coimbatore"
  subRegistrarOffice: string; // e.g. "Annur SRO"
  addressText: string; // e.g. "SF No 184/1A, Karumathampatti Road, Annur, Coimbatore - 641653"
  landmark?: string; // e.g. "Near Annur Manniswarar Temple / Kariampalayam Junction"
}

export interface Plot {
  id: string;
  farmId: string;
  farmerId: string;
  farmerName: string;
  plotCode: string;
  areaHa: number;
  excludedAreaHa?: number;
  excludedAreaType?: string;
  netEligibleAreaHa?: number;
  overlapDetected?: boolean;
  gpsAccuracyMeters?: number;
  cropSeason?: string;
  currentCrop?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING_REVIEW';
  boundary: GeoJsonPolygon;
  assignedOfficerId?: string;
  cadastral?: CadastralLandDetails;
}

export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUESTED';

export interface EvidenceFile {
  id: string;
  orgId: string;
  uploaderId: string;
  fileName: string;
  fileUrl: string;
  fileHash: string;
  mimeType: string;
  latitude?: number;
  longitude?: number;
  capturedAt?: string;
  createdAt: string;
  plotId?: string;
  plotCode?: string;
  geofenceStatus?: 'VERIFIED_INSIDE' | 'NEAR_BOUNDARY' | 'FLAGGED_OUTSIDE';
  geofenceDistanceMeters?: number;
  aiPracticeDetected?: string;
  aiConfidencePct?: number;
  aiTamperScore?: number;
  cameraModel?: string;
  altitudeMeters?: number;
  compassHeading?: number;
}

export type ActivityType =
  | 'FERTILISER'
  | 'TILLAGE'
  | 'COVER_CROP'
  | 'IRRIGATION'
  | 'RESIDUE';

export interface ActivityRecord {
  id: string;
  plotId: string;
  cropSeasonId: string;
  activityType: ActivityType;
  date: string;
  quantity: number;
  unit: string;
  details: Record<string, any>;
  evidenceFiles: EvidenceFile[];
  reviewStatus: ReviewStatus;
}

export interface SatelliteObservation {
  id: string;
  plotId: string;
  acquisitionDate: string;
  provider: 'SENTINEL_2' | 'LANDSAT';
  cloudCoveragePct: number;
  meanNdvi: number;
  meanNdmi: number;
  validPixelRatio: number;
  thumbnailUrl?: string;
}

export interface CalculationRun {
  id: string;
  programmeId: string;
  reportingPeriod: string;
  methodologyVersion: string;
  factorSource: string;
  baselineTotalTco2e: number;
  projectTotalTco2e: number;
  netReductionTco2e: number;
  status: 'DRAFT' | 'CALCULATED' | 'VERIFIED';
  executedBy: string;
  executedAt: string;
}

// Soil Organic Carbon
export interface SocSample {
  id: string;
  projectId: string;
  plotId: string;
  sampleCode: string;
  collectorName: string;
  latitude: number;
  longitude: number;
  depthStartCm: number;
  depthEndCm: number;
  collectedAt: string;
  status: 'COLLECTED' | 'IN_TRANSIT' | 'AT_LAB' | 'ANALYZED';
  labResult?: {
    socPercentage: number;
    bulkDensityGcm3: number;
    labName: string;
    verifiedAt: string;
  };
}

// Dairy & Biogas
export interface BiogasDigester {
  id: string;
  dairyFarmId: string;
  facilityName: string;
  modelType: 'FIXED_DOME' | 'FLOATING_DRUM' | 'FLEXI_BIOGAS';
  capacityM3: number;
  commissioningDate: string;
  status: 'OPERATIONAL' | 'MAINTENANCE' | 'OFFLINE';
  dailyGasProductionAvgM3: number;
  currentMethanePct: number;
}

// Biomass Supply Chain
export type FeedstockType = 'PADDY_STRAW' | 'SUGARCANE_BAGASSE' | 'COCONUT_SHELL' | 'COTTON_STALK';

export interface BiomassBatch {
  id: string;
  batchNumber: string;
  supplierName: string;
  feedstockType: FeedstockType;
  grossWeightKg: number;
  tareWeightKg: number;
  netWeightKg: number;
  moisturePct: number;
  ashPct: number;
  collectionDate: string;
  status: 'COLLECTED' | 'TESTED' | 'DISPATCHED' | 'DELIVERED';
  buyerName?: string;
  avoidedBurningTco2e?: number;
}

// ---------------------------------------------------------------------------
// Agricultural Remote Sensing 14 Indices (Sentinel-2 / Landsat Multispectral)
// ---------------------------------------------------------------------------

export interface MultispectralBands {
  blue: number; // Band 2 (490 nm)
  green: number; // Band 3 (560 nm)
  red: number; // Band 4 (665 nm)
  redEdge1: number; // Band 5 (705 nm) - RE1
  redEdge2: number; // Band 6 (740 nm) - RE2
  redEdge3: number; // Band 7 (783 nm) - RE3
  nir: number; // Band 8 (842 nm) - NIR
  redEdge4: number; // Band 8A (865 nm) - Narrow NIR
  swir1: number; // Band 11 (1610 nm) - SWIR1
  swir2: number; // Band 12 (2190 nm) - SWIR2
  canopyTempC?: number; // Canopy temperature Tc (°C)
  tempWetC?: number; // Wet reference temp (°C)
  tempDryC?: number; // Dry reference temp (°C)
  vci?: number; // Vegetation Condition Index (0-1)
  tci?: number; // Temperature Condition Index (0-1)
}

export interface RemoteSensingIndexResult {
  code: string;
  name: string;
  formula: string;
  value: number;
  status: 'OPTIMAL' | 'MODERATE' | 'STRESSED' | 'CRITICAL';
  unit?: string;
  category: 'VEGETATION' | 'CHLOROPHYLL' | 'MOISTURE_WATER' | 'DROUGHT_HEALTH';
  application: string;
  interpretation: string;
}

export interface AllRemoteSensingIndices {
  ndvi: RemoteSensingIndexResult;
  evi: RemoteSensingIndexResult;
  savi: RemoteSensingIndexResult;
  msavi: RemoteSensingIndexResult;
  gndvi: RemoteSensingIndexResult;
  ndre: RemoteSensingIndexResult;
  ciGreen: RemoteSensingIndexResult;
  ciRedEdge: RemoteSensingIndexResult;
  mtci: RemoteSensingIndexResult;
  mcari: RemoteSensingIndexResult;
  ndmi: RemoteSensingIndexResult;
  msi: RemoteSensingIndexResult;
  cwsi: RemoteSensingIndexResult;
  vhi: RemoteSensingIndexResult;
}

// ---------------------------------------------------------------------------
// Manual Ground-Truth Land Test Report (Soil, Water/Irrigation, Crop/Yield)
// ---------------------------------------------------------------------------

export interface SoilTestRecord {
  nitrogenKgHa: number; // N (kg/ha) e.g. 210
  phosphorusKgHa: number; // P (kg/ha) e.g. 28
  potassiumKgHa: number; // K (kg/ha) e.g. 185
  ph: number; // 0-14, e.g. 7.2
  electricalConductivityDsM: number; // EC (dS/m), e.g. 0.38
  organicCarbonPct: number; // SOC %, e.g. 0.58%
  bulkDensityGcm3: number; // Bulk Density (g/cm³), e.g. 1.25
  soilMoisturePct: number; // Moisture %, e.g. 18.5%
  soilTexture: 'BLACK_COTTON' | 'RED_LOAM' | 'CLAY_LOAM' | 'SANDY_LOAM' | 'ALLUVIAL';
  samplingDepthCm: number; // e.g. 15 or 30 cm
}

export interface WaterIrrigationRecord {
  source: 'BOREWELL' | 'CANAL' | 'OPEN_WELL' | 'FARM_POND' | 'RAINFED';
  method: 'DRIP' | 'SPRINKLER' | 'ALTERNATE_WETTING_DRYING' | 'FLOOD' | 'FURROW';
  frequencyDays: number; // e.g. every 4 days
  waterPh: number; // e.g. 7.5
  salinityPpm: number; // TDS in ppm, e.g. 420
  waterTableDepthM: number; // e.g. 24.5 meters
  flowRateM3Hr: number; // e.g. 10.5 m³/hr
  lastIrrigatedDate: string; // ISO date
}

export interface CropYieldRecord {
  cropName: string; // e.g. 'Cotton', 'Maize', 'Paddy Rice'
  variety: string; // e.g. 'RCH-659 Bt Cotton'
  sowingDate: string;
  growthStage: 'GERMINATION' | 'VEGETATIVE' | 'FLOWERING_BOLL' | 'GRAIN_FILLING' | 'MATURITY' | 'HARVEST_READY';
  historicalYieldQtlAcre: number; // e.g. 10.5
  expectedYieldQtlAcre: number; // e.g. 12.0
  fertilizerAppliedNotes: string; // e.g. 'Urea 60kg + DAP 40kg top dressed'
  observedPestPressure: 'NONE' | 'LOW' | 'MODERATE' | 'HIGH';
}

export interface LandTestReport {
  id: string;
  plotId: string;
  plotCode: string;
  farmerId: string;
  farmerName: string;
  testDate: string;
  labOrOfficerName: string;
  soil: SoilTestRecord;
  waterIrrigation: WaterIrrigationRecord;
  cropYield: CropYieldRecord;
  fieldNotes?: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Ground-Truth vs Satellite Comparison & AI Agronomic Advisory
// ---------------------------------------------------------------------------

export interface ParameterComparison {
  parameter: string;
  groundValue: string;
  groundStatus: 'GOOD' | 'MODERATE' | 'DEFICIENT' | 'CRITICAL';
  satelliteIndicator: string;
  satelliteValue: string;
  satelliteStatus: 'GOOD' | 'MODERATE' | 'DEFICIENT' | 'CRITICAL';
  agreementScorePct: number;
  varianceNote: string;
}

export interface GroundVsSatelliteComparison {
  id: string;
  plotId: string;
  plotCode: string;
  farmerId: string;
  farmerName: string;
  evaluationDate: string;
  overallAgreementPct: number;
  healthStatus: 'OPTIMAL' | 'MILD_DEFICIT' | 'CHLOROSIS_STRESS' | 'DROUGHT_RISK';
  parameters: ParameterComparison[];
  discrepancies: string[];
}

export interface AiAgronomicAdvisory {
  id: string;
  plotId: string;
  farmerId: string;
  generatedAt: string;
  aiModelName: string; // 'ENVI-AgriFusion-v2.4'
  modelConfidencePct: number;
  primaryDiagnosis: string;
  stressLevel: 'NONE' | 'LOW' | 'MEDIUM' | 'SEVERE';
  soilHealthRecommendations: string[];
  irrigationSuggestions: string[];
  fertilizerPrescriptions: string[];
  yieldProjection: {
    predictedYieldQtlAcre: number;
    varianceVsHistoricalPct: number;
    limitingFactors: string[];
  };
  carbonCreditImpact: {
    potentialAdditionalityTco2e: number;
    suggestedPractices: string[];
  };
}

export * from './remoteSensingCalculations.js';
export * from './tnPattaChittaData.js';
export * from './vegetationZoning.js';


