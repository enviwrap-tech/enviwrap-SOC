import fs from 'fs';
import path from 'path';
import { schedulePostgresSync } from './postgresDb.js';
import {
  User,
  Organisation,
  Programme,
  Farmer,
  Farm,
  Plot,
  ActivityRecord,
  SatelliteObservation,
  CalculationRun,
  SocSample,
  BiogasDigester,
  BiomassBatch,
  ReviewStatus,
  Permission,
  AuditEvent,
  ProgrammeAssignment,
  AuditReport,
  EvidenceFile,
  LandTestReport,
  GroundVsSatelliteComparison,
  AiAgronomicAdvisory,
  MultispectralBands,
  calculateAllRemoteSensingIndices,
  compareGroundVsSatellite,
  generateAiAgronomicAdvisory
} from '@enviwrap/shared-types';

function getDbFilePath(): string {
  if (process.env.VERCEL) {
    const tmpPath = '/tmp/enviwrap-enterprise.db.json';
    if (!fs.existsSync(tmpPath)) {
      const seedCandidates = [
        path.resolve(process.cwd(), 'database/enviwrap-enterprise.db.json'),
        path.resolve(__dirname, '../../../../database/enviwrap-enterprise.db.json')
      ];
      for (const seed of seedCandidates) {
        if (fs.existsSync(seed)) {
          try {
            fs.copyFileSync(seed, tmpPath);
            return tmpPath;
          } catch {
            return seed;
          }
        }
      }
    }
    return tmpPath;
  }

  const candidates = [
    path.resolve(process.cwd(), 'database/enviwrap-enterprise.db.json'),
    path.resolve(process.cwd(), '../database/enviwrap-enterprise.db.json'),
    path.resolve(process.cwd(), '../../database/enviwrap-enterprise.db.json'),
    path.resolve(__dirname, '../../../database/enviwrap-enterprise.db.json'),
    path.resolve(__dirname, '../../../../database/enviwrap-enterprise.db.json')
  ];
  for (const c of candidates) {
    const dir = path.dirname(c);
    if (fs.existsSync(dir)) {
      return c;
    }
  }
  return path.resolve(process.cwd(), 'enviwrap-enterprise.db.json');
}

export class DatabaseStore {
  private dbPath: string;

  organisations: Organisation[] = [];
  users: User[] = [];
  programmes: Programme[] = [];
  farmers: Farmer[] = [];
  farms: Farm[] = [];
  plots: Plot[] = [];
  activities: ActivityRecord[] = [];
  satelliteObservations: SatelliteObservation[] = [];
  calculationRuns: CalculationRun[] = [];
  socSamples: SocSample[] = [];
  biogasDigesters: BiogasDigester[] = [];
  biomassBatches: BiomassBatch[] = [];
  permissions: Permission[] = [];
  auditEvents: AuditEvent[] = [];
  auditReports: AuditReport[] = [];
  programmeAssignments: ProgrammeAssignment[] = [];
  evidenceFiles: EvidenceFile[] = [];
  landTestReports: LandTestReport[] = [];
  groundVsSatelliteComparisons: GroundVsSatelliteComparison[] = [];
  aiAgronomicAdvisories: AiAgronomicAdvisory[] = [];
  userCredentials: Record<string, string> = {};

  constructor() {
    this.dbPath = getDbFilePath();
    this.loadOrSeed();
  }

  public persist() {
    try {
      const data = {
        organisations: this.organisations,
        users: this.users,
        programmes: this.programmes,
        farmers: this.farmers,
        farms: this.farms,
        plots: this.plots,
        activities: this.activities,
        satelliteObservations: this.satelliteObservations,
        calculationRuns: this.calculationRuns,
        socSamples: this.socSamples,
        biogasDigesters: this.biogasDigesters,
        biomassBatches: this.biomassBatches,
        permissions: this.permissions,
        auditEvents: this.auditEvents,
        auditReports: this.auditReports,
        programmeAssignments: this.programmeAssignments,
        evidenceFiles: this.evidenceFiles,
        landTestReports: this.landTestReports,
        groundVsSatelliteComparisons: this.groundVsSatelliteComparisons,
        aiAgronomicAdvisories: this.aiAgronomicAdvisories,
        userCredentials: this.userCredentials
      };
      fs.writeFileSync(this.dbPath, JSON.stringify(data, null, 2), 'utf-8');
      schedulePostgresSync();
    } catch (err) {
      console.warn('Database disk persistence error (falling back to memory):', err);
    }
  }

  public logAuditEvent(params: {
    userId: string;
    userEmail: string;
    userRole: any;
    action: string;
    entityType: string;
    entityId: string;
    organisationId: string;
    details?: Record<string, any>;
    ipAddress?: string;
  }) {
    const event: AuditEvent = {
      id: `evt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      ...params
    };
    this.auditEvents.unshift(event);
    this.persist();
    return event;
  }

  private loadOrSeed() {
    if (fs.existsSync(this.dbPath)) {
      try {
        const raw = fs.readFileSync(this.dbPath, 'utf-8');
        const parsed = JSON.parse(raw);
        this.organisations = parsed.organisations || [];
        this.users = parsed.users || [];
        this.programmes = parsed.programmes || [];
        this.farmers = parsed.farmers || [];
        this.farms = parsed.farms || [];
        this.plots = parsed.plots || [];
        this.activities = parsed.activities || [];
        this.satelliteObservations = parsed.satelliteObservations || [];
        this.calculationRuns = parsed.calculationRuns || [];
        this.socSamples = parsed.socSamples || [];
        this.biogasDigesters = parsed.biogasDigesters || [];
        this.biomassBatches = parsed.biomassBatches || [];
        this.permissions = parsed.permissions || [];
        this.auditEvents = parsed.auditEvents || [];
        this.auditReports = parsed.auditReports || [];
        this.programmeAssignments = parsed.programmeAssignments || [];
        this.evidenceFiles = parsed.evidenceFiles || [];
        this.landTestReports = parsed.landTestReports || [];
        this.groundVsSatelliteComparisons = parsed.groundVsSatelliteComparisons || [];
        this.aiAgronomicAdvisories = parsed.aiAgronomicAdvisories || [];
        this.userCredentials = parsed.userCredentials || {};

        if (this.landTestReports.length === 0) {
          this.seedLandReportsAndComparisons();
        }

        const hasOutdatedCoordinates = this.plots.some(p => {
          const ring = p.boundary?.coordinates?.[0];
          if (!ring || ring.length < 3) return true;
          const lats = ring.map(c => c[1]);
          const latSpan = Math.max(...lats) - Math.min(...lats);
          // Re-calibrate oversized legacy boxes (> ~275m span for <3 Ha plots)
          return p.plotCode?.includes('KIN') || ring[0][0] < 77.0 || !p.cadastral || (latSpan > 0.0024 && p.areaHa < 3);
        });
        if (hasOutdatedCoordinates || this.plots.length === 0) {
          this.seedAnnurPlots();
          this.persist();
        }

        if (this.users.length > 0) {
          return;
        }
      } catch (err) {
        console.warn('Could not read existing database file, seeding defaults:', err);
      }
    }

    this.seedDefaults();
    this.persist();
  }

  private seedAnnurPlots() {
    this.plots = [
      {
        id: 'plot-001',
        farmId: 'farm-001',
        farmerId: 'frm-001',
        farmerName: 'Ramasamy Gounder',
        plotCode: 'PLT-CBE-ANR-01',
        areaHa: 1.45,
        cropSeason: '2026 Kharif',
        currentCrop: 'Cotton (MCU-5)',
        status: 'ACTIVE',
        boundary: {
          type: 'Polygon',
          coordinates: [
            [
              [77.1410, 11.2380],
              [77.1411, 11.2391],
              [77.1422, 11.2390],
              [77.1421, 11.2379],
              [77.1410, 11.2380]
            ]
          ]
        },
        cadastral: {
          pattaNumber: '1428',
          surveyNumber: 'SF No. 184/1A',
          district: 'Coimbatore',
          taluk: 'Annur Taluk',
          revenueVillage: 'Annur',
          wardNumber: 'Ward 08',
          blockNumber: 'Block 04',
          panchayatOrMunicipality: 'Annur Town Panchayat',
          assemblyConstituency: 'No. 112 - Avanashi (SC)',
          parliamentaryConstituency: 'Nilgiris (SC) / Coimbatore',
          subRegistrarOffice: 'Annur SRO',
          addressText: 'SF No 184/1A, Karumathampatti Road, Annur, Coimbatore - 641653',
          landmark: 'Near Annur Manniswarar Temple & Kariampalayam Junction'
        }
      },
      {
        id: 'plot-002',
        farmId: 'farm-001',
        farmerId: 'frm-001',
        farmerName: 'Ramasamy Gounder',
        plotCode: 'PLT-CBE-ANR-02',
        areaHa: 1.35,
        cropSeason: '2026 Kharif',
        currentCrop: 'Hybrid Maize',
        status: 'ACTIVE',
        boundary: {
          type: 'Polygon',
          coordinates: [
            [
              [77.1220, 11.2485],
              [77.1221, 11.2495],
              [77.1232, 11.2494],
              [77.1231, 11.2484],
              [77.1220, 11.2485]
            ]
          ]
        },
        cadastral: {
          pattaNumber: '856',
          surveyNumber: 'SF No. 92/3B',
          district: 'Coimbatore',
          taluk: 'Annur Taluk',
          revenueVillage: 'Kariampalayam',
          wardNumber: 'Ward 03',
          blockNumber: 'Block 02',
          panchayatOrMunicipality: 'Kariampalayam Village Panchayat, Annur Union',
          assemblyConstituency: 'No. 112 - Avanashi (SC)',
          parliamentaryConstituency: 'Nilgiris (SC) / Coimbatore',
          subRegistrarOffice: 'Annur SRO',
          addressText: 'Kariampalayam Pirivu, Annur, Coimbatore - 641653',
          landmark: 'Opposite Kariampalayam Milk Cooperative'
        }
      },
      {
        id: 'plot-003',
        farmId: 'farm-002',
        farmerId: 'frm-002',
        farmerName: 'Marimuthu Selvaraj',
        plotCode: 'PLT-CBE-ANR-03',
        areaHa: 1.70,
        cropSeason: '2026 Kharif',
        currentCrop: 'Paddy (CO-51)',
        status: 'ACTIVE',
        boundary: {
          type: 'Polygon',
          coordinates: [
            [
              [77.1510, 11.2170],
              [77.1511, 11.2182],
              [77.1523, 11.2181],
              [77.1522, 11.2169],
              [77.1510, 11.2170]
            ]
          ]
        },
        cadastral: {
          pattaNumber: '2190',
          surveyNumber: 'SF No. 312/1',
          district: 'Coimbatore',
          taluk: 'Annur Taluk',
          revenueVillage: 'Pasur',
          wardNumber: 'Ward 05',
          blockNumber: 'Block 01',
          panchayatOrMunicipality: 'Pasur Village Panchayat, Annur Union',
          assemblyConstituency: 'No. 110 - Mettupalayam',
          parliamentaryConstituency: 'Nilgiris (SC) / Coimbatore',
          subRegistrarOffice: 'Annur SRO',
          addressText: 'Pasur Canal Road, Annur Taluk, Coimbatore - 641653',
          landmark: 'Near Pasur Primary School'
        }
      }
    ];
  }

  private seedDefaults() {
    this.organisations = [
      {
        id: 'org-kovai-fpo',
        name: 'Kovai Agro Producers FPO',
        type: 'FPO',
        status: 'ACTIVE',
        address: 'Pollachi Road, Coimbatore, Tamil Nadu',
        createdAt: '2026-01-10T00:00:00Z'
      },
      {
        id: 'org-kongu-bio',
        name: 'Kongu Green Biofuels Ltd',
        type: 'BUYER',
        status: 'ACTIVE',
        address: 'SIPCOT Industrial Park, Perundurai, Erode',
        createdAt: '2026-01-15T00:00:00Z'
      },
      {
        id: 'org-heritage-foods',
        name: 'Auro Agricultural Exports',
        type: 'AGRIBUSINESS',
        status: 'ACTIVE',
        address: 'Avinashi Road, Coimbatore',
        createdAt: '2026-02-01T00:00:00Z'
      },
      {
        id: 'org-icar-tnau',
        name: 'ICAR-TNAU Central Testing Laboratory',
        type: 'LAB',
        status: 'ACTIVE',
        address: 'Tamil Nadu Agricultural University, Lawley Road, Coimbatore',
        createdAt: '2026-01-05T00:00:00Z'
      }
    ];

    // Seed all 10 Roles from Page 4 of PDF
    this.users = [
      {
        id: 'usr-admin',
        orgId: 'org-heritage-foods',
        email: 'admin@enviwrap.com',
        firstName: 'Platform',
        lastName: 'Admin',
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        createdAt: '2026-01-01T00:00:00Z'
      },
      {
        id: 'usr-prog-mgr',
        orgId: 'org-heritage-foods',
        email: 'manager@enviwrap.com',
        firstName: 'Karthik',
        lastName: 'Subramanian',
        role: 'PROGRAMME_MGR',
        status: 'ACTIVE',
        createdAt: '2026-01-15T00:00:00Z'
      },
      {
        id: 'usr-corporate',
        orgId: 'org-heritage-foods',
        email: 'corporate@buyer.com',
        firstName: 'Meera',
        lastName: 'Venkatesh',
        role: 'CORPORATE_CUSTOMER',
        status: 'ACTIVE',
        createdAt: '2026-02-20T00:00:00Z'
      },
      {
        id: 'usr-field-officer',
        orgId: 'org-kovai-fpo',
        email: 'field@enviwrap.com',
        firstName: 'Saravanan',
        lastName: 'Palanisamy',
        role: 'FIELD_OFFICER',
        status: 'ACTIVE',
        createdAt: '2026-02-01T00:00:00Z'
      },
      {
        id: 'usr-partner-mgr',
        orgId: 'org-kovai-fpo',
        email: 'partner@kovai-fpo.com',
        firstName: 'Vignesh',
        lastName: 'Shanmugam',
        role: 'PARTNER_MGR',
        status: 'ACTIVE',
        createdAt: '2026-02-03T00:00:00Z'
      },
      {
        id: 'usr-mrv-analyst',
        orgId: 'org-heritage-foods',
        email: 'analyst@enviwrap.com',
        firstName: 'Divya',
        lastName: 'Natarajan',
        role: 'TECHNICAL_ANALYST',
        status: 'ACTIVE',
        createdAt: '2026-02-05T00:00:00Z'
      },
      {
        id: 'usr-lab-user',
        orgId: 'org-icar-tnau',
        email: 'lab@tnau.ac.in',
        firstName: 'Dr. Anand',
        lastName: 'Kumar',
        role: 'LABORATORY_USER',
        status: 'ACTIVE',
        createdAt: '2026-02-10T00:00:00Z'
      },
      {
        id: 'usr-auditor',
        orgId: 'org-heritage-foods',
        email: 'auditor@bureau-veritas.com',
        firstName: 'Siddharth',
        lastName: 'Iyer',
        role: 'AUDITOR',
        status: 'ACTIVE',
        createdAt: '2026-02-18T00:00:00Z'
      },
      {
        id: 'usr-dairy-op',
        orgId: 'org-kovai-fpo',
        email: 'dairy@enviwrap.com',
        firstName: 'Murugesan',
        lastName: 'K',
        role: 'DAIRY_OPERATOR',
        status: 'ACTIVE',
        createdAt: '2026-02-12T00:00:00Z'
      },
      {
        id: 'usr-biomass-op',
        orgId: 'org-kongu-bio',
        email: 'biomass@enviwrap.com',
        firstName: 'Rajesh',
        lastName: 'V',
        role: 'BIOMASS_OPERATOR',
        status: 'ACTIVE',
        createdAt: '2026-02-15T00:00:00Z'
      },
      {
        id: 'usr-farmer',
        orgId: 'org-kovai-fpo',
        email: 'farmer@kovai-fpo.com',
        firstName: 'Ramasamy',
        lastName: 'Gounder',
        role: 'FARMER',
        status: 'ACTIVE',
        createdAt: '2026-02-25T00:00:00Z'
      },
      {
        id: 'usr-farmer-muthusamy',
        orgId: 'org-kovai-fpo',
        email: 'muthusamy@enviwrap.com',
        firstName: 'Muthusamy',
        lastName: 'K.',
        role: 'FARMER',
        status: 'ACTIVE',
        createdAt: '2026-03-01T00:00:00Z'
      },
      {
        id: 'usr-farmer-selvan',
        orgId: 'org-kovai-fpo',
        email: 'selvan@enviwrap.com',
        firstName: 'Selvan',
        lastName: 'R.',
        role: 'FARMER',
        status: 'ACTIVE',
        createdAt: '2026-03-02T00:00:00Z'
      },
      // Extended Enterprise Aliases (Matching Official Credentials Directory & PDF)
      {
        id: 'usr-prog-mgr-alias',
        orgId: 'org-heritage-foods',
        email: 'programme.mgr@enviwrap.com',
        firstName: 'Ananya',
        lastName: 'Sharma',
        role: 'PROGRAMME_MGR',
        status: 'ACTIVE',
        createdAt: '2026-01-15T00:00:00Z'
      },
      {
        id: 'usr-corporate-alias',
        orgId: 'org-heritage-foods',
        email: 'vikram@itclimited.com',
        firstName: 'Vikramaditya',
        lastName: 'Mehta',
        role: 'CORPORATE_CUSTOMER',
        status: 'ACTIVE',
        createdAt: '2026-02-20T00:00:00Z'
      },
      {
        id: 'usr-field-officer-alias',
        orgId: 'org-kovai-fpo',
        email: 'saravanan.field@enviwrap.com',
        firstName: 'Saravanan',
        lastName: 'P',
        role: 'FIELD_OFFICER',
        status: 'ACTIVE',
        createdAt: '2026-02-01T00:00:00Z'
      },
      {
        id: 'usr-partner-mgr-alias',
        orgId: 'org-kovai-fpo',
        email: 'karthik@kovaiagro.org',
        firstName: 'Karthik',
        lastName: 'Selvam',
        role: 'PARTNER_MGR',
        status: 'ACTIVE',
        createdAt: '2026-02-03T00:00:00Z'
      },
      {
        id: 'usr-mrv-analyst-alias',
        orgId: 'org-heritage-foods',
        email: 'priya.mrv@enviwrap.com',
        firstName: 'Priya',
        lastName: 'Chandran',
        role: 'TECHNICAL_ANALYST',
        status: 'ACTIVE',
        createdAt: '2026-02-05T00:00:00Z'
      },
      {
        id: 'usr-lab-user-alias',
        orgId: 'org-icar-tnau',
        email: 'senthil.lab@tnau.ac.in',
        firstName: 'Dr. M. Senthil',
        lastName: 'Kumar',
        role: 'LABORATORY_USER',
        status: 'ACTIVE',
        createdAt: '2026-02-10T00:00:00Z'
      },
      {
        id: 'usr-auditor-alias',
        orgId: 'org-heritage-foods',
        email: 'ravichandran@bureauveritas.com',
        firstName: 'Dr. K.',
        lastName: 'Ravichandran',
        role: 'AUDITOR',
        status: 'ACTIVE',
        createdAt: '2026-02-18T00:00:00Z'
      },
      {
        id: 'usr-biomass-op-alias',
        orgId: 'org-kongu-bio',
        email: 'rajesh@kongubiofuels.com',
        firstName: 'Rajesh',
        lastName: 'V',
        role: 'BIOMASS_OPERATOR',
        status: 'ACTIVE',
        createdAt: '2026-02-15T00:00:00Z'
      },
      {
        id: 'usr-farmer-annur-alias',
        orgId: 'org-kovai-fpo',
        email: 'farmer.annur@enviwrap.com',
        firstName: 'Ramasamy',
        lastName: 'Gounder',
        role: 'FARMER',
        status: 'ACTIVE',
        createdAt: '2026-02-25T00:00:00Z'
      },
      {
        id: 'usr-farmer-sulur-alias',
        orgId: 'org-kovai-fpo',
        email: 'farmer.sulur@enviwrap.com',
        firstName: 'Muthusamy',
        lastName: 'K.',
        role: 'FARMER',
        status: 'ACTIVE',
        createdAt: '2026-03-01T00:00:00Z'
      },
      {
        id: 'usr-farmer-pollachi-alias',
        orgId: 'org-kovai-fpo',
        email: 'farmer.pollachi@enviwrap.com',
        firstName: 'Vellingiri',
        lastName: 'S.',
        role: 'FARMER',
        status: 'ACTIVE',
        createdAt: '2026-03-02T00:00:00Z'
      }
    ];

    // Atomic Permissions from Page 3 of PDF
    this.permissions = [
      { id: 'perm-1', code: 'farmer.view', name: 'View Farmer Records', module: 'farmers', description: 'Read enrolled farmers' },
      { id: 'perm-2', code: 'farmer.create', name: 'Create Farmer', module: 'farmers', description: 'Register new farmer and consent' },
      { id: 'perm-3', code: 'plot.create', name: 'Create Plot Boundary', module: 'plots', description: 'Draw and digitize plot polygon' },
      { id: 'perm-4', code: 'practice.log', name: 'Log Field Activity', module: 'activities', description: 'Capture farm intervention data' },
      { id: 'perm-5', code: 'evidence.submit', name: 'Submit Evidence', module: 'evidence', description: 'Upload geotagged photos and receipts' },
      { id: 'perm-6', code: 'evidence.review', name: 'Review Evidence', module: 'review', description: 'Inspect and verify field proofs' },
      { id: 'perm-7', code: 'programme.approve', name: 'Approve Programme Results', module: 'programmes', description: 'Formal internal verification sign-off' },
      { id: 'perm-8', code: 'calculation.execute', name: 'Execute IPCC Run', module: 'calculations', description: 'Run Tier 2 quantification models' },
      { id: 'perm-9', code: 'soc.sample.create', name: 'Register Soil Sample', module: 'soc', description: 'Record soil core chain-of-custody' },
      { id: 'perm-10', code: 'soc.lab.submit', name: 'Submit Lab Results', module: 'soc', description: 'Ingest Walkley-Black/combustion test' },
      { id: 'perm-11', code: 'dairy.biogas.log', name: 'Log Biogas Meter', module: 'dairy', description: 'Record daily flow and CH4 purity' },
      { id: 'perm-12', code: 'biomass.batch.create', name: 'Create Biomass Batch', module: 'biomass', description: 'Capture weighbridge gross/tare weights' },
      { id: 'perm-13', code: 'biomass.delivery.update', name: 'Update Biomass Delivery', module: 'biomass', description: 'Record delivery acceptance at buyer facility' },
      { id: 'perm-14', code: 'reports.export', name: 'Export Authorised Reports', module: 'reports', description: 'Generate certified PDF/CSV audit reports' },
      { id: 'perm-15', code: 'admin.users.manage', name: 'Manage Platform Users', module: 'admin', description: 'Provision accounts and assign roles' }
    ];

    this.programmes = [
      {
        id: 'prg-scope3-cotton',
        orgId: 'org-heritage-foods',
        name: 'Coimbatore Sustainable Cotton & Maize Scope 3',
        vertical: 'SCOPE_3',
        startDate: '2026-06-01T00:00:00Z',
        endDate: '2027-05-31T00:00:00Z',
        status: 'ACTIVE',
        targetMetric: 'tCO2e reduction',
        targetValue: 4500,
        currentValue: 1240,
        enrolledFarmersCount: 142,
        enrolledAreaHa: 386.4,
        createdAt: '2026-05-01T00:00:00Z'
      },
      {
        id: 'prg-soc-pollachi',
        orgId: 'org-heritage-foods',
        name: 'Western Ghats Agroforestry Soil Carbon Initiative',
        vertical: 'SOC',
        startDate: '2026-04-01T00:00:00Z',
        status: 'ACTIVE',
        targetMetric: 'SOC Increase %',
        targetValue: 0.35,
        currentValue: 0.12,
        enrolledFarmersCount: 88,
        enrolledAreaHa: 210.5,
        createdAt: '2026-03-15T00:00:00Z'
      },
      {
        id: 'prg-dairy-biogas',
        orgId: 'org-kovai-fpo',
        name: 'Kongu Smallholder Dairy Methane Abatement',
        vertical: 'DAIRY',
        startDate: '2026-01-01T00:00:00Z',
        status: 'ACTIVE',
        targetMetric: 'Avoided Methane (tCO2e)',
        targetValue: 1800,
        currentValue: 560,
        enrolledFarmersCount: 65,
        enrolledAreaHa: 0,
        createdAt: '2025-12-01T00:00:00Z'
      },
      {
        id: 'prg-biomass-perundurai',
        orgId: 'org-kongu-bio',
        name: 'Erode-SIPCOT Agro-Residue Bioenergy Lineage',
        vertical: 'BIOMASS',
        startDate: '2026-03-01T00:00:00Z',
        status: 'ACTIVE',
        targetMetric: 'Residue Diverted (MT)',
        targetValue: 12000,
        currentValue: 3420,
        enrolledFarmersCount: 110,
        enrolledAreaHa: 520.0,
        createdAt: '2026-02-15T00:00:00Z'
      }
    ];

    this.farmers = [
      {
        id: 'frm-001',
        orgId: 'org-kovai-fpo',
        farmerCode: 'TN-CBE-2026-0104',
        fullName: 'Ramasamy Gounder',
        phone: '+91 94431 82910',
        village: 'Annur',
        district: 'Coimbatore',
        state: 'Tamil Nadu',
        consentRecorded: true,
        activeProgrammes: ['prg-scope3-cotton', 'prg-dairy-biogas'],
        createdAt: '2026-02-01T10:00:00Z'
      },
      {
        id: 'frm-002',
        orgId: 'org-kovai-fpo',
        farmerCode: 'TN-CBE-2026-0105',
        fullName: 'Marimuthu Selvaraj',
        phone: '+91 98422 17302',
        village: 'Kariampalayam, Annur',
        district: 'Coimbatore',
        state: 'Tamil Nadu',
        consentRecorded: true,
        activeProgrammes: ['prg-scope3-cotton', 'prg-soc-pollachi'],
        createdAt: '2026-02-02T11:30:00Z'
      },
      {
        id: 'frm-003',
        orgId: 'org-kovai-fpo',
        farmerCode: 'TN-CBE-2026-0106',
        fullName: 'Kavitha Thangavel',
        phone: '+91 97890 44123',
        village: 'Pasur, Annur',
        district: 'Coimbatore',
        state: 'Tamil Nadu',
        consentRecorded: true,
        activeProgrammes: ['prg-biomass-perundurai'],
        createdAt: '2026-02-05T09:15:00Z'
      }
    ];

    this.farms = [
      {
        id: 'farm-001',
        farmerId: 'frm-001',
        name: 'Annur Karumathampatti Farmland (Coimbatore)',
        totalAreaHa: 2.8,
        plotsCount: 2
      },
      {
        id: 'farm-002',
        farmerId: 'frm-002',
        name: 'Kariampalayam & Pasur Farm (Annur Taluk)',
        totalAreaHa: 4.2,
        plotsCount: 1
      }
    ];

    this.plots = [
      {
        id: 'plot-001',
        farmId: 'farm-001',
        farmerId: 'frm-001',
        farmerName: 'Ramasamy Gounder',
        plotCode: 'PLT-CBE-ANR-01',
        areaHa: 1.45,
        cropSeason: '2026 Kharif',
        currentCrop: 'Cotton (MCU-5)',
        status: 'ACTIVE',
        boundary: {
          type: 'Polygon',
          coordinates: [
            [
              [77.1410, 11.2380],
              [77.1411, 11.2391],
              [77.1422, 11.2390],
              [77.1421, 11.2379],
              [77.1410, 11.2380]
            ]
          ]
        },
        cadastral: {
          pattaNumber: '1428',
          surveyNumber: 'SF No. 184/1A',
          district: 'Coimbatore',
          taluk: 'Annur Taluk',
          revenueVillage: 'Annur',
          wardNumber: 'Ward 08',
          blockNumber: 'Block 04',
          panchayatOrMunicipality: 'Annur Town Panchayat',
          assemblyConstituency: 'No. 112 - Avanashi (SC)',
          parliamentaryConstituency: 'Nilgiris (SC) / Coimbatore',
          subRegistrarOffice: 'Annur SRO',
          addressText: 'SF No 184/1A, Karumathampatti Road, Annur, Coimbatore - 641653',
          landmark: 'Near Annur Manniswarar Temple & Kariampalayam Junction'
        }
      },
      {
        id: 'plot-002',
        farmId: 'farm-001',
        farmerId: 'frm-001',
        farmerName: 'Ramasamy Gounder',
        plotCode: 'PLT-CBE-ANR-02',
        areaHa: 1.35,
        cropSeason: '2026 Kharif',
        currentCrop: 'Hybrid Maize',
        status: 'ACTIVE',
        boundary: {
          type: 'Polygon',
          coordinates: [
            [
              [77.1220, 11.2485],
              [77.1221, 11.2495],
              [77.1232, 11.2494],
              [77.1231, 11.2484],
              [77.1220, 11.2485]
            ]
          ]
        },
        cadastral: {
          pattaNumber: '856',
          surveyNumber: 'SF No. 92/3B',
          district: 'Coimbatore',
          taluk: 'Annur Taluk',
          revenueVillage: 'Kariampalayam',
          wardNumber: 'Ward 03',
          blockNumber: 'Block 02',
          panchayatOrMunicipality: 'Kariampalayam Village Panchayat, Annur Union',
          assemblyConstituency: 'No. 112 - Avanashi (SC)',
          parliamentaryConstituency: 'Nilgiris (SC) / Coimbatore',
          subRegistrarOffice: 'Annur SRO',
          addressText: 'Kariampalayam Pirivu, Annur, Coimbatore - 641653',
          landmark: 'Opposite Kariampalayam Milk Cooperative'
        }
      },
      {
        id: 'plot-003',
        farmId: 'farm-002',
        farmerId: 'frm-002',
        farmerName: 'Marimuthu Selvaraj',
        plotCode: 'PLT-CBE-ANR-03',
        areaHa: 1.70,
        cropSeason: '2026 Kharif',
        currentCrop: 'Paddy (CO-51)',
        status: 'ACTIVE',
        boundary: {
          type: 'Polygon',
          coordinates: [
            [
              [77.1510, 11.2170],
              [77.1511, 11.2182],
              [77.1523, 11.2181],
              [77.1522, 11.2169],
              [77.1510, 11.2170]
            ]
          ]
        },
        cadastral: {
          pattaNumber: '2190',
          surveyNumber: 'SF No. 312/1',
          district: 'Coimbatore',
          taluk: 'Annur Taluk',
          revenueVillage: 'Pasur',
          wardNumber: 'Ward 05',
          blockNumber: 'Block 01',
          panchayatOrMunicipality: 'Pasur Village Panchayat, Annur Union',
          assemblyConstituency: 'No. 110 - Mettupalayam',
          parliamentaryConstituency: 'Nilgiris (SC) / Coimbatore',
          subRegistrarOffice: 'Annur SRO',
          addressText: 'Pasur Canal Road, Annur Taluk, Coimbatore - 641653',
          landmark: 'Near Pasur Primary School'
        }
      }
    ];

    this.evidenceFiles = [
      {
        id: 'ev-001',
        orgId: 'org-kovai-fpo',
        uploaderId: 'usr-field-officer',
        fileName: 'fertiliser_invoice_cooperative_cbe.jpg',
        fileUrl: 'https://images.unsplash.com/photo-1586771107445-d3ca888129ff?auto=format&fit=crop&w=600&q=80',
        fileHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        mimeType: 'image/jpeg',
        latitude: 10.8214,
        longitude: 76.9821,
        capturedAt: '2026-07-15T09:30:00Z',
        createdAt: '2026-07-15T11:00:00Z'
      },
      {
        id: 'ev-002',
        orgId: 'org-kovai-fpo',
        uploaderId: 'usr-field-officer',
        fileName: 'rotavator_tillage_gps_photo.jpg',
        fileUrl: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=600&q=80',
        fileHash: 'c71b637d975fb92348a73950fb2be5a045952f40693a115456208579bb87a6d8',
        mimeType: 'image/jpeg',
        latitude: 10.8218,
        longitude: 76.9855,
        capturedAt: '2026-06-25T14:15:00Z',
        createdAt: '2026-06-25T16:00:00Z'
      },
      {
        id: 'ev-003',
        orgId: 'org-kovai-fpo',
        uploaderId: 'usr-lab-user',
        fileName: 'tnau_soil_carbon_certificate_cbe.pdf',
        fileUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=600&q=80',
        fileHash: '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8',
        mimeType: 'application/pdf',
        latitude: 11.0168,
        longitude: 76.9558,
        capturedAt: '2026-08-10T11:00:00Z',
        createdAt: '2026-08-10T12:00:00Z'
      }
    ];

    this.activities = [
      {
        id: 'act-001',
        plotId: 'plot-001',
        cropSeasonId: 'season-001',
        activityType: 'FERTILISER',
        date: '2026-07-15',
        quantity: 85.0,
        unit: 'kg/ha N',
        details: {
          fertiliserName: 'Neem-Coated Urea + Bio-N',
          reductionAgainstBaselinePct: 29.2,
          applicationMethod: 'Band placement alongside drip emitter'
        },
        evidenceFiles: [this.evidenceFiles[0]],
        reviewStatus: 'APPROVED'
      },
      {
        id: 'act-002',
        plotId: 'plot-001',
        cropSeasonId: 'season-001',
        activityType: 'TILLAGE',
        date: '2026-06-25',
        quantity: 1,
        unit: 'pass',
        details: {
          tillageMethod: 'Reduced Tillage (Single pass rotavator)',
          depthCm: 10,
          fuelLitresSaved: 16.5
        },
        evidenceFiles: [this.evidenceFiles[1]],
        reviewStatus: 'PENDING'
      },
      {
        id: 'act-003',
        plotId: 'plot-003',
        cropSeasonId: 'season-001',
        activityType: 'RESIDUE',
        date: '2026-08-20',
        quantity: 3.5,
        unit: 'Tonnes',
        details: {
          residueAction: 'Baled and transported to biomass energy pelletizer',
          avoidedBurningOpenAir: true,
          destinationFacility: 'Kongu Green Biofuels SIPCOT Perundurai'
        },
        evidenceFiles: [this.evidenceFiles[0]],
        reviewStatus: 'APPROVED'
      }
    ];

    this.satelliteObservations = [
      {
        id: 'sat-001',
        plotId: 'plot-001',
        acquisitionDate: '2026-06-18T05:12:00Z',
        provider: 'SENTINEL_2',
        cloudCoveragePct: 4.2,
        meanNdvi: 0.28,
        meanNdmi: -0.05,
        validPixelRatio: 0.98
      },
      {
        id: 'sat-002',
        plotId: 'plot-001',
        acquisitionDate: '2026-07-08T05:12:00Z',
        provider: 'SENTINEL_2',
        cloudCoveragePct: 1.5,
        meanNdvi: 0.44,
        meanNdmi: 0.12,
        validPixelRatio: 1.0
      },
      {
        id: 'sat-003',
        plotId: 'plot-001',
        acquisitionDate: '2026-07-28T05:12:00Z',
        provider: 'SENTINEL_2',
        cloudCoveragePct: 8.0,
        meanNdvi: 0.61,
        meanNdmi: 0.29,
        validPixelRatio: 0.94
      },
      {
        id: 'sat-004',
        plotId: 'plot-001',
        acquisitionDate: '2026-08-17T05:12:00Z',
        provider: 'SENTINEL_2',
        cloudCoveragePct: 2.1,
        meanNdvi: 0.72,
        meanNdmi: 0.38,
        validPixelRatio: 1.0
      }
    ];

    this.calculationRuns = [
      {
        id: 'run-001',
        programmeId: 'prg-scope3-cotton',
        reportingPeriod: '2026 Q3 (Kharif Season)',
        methodologyVersion: 'GHG Protocol Land Sector v1.2 / IPCC Tier 2 (2019 Refinement)',
        factorSource: 'IPCC Emission Factor Database & ICAR/CPCB National Values',
        baselineTotalTco2e: 412.8,
        projectTotalTco2e: 288.4,
        netReductionTco2e: 124.4,
        status: 'VERIFIED',
        executedBy: 'analyst@enviwrap.com',
        executedAt: '2026-09-01T14:30:00Z'
      }
    ];

    this.socSamples = [
      {
        id: 'soc-001',
        projectId: 'prg-soc-pollachi',
        plotId: 'plot-001',
        sampleCode: 'SOC-CBE-2026-001',
        collectorName: 'Dr. Anand Kumar (ICAR-TNAU)',
        latitude: 10.8216,
        longitude: 76.9835,
        depthStartCm: 0,
        depthEndCm: 15,
        collectedAt: '2026-07-10T08:30:00Z',
        status: 'ANALYZED',
        labResult: {
          socPercentage: 0.82,
          bulkDensityGcm3: 1.34,
          labName: 'ICAR-TNAU Central Testing Laboratory, Coimbatore',
          verifiedAt: '2026-07-22T16:00:00Z'
        }
      },
      {
        id: 'soc-002',
        projectId: 'prg-soc-pollachi',
        plotId: 'plot-001',
        sampleCode: 'SOC-CBE-2026-002',
        collectorName: 'Dr. Anand Kumar (ICAR-TNAU)',
        latitude: 10.8216,
        longitude: 76.9835,
        depthStartCm: 15,
        depthEndCm: 30,
        collectedAt: '2026-07-10T08:50:00Z',
        status: 'ANALYZED',
        labResult: {
          socPercentage: 0.61,
          bulkDensityGcm3: 1.41,
          labName: 'ICAR-TNAU Central Testing Laboratory, Coimbatore',
          verifiedAt: '2026-07-22T16:00:00Z'
        }
      }
    ];

    this.biogasDigesters = [
      {
        id: 'bg-001',
        dairyFarmId: 'df-001',
        facilityName: 'Kinathukadavu Dairy Cooperative Digester',
        modelType: 'FIXED_DOME',
        capacityM3: 25.0,
        commissioningDate: '2025-11-15T00:00:00Z',
        status: 'OPERATIONAL',
        dailyGasProductionAvgM3: 21.4,
        currentMethanePct: 61.8
      },
      {
        id: 'bg-002',
        dairyFarmId: 'df-002',
        facilityName: 'Negamam Community Digester',
        modelType: 'FIXED_DOME',
        capacityM3: 45.0,
        commissioningDate: '2026-01-20T00:00:00Z',
        status: 'OPERATIONAL',
        dailyGasProductionAvgM3: 36.2,
        currentMethanePct: 64.1
      }
    ];

    this.biomassBatches = [
      {
        id: 'bch-001',
        batchNumber: 'BIO-CBE-2026-0042',
        supplierName: 'Kovai Agro Producers FPO',
        feedstockType: 'PADDY_STRAW',
        grossWeightKg: 14500,
        tareWeightKg: 5200,
        netWeightKg: 9300,
        moisturePct: 11.2,
        ashPct: 8.5,
        collectionDate: '2026-09-12T08:00:00Z',
        status: 'DELIVERED',
        buyerName: 'Kongu Green Biofuels Ltd',
        avoidedBurningTco2e: 13.8
      },
      {
        id: 'bch-002',
        batchNumber: 'BIO-CBE-2026-0043',
        supplierName: 'Anamalai Coconut Collective',
        feedstockType: 'COCONUT_SHELL',
        grossWeightKg: 18200,
        tareWeightKg: 5400,
        netWeightKg: 12800,
        moisturePct: 8.4,
        ashPct: 3.2,
        collectionDate: '2026-09-15T10:30:00Z',
        status: 'DISPATCHED',
        buyerName: 'Kongu Green Biofuels Ltd',
        avoidedBurningTco2e: 18.4
      }
    ];

    this.auditReports = [
      {
        id: 'rep-001',
        reportNumber: 'ENVI-REP-2026-Q3-01',
        title: 'Kharif 2026 Agricultural Scope 3 MRV Declaration',
        programmeId: 'prg-scope3-cotton',
        reportingPeriod: '2026 Q3 (Kharif Season)',
        generatedBy: 'analyst@enviwrap.com',
        generatedAt: '2026-09-05T12:00:00Z',
        netReductionTco2e: 124.4,
        status: 'PUBLISHED',
        fileUrl: '/uploads/ENVIWRAP_Scope3_Audit_2026_Q3.csv',
        fileSizeKb: 48
      }
    ];

    this.auditEvents = [
      {
        id: 'evt-001',
        userId: 'usr-admin',
        userEmail: 'admin@enviwrap.com',
        userRole: 'SUPER_ADMIN',
        action: 'ORGANISATION_INITIALIZED',
        entityType: 'ORGANISATION',
        entityId: 'org-heritage-foods',
        organisationId: 'org-heritage-foods',
        details: { name: 'Auro Agricultural Exports', type: 'AGRIBUSINESS' },
        timestamp: '2026-02-01T00:00:00Z'
      },
      {
        id: 'evt-002',
        userId: 'usr-field-officer',
        userEmail: 'field@enviwrap.com',
        userRole: 'FIELD_OFFICER',
        action: 'PRACTICE_RECORDED',
        entityType: 'ACTIVITY',
        entityId: 'act-001',
        organisationId: 'org-kovai-fpo',
        details: { plotCode: 'PLT-CBE-KIN-01', practice: 'FERTILISER', quantity: 85 },
        timestamp: '2026-07-15T09:35:00Z'
      },
      {
        id: 'evt-003',
        userId: 'usr-mrv-analyst',
        userEmail: 'analyst@enviwrap.com',
        userRole: 'TECHNICAL_ANALYST',
        action: 'CALCULATION_EXECUTED',
        entityType: 'CALCULATION_RUN',
        entityId: 'run-001',
        organisationId: 'org-heritage-foods',
        details: { netReductionTco2e: 124.4, methodology: 'IPCC Tier 2' },
        timestamp: '2026-09-01T14:30:00Z'
      },
      {
        id: 'evt-004',
        userId: 'usr-auditor',
        userEmail: 'auditor@bureau-veritas.com',
        userRole: 'AUDITOR',
        action: 'EVIDENCE_APPROVED',
        entityType: 'ACTIVITY',
        entityId: 'act-001',
        organisationId: 'org-heritage-foods',
        details: { finding: 'Verified against geotagged invoice & Sentinel NDVI' },
        timestamp: '2026-09-02T10:15:00Z'
      }
    ];

    this.seedLandReportsAndComparisons();
  }

  public seedLandReportsAndComparisons() {
    this.landTestReports = [
      {
        id: 'ltr-001',
        plotId: 'plot-001',
        plotCode: 'PLT-CBE-KIN-01',
        farmerId: 'frm-001',
        farmerName: 'Ramasamy Gounder',
        testDate: '2026-08-12',
        labOrOfficerName: 'Dr. Anand Kumar (ICAR-TNAU) & Saravanan (Field Officer)',
        soil: {
          nitrogenKgHa: 220,
          phosphorusKgHa: 28,
          potassiumKgHa: 175,
          ph: 7.4,
          electricalConductivityDsM: 0.42,
          organicCarbonPct: 0.52,
          bulkDensityGcm3: 1.28,
          soilMoisturePct: 18.5,
          soilTexture: 'BLACK_COTTON',
          samplingDepthCm: 15
        },
        waterIrrigation: {
          source: 'BOREWELL',
          method: 'DRIP',
          frequencyDays: 4,
          waterPh: 7.5,
          salinityPpm: 420,
          waterTableDepthM: 26.0,
          flowRateM3Hr: 11.5,
          lastIrrigatedDate: '2026-08-10'
        },
        cropYield: {
          cropName: 'Cotton (MCU-5)',
          variety: 'RCH-659 Bt Cotton',
          sowingDate: '2026-06-15',
          growthStage: 'FLOWERING_BOLL',
          historicalYieldQtlAcre: 10.5,
          expectedYieldQtlAcre: 12.0,
          fertilizerAppliedNotes: 'Basal DAP 50kg/ha + Top-dressed Urea 45kg/ha via fertigation',
          observedPestPressure: 'LOW'
        },
        fieldNotes: 'Good vegetative boll formation. Some minor red leaf symptoms observed along north boundary.',
        createdAt: '2026-08-12T11:30:00Z'
      },
      {
        id: 'ltr-002',
        plotId: 'plot-002',
        plotCode: 'PLT-CBE-KIN-02',
        farmerId: 'frm-001',
        farmerName: 'Ramasamy Gounder',
        testDate: '2026-08-14',
        labOrOfficerName: 'Saravanan Palanisamy (Senior Field Officer)',
        soil: {
          nitrogenKgHa: 265,
          phosphorusKgHa: 34,
          potassiumKgHa: 195,
          ph: 6.9,
          electricalConductivityDsM: 0.36,
          organicCarbonPct: 0.68,
          bulkDensityGcm3: 1.22,
          soilMoisturePct: 22.0,
          soilTexture: 'RED_LOAM',
          samplingDepthCm: 15
        },
        waterIrrigation: {
          source: 'CANAL',
          method: 'ALTERNATE_WETTING_DRYING',
          frequencyDays: 5,
          waterPh: 7.2,
          salinityPpm: 310,
          waterTableDepthM: 18.0,
          flowRateM3Hr: 14.0,
          lastIrrigatedDate: '2026-08-13'
        },
        cropYield: {
          cropName: 'Hybrid Maize',
          variety: 'NK-6240 Syngenta',
          sowingDate: '2026-07-01',
          growthStage: 'GRAIN_FILLING',
          historicalYieldQtlAcre: 28.0,
          expectedYieldQtlAcre: 32.5,
          fertilizerAppliedNotes: 'Complex NPK 20:20:0:13 @ 100 kg/ha + Bio-potash liquid',
          observedPestPressure: 'NONE'
        },
        fieldNotes: 'Cob development vigorous. Good leaf greenness throughout the plot.',
        createdAt: '2026-08-14T10:00:00Z'
      }
    ];

    // Compute ground vs satellite comparisons and AI advisories for seed reports
    const defaultBandsPlot1: MultispectralBands = {
      blue: 0.042,
      green: 0.078,
      red: 0.065,
      redEdge1: 0.125,
      redEdge2: 0.245,
      redEdge3: 0.320,
      nir: 0.410,
      redEdge4: 0.425,
      swir1: 0.185,
      swir2: 0.095,
      canopyTempC: 30.2,
      tempWetC: 24.5,
      tempDryC: 37.0,
      vci: 0.74,
      tci: 0.68
    };

    const indices1 = calculateAllRemoteSensingIndices(defaultBandsPlot1);
    const comp1 = compareGroundVsSatellite(this.landTestReports[0], indices1);
    const adv1 = generateAiAgronomicAdvisory(this.landTestReports[0], indices1, comp1);

    const defaultBandsPlot2: MultispectralBands = {
      blue: 0.038,
      green: 0.082,
      red: 0.052,
      redEdge1: 0.148,
      redEdge2: 0.285,
      redEdge3: 0.360,
      nir: 0.465,
      redEdge4: 0.480,
      swir1: 0.165,
      swir2: 0.085,
      canopyTempC: 28.4,
      tempWetC: 24.0,
      tempDryC: 36.5,
      vci: 0.82,
      tci: 0.76
    };

    const indices2 = calculateAllRemoteSensingIndices(defaultBandsPlot2);
    const comp2 = compareGroundVsSatellite(this.landTestReports[1], indices2);
    const adv2 = generateAiAgronomicAdvisory(this.landTestReports[1], indices2, comp2);

    this.groundVsSatelliteComparisons = [comp1, comp2];
    this.aiAgronomicAdvisories = [adv1, adv2];
  }
}

export const db = new DatabaseStore();
