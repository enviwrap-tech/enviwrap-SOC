import React, { useEffect, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { Farmer, Plot, CadastralLandDetails } from '@enviwrap/shared-types';
import { ManualPlotDrawer } from './gis/ManualPlotDrawer.js';

interface PlotModalProps {
  isOpen: boolean;
  farmers: Farmer[];
  existingPlots?: Plot[];
  onClose: () => void;
  onSubmit: (data: {
    farmerId: string;
    plotCode: string;
    cropSeason: string;
    currentCrop: string;
    areaHa: number;
    excludedAreaHa?: number;
    excludedAreaType?: string;
    netEligibleAreaHa?: number;
    overlapDetected?: boolean;
    gpsAccuracyMeters?: number;
    coordinates: number[][][];
    soilType?: string;
    cadastral?: CadastralLandDetails;
  }) => Promise<void> | void;
}

export const PlotModal: React.FC<PlotModalProps> = ({
  isOpen,
  farmers,
  existingPlots = [],
  onClose,
  onSubmit
}) => {
  const [farmerId, setFarmerId] = useState(farmers[0]?.id || '');

  useEffect(() => {
    if (!farmerId && farmers.length > 0) {
      setFarmerId(farmers[0].id);
    }
  }, [farmers, farmerId]);

  if (!isOpen) return null;

  const selectedFarmer = farmers.find(f => f.id === farmerId) || farmers[0];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-slate-50 rounded-3xl max-w-6xl w-full max-h-[94vh] overflow-y-auto shadow-2xl border border-slate-200 flex flex-col">
        {/* Top Modal Header with Registered Farmer Selector */}
        <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sticky top-0 z-20 rounded-t-3xl">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                Interactive Satellite Farm Boundary Plotter &amp; Cadastre
              </h3>
              <p className="text-[11px] text-slate-500">
                Click corners on high-resolution imagery or lock live GPS coordinates to digitize accurate farm polygons
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {farmers.length > 0 && (
              <div className="flex items-center gap-2">
                <label className="text-[11px] font-bold text-slate-600 whitespace-nowrap">
                  Assign Farmer:
                </label>
                <select
                  value={farmerId}
                  onChange={e => setFarmerId(e.target.value)}
                  className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-600 focus:outline-none max-w-[240px]"
                >
                  {farmers.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.fullName} ({f.farmerCode}) — {f.village}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Close Plotter"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4">
          <ManualPlotDrawer
            farmerId={selectedFarmer?.id}
            farmerName={selectedFarmer?.fullName || 'Registered Farmer'}
            existingPlots={existingPlots}
            onCancel={onClose}
            onSavePlot={async newPlotData => {
              await onSubmit({
                ...newPlotData,
                farmerId: selectedFarmer?.id || farmers[0]?.id || 'frm-001'
              });
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
};
