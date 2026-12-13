import React, { useState } from 'react';
import {
  Scale,
  Truck,
  FileText,
  Printer,
  CheckCircle2,
  Calendar,
  Clock,
  User,
  ShieldCheck,
  Download,
  Search,
  ExternalLink,
  X,
  Droplets,
  Flame,
  Award
} from 'lucide-react';

export interface WeighbridgeSlipRecord {
  id: string;
  slipNumber: string;
  vehicleNumber: string;
  vehicleModel: string;
  driverName: string;
  driverLicense: string;
  supplierFpo: string;
  farmerName: string;
  cadastralPlot: string;
  feedstockType: string;
  dateTimeIn: string;
  dateTimeOut: string;
  grossWeightKg: number;
  tareWeightKg: number;
  netWeightKg: number;
  moisturePct: number;
  ashPct: number;
  weighmasterName: string;
  scaleTerminal: string;
  destination: string;
  avoidedBurningTco2e: number;
  wmStamp: string;
  sha256Hash: string;
}

const SAMPLE_WEIGHBRIDGE_SLIPS: WeighbridgeSlipRecord[] = [
  {
    id: 'wb-001',
    slipNumber: 'WB-2026-CBE-0482',
    vehicleNumber: 'TN 38 BK 4821',
    vehicleModel: 'Eicher Pro 3014 (14-Tonne Multi-Axle)',
    driverName: 'M. Palanisamy',
    driverLicense: 'TN38-20120049182',
    supplierFpo: 'Kovai Agro Producers FPO',
    farmerName: 'Ramasamy Gounder',
    cadastralPlot: 'PLT-CBE-ANR-01 (Patta 1428 / SF 184/1A)',
    feedstockType: 'Cotton Stalk Residue (Chipped)',
    dateTimeIn: '18 Nov 2026, 14:12 IST',
    dateTimeOut: '18 Nov 2026, 14:32 IST',
    grossWeightKg: 14280,
    tareWeightKg: 4980,
    netWeightKg: 9300,
    moisturePct: 10.4,
    ashPct: 3.2,
    weighmasterName: 'Rajesh V',
    scaleTerminal: 'Avery India E1205 Class III Scale #03',
    destination: 'Kongu Green Biofuels Ltd, SIPCOT Perundurai',
    avoidedBurningTco2e: 13.76,
    wmStamp: 'TN-W&M-CBE-2026-081',
    sha256Hash: 'e7b163da3f8902c89f210d7a12b4e8c950211a78'
  },
  {
    id: 'wb-002',
    slipNumber: 'WB-2026-CBE-0483',
    vehicleNumber: 'TN 37 AL 9204',
    vehicleModel: 'Tata LPT 1613 (6-Wheeler Hauler)',
    driverName: 'S. Murugesan',
    driverLicense: 'TN37-20150038194',
    supplierFpo: 'Annur Farmers Collective',
    farmerName: 'Muthusamy K',
    cadastralPlot: 'PLT-CBE-ANR-03 (Patta 1904 / SF 212/2)',
    feedstockType: 'Paddy Straw Bales (High Density)',
    dateTimeIn: '18 Nov 2026, 10:55 IST',
    dateTimeOut: '18 Nov 2026, 11:15 IST',
    grossWeightKg: 12850,
    tareWeightKg: 4650,
    netWeightKg: 8200,
    moisturePct: 11.2,
    ashPct: 4.1,
    weighmasterName: 'Rajesh V',
    scaleTerminal: 'Avery India E1205 Class III Scale #03',
    destination: 'Kongu Green Biofuels Ltd, SIPCOT Perundurai',
    avoidedBurningTco2e: 12.14,
    wmStamp: 'TN-W&M-CBE-2026-081',
    sha256Hash: 'c89102ab3f8902c481920d7a12b4e8c950288d92'
  },
  {
    id: 'wb-003',
    slipNumber: 'WB-2026-CBE-0484',
    vehicleNumber: 'TN 39 CD 1102',
    vehicleModel: 'Ashok Leyland 1214 Heavy Duty',
    driverName: 'K. Vellingiri',
    driverLicense: 'TN39-20180029145',
    supplierFpo: 'Pasur Bio-Agro Producers',
    farmerName: 'Marimuthu Selvaraj',
    cadastralPlot: 'PLT-CBE-ANR-04 (Patta 812 / SF 97/3B)',
    feedstockType: 'Sugarcane Bagasse & Tops',
    dateTimeIn: '17 Nov 2026, 16:20 IST',
    dateTimeOut: '17 Nov 2026, 16:45 IST',
    grossWeightKg: 15100,
    tareWeightKg: 5200,
    netWeightKg: 9900,
    moisturePct: 11.8,
    ashPct: 2.8,
    weighmasterName: 'Rajesh V',
    scaleTerminal: 'Avery India E1205 Class III Scale #03',
    destination: 'Kongu Green Biofuels Ltd, SIPCOT Perundurai',
    avoidedBurningTco2e: 14.65,
    wmStamp: 'TN-W&M-CBE-2026-081',
    sha256Hash: '99bf102c89f210d7a12b4e8c950288d92a3f8902'
  }
];

export const WeighbridgeSlipsView: React.FC = () => {
  const [selectedSlip, setSelectedSlip] = useState<WeighbridgeSlipRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterFeedstock, setFilterFeedstock] = useState<string>('ALL');

  const filteredSlips = SAMPLE_WEIGHBRIDGE_SLIPS.filter(slip => {
    const matchesSearch =
      slip.slipNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      slip.vehicleNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      slip.farmerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      slip.supplierFpo.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFeedstock =
      filterFeedstock === 'ALL' || slip.feedstockType.toLowerCase().includes(filterFeedstock.toLowerCase());
    return matchesSearch && matchesFeedstock;
  });

  const totalGrossKg = SAMPLE_WEIGHBRIDGE_SLIPS.reduce((a, b) => a + b.grossWeightKg, 0);
  const totalTareKg = SAMPLE_WEIGHBRIDGE_SLIPS.reduce((a, b) => a + b.tareWeightKg, 0);
  const totalNetKg = SAMPLE_WEIGHBRIDGE_SLIPS.reduce((a, b) => a + b.netWeightKg, 0);
  const totalAvoidedBurning = SAMPLE_WEIGHBRIDGE_SLIPS.reduce((a, b) => a + b.avoidedBurningTco2e, 0);

  const handlePrintSlip = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Print Styles for Weighbridge Ticket */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-scale-slip, #printable-scale-slip * {
            visibility: visible;
          }
          #printable-scale-slip {
            position: fixed;
            left: 0;
            top: 0;
            width: 100vw;
            margin: 0;
            padding: 30px;
            background: white !important;
            z-index: 999999;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Header Banner */}
      <div className="no-print bg-white/80 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  Certified Weighbridge Scale Tickets & Slips
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  Avery Class III Calibrated
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                  W&M Stamped
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Official physical truck gross/tare intake tickets, laboratory moisture readings, and tamper-proof dispatch receipts for Kongu Green Biofuels Hub.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedSlip(SAMPLE_WEIGHBRIDGE_SLIPS[0])}
            className="px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>View Latest Scale Slip</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-slate-400">Total Net Biomass Weighment</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{(totalNetKg / 1000).toFixed(2)} MT</div>
          <div className="text-xs text-slate-500 mt-1">Gross: {(totalGrossKg / 1000).toFixed(1)}t • Tare: {(totalTareKg / 1000).toFixed(1)}t</div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-slate-400">Avoided Field Stubble Burning</div>
          <div className="text-2xl font-black text-emerald-800 mt-1">+{totalAvoidedBurning.toFixed(1)} tCO₂e</div>
          <div className="text-xs text-slate-500 mt-1">1.48 tCO₂e / dry tonne residue factor</div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-slate-400">Avg Laboratory Moisture</div>
          <div className="text-2xl font-black text-slate-900 mt-1">11.1% H₂O</div>
          <div className="text-xs text-emerald-700 font-semibold mt-1">Optimal Briquetting Standard (&lt;12%)</div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-slate-400">Certified Weighbridge Terminal</div>
          <div className="text-sm font-bold text-slate-800 mt-1.5 flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-emerald-600" /> Terminal #03 (Perundurai)
          </div>
          <div className="text-xs text-slate-500 mt-1">Stamp: TN-W&M-CBE-2026-081</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="no-print bg-white/80 backdrop-blur-xl p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Slip #, Vehicle #, Farmer, FPO..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Feedstock:</span>
          <select
            value={filterFeedstock}
            onChange={(e) => setFilterFeedstock(e.target.value)}
            className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">All Residue Types</option>
            <option value="Cotton">Cotton Stalk</option>
            <option value="Paddy">Paddy Straw</option>
            <option value="Bagasse">Sugarcane Bagasse</option>
          </select>
        </div>
      </div>

      {/* Weighbridge Slips Grid */}
      <div className="no-print grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredSlips.map((slip) => (
          <div
            key={slip.id}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
          >
            {/* Clean Light Ticket Header Strip */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-emerald-700 font-bold uppercase tracking-wider">
                  Scale Ticket #
                </span>
                <div className="text-sm font-mono font-black text-slate-900">{slip.slipNumber}</div>
              </div>
              <span className="text-[11px] font-bold text-emerald-700">
                CERTIFIED
              </span>
            </div>

            {/* Ticket Body */}
            <div className="p-5 space-y-3.5 flex-1 text-xs">
              {/* Vehicle & Driver */}
              <div className="flex items-start justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Vehicle & Driver</div>
                  <div className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{slip.vehicleNumber}</span>
                  </div>
                  <div className="text-slate-500 text-[11px]">{slip.driverName}</div>
                </div>
                <div className="text-right">
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Timestamp</div>
                  <div className="font-mono text-slate-700 mt-0.5">{slip.dateTimeOut.split(',')[1]}</div>
                  <div className="text-slate-400 text-[10px]">{slip.dateTimeOut.split(',')[0]}</div>
                </div>
              </div>

              {/* Farmer & Plot Origin */}
              <div>
                <div className="text-slate-400 text-[10px] uppercase font-bold">Feedstock Source</div>
                <div className="font-semibold text-slate-800 mt-0.5">{slip.farmerName} • {slip.supplierFpo}</div>
                <div className="text-slate-500 text-[11px] font-mono">{slip.cadastralPlot}</div>
                <div className="text-emerald-800 font-semibold mt-1">{slip.feedstockType}</div>
              </div>

              {/* Weight Breakdown Card */}
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/90 grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-[10px] text-slate-400 font-bold">Gross Wt</div>
                  <div className="font-mono font-bold text-slate-700 mt-0.5">{(slip.grossWeightKg / 1000).toFixed(2)}t</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-bold">Tare Wt</div>
                  <div className="font-mono font-bold text-slate-700 mt-0.5">{(slip.tareWeightKg / 1000).toFixed(2)}t</div>
                </div>
                <div className="bg-emerald-50 rounded-lg p-0.5 border border-emerald-200">
                  <div className="text-[10px] text-emerald-800 font-bold">Net Biomass</div>
                  <div className="font-mono font-black text-emerald-950 mt-0.5">{(slip.netWeightKg / 1000).toFixed(2)}t</div>
                </div>
              </div>

              {/* Quality & Climate Impact */}
              <div className="flex items-center justify-between text-[11px] pt-1">
                <div>
                  <span className="text-slate-500">Moisture: </span>
                  <span className="font-bold text-emerald-800">{slip.moisturePct}% H₂O</span>
                </div>
                <div>
                  <span className="text-slate-500">Avoided Burning: </span>
                  <span className="font-bold text-emerald-800">+{slip.avoidedBurningTco2e} tCO₂e</span>
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                onClick={() => setSelectedSlip(slip)}
                className="w-full py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border border-slate-200 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-700" />
                <span>View Full Scale Slip</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Certified Weighbridge Scale Ticket Ticket (Official Print Slip) */}
      {selectedSlip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
          <div
            id="printable-scale-slip"
            className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-300 relative my-8"
          >
            {/* Close Button (Hidden on Print) */}
            <button
              onClick={() => setSelectedSlip(null)}
              className="no-print absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Official Slip Header */}
            <div className="text-center border-b-2 border-dashed border-slate-300 pb-5">
              <div className="text-xs font-mono font-bold tracking-widest text-emerald-900 uppercase">
                GOVERNMENT OF TAMIL NADU • WEIGHTS & MEASURES DEPT
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                KONGU GREEN BIOFUELS WEIGHBRIDGE TERMINAL
              </h2>
              <div className="text-xs text-slate-600 mt-0.5">
                SIPCOT Industrial Complex, Perundurai, Erode / Coimbatore Cluster
              </div>
              <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-[11px] font-mono font-bold text-slate-700 border border-slate-200">
                <span>TERMINAL SCALE #03</span>
                <span>•</span>
                <span>INDICATOR: AVERY INDIA E1205</span>
                <span>•</span>
                <span>STAMP: {selectedSlip.wmStamp}</span>
              </div>
            </div>

            {/* Ticket Metadata Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-b border-slate-200 text-xs font-mono">
              <div>
                <span className="text-slate-400 text-[10px] uppercase block">Ticket Number</span>
                <span className="font-bold text-slate-900">{selectedSlip.slipNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase block">Vehicle No</span>
                <span className="font-bold text-slate-900">{selectedSlip.vehicleNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase block">Date & Time Out</span>
                <span className="font-bold text-slate-900">{selectedSlip.dateTimeOut.split(',')[1]}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase block">Weighmaster</span>
                <span className="font-bold text-slate-900">{selectedSlip.weighmasterName}</span>
              </div>
            </div>

            {/* Sourcing & Cadastral Lineage */}
            <div className="py-4 border-b border-slate-200 space-y-2 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Supplier / FPO</span>
                  <span className="font-bold text-slate-800">{selectedSlip.supplierFpo}</span>
                  <div className="text-slate-500 text-[11px]">Farmer: {selectedSlip.farmerName}</div>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Cadastral Plot Tenure</span>
                  <span className="font-mono text-slate-700">{selectedSlip.cadastralPlot}</span>
                  <div className="text-emerald-800 font-semibold">{selectedSlip.feedstockType}</div>
                </div>
              </div>
            </div>

            {/* The Weight Ticket Core Breakdown */}
            <div className="py-5 border-b-2 border-dashed border-slate-300">
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-slate-600">GROSS WEIGHT (Loaded Truck):</span>
                  <span className="font-mono font-bold text-slate-900 text-base">
                    {selectedSlip.grossWeightKg.toLocaleString('en-IN')} kg
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-slate-600">TARE WEIGHT (Empty Truck):</span>
                  <span className="font-mono font-bold text-slate-900 text-base">
                    {selectedSlip.tareWeightKg.toLocaleString('en-IN')} kg
                  </span>
                </div>
                <div className="border-t-2 border-slate-300 pt-3 flex items-center justify-between">
                  <span className="font-black text-slate-900 text-base uppercase">CERTIFIED NET BIOMASS:</span>
                  <span className="font-mono font-black text-emerald-950 text-2xl">
                    {selectedSlip.netWeightKg.toLocaleString('en-IN')} kg ({ (selectedSlip.netWeightKg / 1000).toFixed(2) } MT)
                  </span>
                </div>
              </div>

              {/* Lab Moisture & Ash Content */}
              <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-slate-500 block">Digital Moisture Meter:</span>
                  <span className="font-bold text-emerald-900 text-sm">{selectedSlip.moisturePct}% H₂O</span>
                  <span className="text-[10px] text-emerald-700 block mt-0.5">Complies with Briquetting Spec (&lt;12%)</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Avoided Open Field Burning:</span>
                  <span className="font-bold text-emerald-900 text-sm">+{selectedSlip.avoidedBurningTco2e} tCO₂e</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">1.48 tCO₂e/tonne avoided emissions</span>
                </div>
              </div>
            </div>

            {/* Signatures & Barcode */}
            <div className="pt-5 flex items-center justify-between text-xs">
              <div className="text-center">
                <div className="font-serif italic font-bold text-slate-800">{selectedSlip.driverName}</div>
                <div className="w-28 border-b border-slate-400 my-1" />
                <div className="text-[10px] text-slate-500">Driver Signature</div>
              </div>

              <div className="text-center font-mono text-[9px] text-slate-400">
                <div className="w-32 h-6 bg-slate-100 flex items-center justify-center border border-dashed border-slate-300">
                  |||||| |||| ||||||| |||
                </div>
                <span>{selectedSlip.slipNumber}</span>
              </div>

              <div className="text-center">
                <div className="font-serif italic font-bold text-slate-800">{selectedSlip.weighmasterName}</div>
                <div className="w-28 border-b border-slate-400 my-1 ml-auto" />
                <div className="text-[10px] text-slate-500">Weighmaster Stamp</div>
              </div>
            </div>

            {/* Cryptographic Hash */}
            <div className="mt-4 pt-3 border-t border-slate-100 text-[10px] font-mono text-slate-400 flex items-center justify-between">
              <span>SHA-256: {selectedSlip.sha256Hash}</span>
              <span>ISO 17025 Calibrated</span>
            </div>

            {/* Buttons (Hidden on Print) */}
            <div className="no-print mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                onClick={() => setSelectedSlip(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={handlePrintSlip}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Official Weighbridge Slip</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
