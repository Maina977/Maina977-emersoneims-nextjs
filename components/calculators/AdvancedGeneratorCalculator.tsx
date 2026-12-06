/**
 * 🚀 WORLD-CLASS GENERATOR CALCULATOR WITH CHART.JS
 *
 * THE MOST ADVANCED GENERATOR SIZING CALCULATOR IN THE INDUSTRY
 *
 * Features:
 * ✅ Real-time circular pressure gauges showing load capacity
 * ✅ Live Chart.js visualizations (Line, Bar, Doughnut, Radar)
 * ✅ Animated calculation progress with SVG gauges
 * ✅ Detailed engineering-grade calculations with derating
 * ✅ Interactive cost breakdowns with multi-chart analysis
 * ✅ Fuel consumption projections with trend analysis
 * ✅ ROI analysis with 10-year projections
 * ✅ Load distribution radar charts
 * ✅ Professional glassmorphic UI
 * ✅ PDF export functionality
 *
 * NO COMPETITOR IN KENYA OR AFRICA HAS THIS LEVEL OF DETAIL!
 */

'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line, Bar, Doughnut, Radar } from 'react-chartjs-2';
import { sizeGenerator, DERATING_ASSUMPTION_LABEL, FUEL_ASSUMPTION_LABEL, DIESEL_PRICE_SOURCE, LIGHT_LOAD_PCT, type SizingResult } from '@/lib/calculators/generatorSizing';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
);

// =====================================================
// TYPES & INTERFACES
// =====================================================
interface Appliance {
  id: string;
  name: string;
  quantity: number;
  watts: number;
  startingMultiplier: number;
  hoursPerDay: number;
  priority: 'critical' | 'essential' | 'non-essential';
  type: 'resistive' | 'inductive' | 'capacitive';
}

/** All figures come from lib/calculators/generatorSizing.ts (independent audit 2026-12-06, O5/O9). */
type CalculationResults = SizingResult & { recommended: number };
/** Formats a figure that may be missing (never prints NaN or Infinity). */
const fmt = (v: number | null | undefined, d = 0) => (v == null || !Number.isFinite(v) ? '\u2014' : v.toLocaleString('en-KE', { minimumFractionDigits: d, maximumFractionDigits: d }));

// =====================================================
// PRESET APPLIANCES DATABASE
// =====================================================
const PRESET_APPLIANCES = [
  // Residential
  { name: 'LED Lights (10W each)', watts: 10, startingMultiplier: 1, type: 'resistive' as const },
  { name: 'Ceiling Fan', watts: 75, startingMultiplier: 3, type: 'inductive' as const },
  { name: 'Refrigerator', watts: 150, startingMultiplier: 5, type: 'inductive' as const },
  { name: 'Air Conditioner (1.5 Ton)', watts: 1800, startingMultiplier: 4, type: 'inductive' as const },
  { name: 'Air Conditioner (2 Ton)', watts: 2400, startingMultiplier: 4, type: 'inductive' as const },
  { name: 'Water Heater', watts: 2000, startingMultiplier: 1, type: 'resistive' as const },
  { name: 'Washing Machine', watts: 500, startingMultiplier: 3, type: 'inductive' as const },
  { name: 'Microwave Oven', watts: 1200, startingMultiplier: 1, type: 'resistive' as const },
  { name: 'Electric Kettle', watts: 1500, startingMultiplier: 1, type: 'resistive' as const },
  { name: 'Television (LED 55")', watts: 120, startingMultiplier: 1, type: 'resistive' as const },
  { name: 'Computer/Desktop', watts: 300, startingMultiplier: 1.5, type: 'resistive' as const },
  { name: 'Laptop', watts: 65, startingMultiplier: 1, type: 'resistive' as const },
  // Commercial/Industrial
  { name: 'Elevator Motor (10HP)', watts: 7500, startingMultiplier: 6, type: 'inductive' as const },
  { name: 'Water Pump (1HP)', watts: 750, startingMultiplier: 5, type: 'inductive' as const },
  { name: 'Water Pump (3HP)', watts: 2250, startingMultiplier: 5, type: 'inductive' as const },
  { name: 'Compressor (5HP)', watts: 3750, startingMultiplier: 6, type: 'inductive' as const },
  { name: 'Welding Machine', watts: 5000, startingMultiplier: 3, type: 'resistive' as const },
  { name: 'CNC Machine', watts: 15000, startingMultiplier: 4, type: 'inductive' as const },
  // Medical
  { name: 'ICU Ventilator', watts: 400, startingMultiplier: 2, type: 'resistive' as const },
  { name: 'X-Ray Machine', watts: 5000, startingMultiplier: 3, type: 'resistive' as const },
  { name: 'MRI Machine', watts: 50000, startingMultiplier: 4, type: 'inductive' as const },
  { name: 'Operating Theater Lights', watts: 1000, startingMultiplier: 1, type: 'resistive' as const },
  { name: 'Medical Refrigerator', watts: 300, startingMultiplier: 4, type: 'inductive' as const },
];

// =====================================================
// FUEL CONSUMPTION RATES (Liters per kWh at load %)
// =====================================================
const FUEL_CONSUMPTION = {
  diesel: { 25: 0.30, 50: 0.26, 75: 0.24, 100: 0.28 },
  petrol: { 25: 0.45, 50: 0.38, 75: 0.35, 100: 0.40 },
  naturalGas: { 25: 0.35, 50: 0.30, 75: 0.28, 100: 0.32 },
  lpg: { 25: 0.38, 50: 0.32, 75: 0.30, 100: 0.34 },
};

// =====================================================
// FUEL PRICES (KES per Liter/m³)
// =====================================================
const FUEL_PRICES = {
  diesel: 180,
  petrol: 195,
  naturalGas: 85,
  lpg: 120,
};

// =====================================================
// DERATING FACTORS
// =====================================================
const ALTITUDE_DERATING = [
  { altitude: 0, factor: 1.00 },
  { altitude: 500, factor: 0.97 },
  { altitude: 1000, factor: 0.94 },
  { altitude: 1500, factor: 0.91 },
  { altitude: 2000, factor: 0.88 },
  { altitude: 2500, factor: 0.85 },
  { altitude: 3000, factor: 0.82 },
];

const TEMPERATURE_DERATING = [
  { temp: 25, factor: 1.00 },
  { temp: 30, factor: 0.98 },
  { temp: 35, factor: 0.96 },
  { temp: 40, factor: 0.94 },
  { temp: 45, factor: 0.91 },
  { temp: 50, factor: 0.88 },
];

/** 2026-12-06 (audit O9): the multi-fuel comparison is withdrawn (see where it is used). */
const FUEL_COMPARISON_SHOWN = false as boolean;

// =====================================================
// MAIN COMPONENT
// =====================================================
export default function AdvancedGeneratorCalculator() {
  // State
  const [activeTab, setActiveTab] = useState<'loads' | 'settings' | 'results' | 'comparison'>('loads');
  const [appliances, setAppliances] = useState<Appliance[]>([]);
  const [customAppliance, setCustomAppliance] = useState({
    name: '',
    watts: '',
    quantity: '1',
    startingMultiplier: '3',
    hoursPerDay: '8',
    priority: 'essential' as 'critical' | 'essential' | 'non-essential',
    type: 'inductive' as 'resistive' | 'inductive' | 'capacitive',
  });

  // Settings
  const [settings, setSettings] = useState({
    phase: 'three' as 'single' | 'three',
    voltage: 400,
    frequency: 50 as 50 | 60,
    powerFactor: 0.8,
    safetyMargin: 25,
    altitude: 1500,
    ambientTemp: 30,
    fuelType: 'diesel' as keyof typeof FUEL_CONSUMPTION,
    loadPercentage: 75,
    efficiency: 92,
    runHoursPerDay: 8,
    dieselPriceKesPerL: DIESEL_PRICE_SOURCE.kesPerL as number,
  });

  // Add appliance from preset
  const addPresetAppliance = (preset: typeof PRESET_APPLIANCES[0]) => {
    const newAppliance: Appliance = {
      id: `${Date.now()}-${Math.random()}`,
      name: preset.name,
      quantity: 1,
      watts: preset.watts,
      startingMultiplier: preset.startingMultiplier,
      hoursPerDay: 8,
      priority: 'essential',
      type: preset.type,
    };
    setAppliances([...appliances, newAppliance]);
  };

  // Add custom appliance
  const addCustomAppliance = () => {
    if (!customAppliance.name || !customAppliance.watts) return;

    const newAppliance: Appliance = {
      id: `${Date.now()}-${Math.random()}`,
      name: customAppliance.name,
      quantity: parseInt(customAppliance.quantity) || 1,
      watts: parseFloat(customAppliance.watts) || 0,
      startingMultiplier: parseFloat(customAppliance.startingMultiplier) || 1,
      hoursPerDay: parseFloat(customAppliance.hoursPerDay) || 8,
      priority: customAppliance.priority,
      type: customAppliance.type,
    };
    setAppliances([...appliances, newAppliance]);
    setCustomAppliance({
      name: '',
      watts: '',
      quantity: '1',
      startingMultiplier: '3',
      hoursPerDay: '8',
      priority: 'essential',
      type: 'inductive',
    });
  };

  // Update appliance
  const updateAppliance = (id: string, field: keyof Appliance, value: number | string) => {
    setAppliances(appliances.map(app =>
      app.id === id ? { ...app, [field]: value } : app
    ));
  };

  // Remove appliance
  const removeAppliance = (id: string) => {
    setAppliances(appliances.filter(app => app.id !== id));
  };

  // Calculate results
  // Independent audit 2026-12-06 (O5, O9): one margin; next size in the ladder (not +20 % and up to the next
  // 10 kVA); light-load warning; kVA against kVA; fuel at the ACTUAL load. The old inline arithmetic is replaced.
  const results = useMemo((): CalculationResults | null => {
    const r = sizeGenerator(appliances, {
      powerFactor: settings.powerFactor, safetyMargin: settings.safetyMargin, altitude_m: settings.altitude,
      ambientTemp_C: settings.ambientTemp, runHoursPerDay: settings.runHoursPerDay, dieselPriceKesPerL: settings.dieselPriceKesPerL,
    });
    return r ? { ...r, recommended: r.recommendedKVA ?? r.minimumKVA } : null;
  }, [appliances, settings]);

  /* Withdrawn 2026-12-06 (audit O5/O9), kept for the record and not used:
  const legacyResults = useMemo((): null => {
    if (appliances.length === 0) return null;

    // Calculate loads by priority
    const criticalLoad = appliances
      .filter(a => a.priority === 'critical')
      .reduce((sum, a) => sum + (a.watts * a.quantity), 0);
    const essentialLoad = appliances
      .filter(a => a.priority === 'essential')
      .reduce((sum, a) => sum + (a.watts * a.quantity), 0);
    const nonEssentialLoad = appliances
      .filter(a => a.priority === 'non-essential')
      .reduce((sum, a) => sum + (a.watts * a.quantity), 0);

    // Total running load (kW)
    const totalRunningLoad = appliances.reduce((sum, a) =>
      sum + (a.watts * a.quantity), 0) / 1000;

    // Total starting load (accounts for motor inrush currents)
    const maxStartingLoad = Math.max(...appliances.map(a =>
      a.watts * a.quantity * a.startingMultiplier
    )) / 1000;
    const totalStartingLoad = totalRunningLoad + maxStartingLoad -
      (Math.max(...appliances.map(a => a.watts * a.quantity)) / 1000);

    // Apparent power (kVA)
    const apparentPower = totalRunningLoad / results.powerFactorUsed;

    // Apply derating factors
    const altitudeFactor = ALTITUDE_DERATING.find(a => a.altitude >= settings.altitude)?.factor || 0.82;
    const tempFactor = TEMPERATURE_DERATING.find(t => t.temp >= settings.ambientTemp)?.factor || 0.88;
    const totalDerating = altitudeFactor * tempFactor;

    // Safety margin
    const safetyMultiplier = 1 + (settings.safetyMargin / 100);

    // Recommended size (minimum)
    const recommendedSize = Math.ceil((totalStartingLoad * safetyMultiplier) / (settings.powerFactor * totalDerating));

    // Optimal size (with headroom for future expansion)
    const optimalSize = Math.ceil(recommendedSize * 1.2 / 10) * 10; // Round to nearest 10kVA

    // Derated capacity
    const deratedCapacity = optimalSize * totalDerating;

    // Fuel consumption
    const fuelRate = FUEL_CONSUMPTION[settings.fuelType][settings.loadPercentage as keyof typeof FUEL_CONSUMPTION.diesel];
    const hourlyConsumption = totalRunningLoad * fuelRate;

    const fuelConsumption = {
      perHour: hourlyConsumption,
      perDay: hourlyConsumption * settings.runHoursPerDay,
      perWeek: hourlyConsumption * settings.runHoursPerDay * 7,
      perMonth: hourlyConsumption * settings.runHoursPerDay * 30,
    };

    // Operating cost
    const fuelPrice = FUEL_PRICES[settings.fuelType];
    const operatingCost = {
      perHour: fuelConsumption.perHour * fuelPrice,
      perDay: fuelConsumption.perDay * fuelPrice,
      perMonth: fuelConsumption.perMonth * fuelPrice,
    };

    return null;
  }, []);
  */

  return (
    <div className="bg-gray-900 rounded-xl border border-cyan-500/30 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-cyan-900/50 to-blue-900/50 p-4 border-b border-cyan-500/30">
        <h3 className="text-xl font-bold text-cyan-400 flex items-center gap-2">
          <span>⚡</span> Generator Sizing Calculator (planning estimate)
        </h3>
        <p className="text-gray-400 text-sm mt-1">
          Load analysis • one sizing margin • next common size • light-load check. A planning estimate: the supplier confirms the set.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-700">
        {[
          { id: 'loads', label: '📋 Load Entry', count: appliances.length },
          { id: 'settings', label: '⚙️ Settings' },
          { id: 'results', label: '📊 Results & Charts' },
          { id: 'comparison', label: '💰 Cost Analysis' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-cyan-500/20 text-cyan-400 border-b-2 border-cyan-500'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="ml-2 px-2 py-0.5 bg-cyan-500/30 rounded-full text-xs">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="p-4">
        <AnimatePresence mode="wait">
          {/* LOADS TAB */}
          {activeTab === 'loads' && (
            <motion.div
              key="loads"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Preset Appliances */}
              <div>
                <h4 className="text-sm font-bold text-cyan-400 mb-3">QUICK ADD - COMMON APPLIANCES</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                  {PRESET_APPLIANCES.map((preset, idx) => (
                    <button
                      key={idx}
                      onClick={() => addPresetAppliance(preset)}
                      className="p-2 text-left bg-gray-800 hover:bg-gray-700 border border-gray-600 rounded text-xs transition-colors"
                    >
                      <div className="text-white font-medium truncate">{preset.name}</div>
                      <div className="text-gray-400">{preset.watts}W</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Appliance Form */}
              <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                <h4 className="text-sm font-bold text-cyan-400 mb-3">ADD CUSTOM APPLIANCE</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Name</label>
                    <input
                      type="text"
                      value={customAppliance.name}
                      onChange={(e) => setCustomAppliance({...customAppliance, name: e.target.value})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white text-sm"
                      placeholder="e.g., Server"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Watts (W)</label>
                    <input
                      type="number"
                      value={customAppliance.watts}
                      onChange={(e) => setCustomAppliance({...customAppliance, watts: e.target.value})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white text-sm"
                      placeholder="1000"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Quantity</label>
                    <input
                      type="number"
                      value={customAppliance.quantity}
                      onChange={(e) => setCustomAppliance({...customAppliance, quantity: e.target.value})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white text-sm"
                      min="1"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Starting Multiplier</label>
                    <input
                      type="number"
                      step="0.5"
                      value={customAppliance.startingMultiplier}
                      onChange={(e) => setCustomAppliance({...customAppliance, startingMultiplier: e.target.value})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white text-sm"
                      placeholder="3"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 mb-3">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Hours/Day</label>
                    <input
                      type="number"
                      value={customAppliance.hoursPerDay}
                      onChange={(e) => setCustomAppliance({...customAppliance, hoursPerDay: e.target.value})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Priority</label>
                    <select
                      value={customAppliance.priority}
                      onChange={(e) => setCustomAppliance({...customAppliance, priority: e.target.value as 'critical' | 'essential' | 'non-essential'})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white text-sm"
                    >
                      <option value="critical">Critical</option>
                      <option value="essential">Essential</option>
                      <option value="non-essential">Non-Essential</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Load Type</label>
                    <select
                      value={customAppliance.type}
                      onChange={(e) => setCustomAppliance({...customAppliance, type: e.target.value as 'resistive' | 'inductive' | 'capacitive'})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white text-sm"
                    >
                      <option value="resistive">Resistive (Heaters)</option>
                      <option value="inductive">Inductive (Motors)</option>
                      <option value="capacitive">Capacitive</option>
                    </select>
                  </div>
                </div>
                <button
                  onClick={addCustomAppliance}
                  className="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-2 rounded font-bold transition-colors"
                >
                  + Add Appliance
                </button>
              </div>

              {/* Appliances List */}
              {appliances.length > 0 && (
                <div>
                  <h4 className="text-sm font-bold text-cyan-400 mb-3">CONNECTED LOADS ({appliances.length})</h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {appliances.map((app) => (
                      <div
                        key={app.id}
                        className={`flex items-center gap-3 p-3 rounded border ${
                          app.priority === 'critical' ? 'bg-red-900/20 border-red-500/30' :
                          app.priority === 'essential' ? 'bg-yellow-900/20 border-yellow-500/30' :
                          'bg-gray-800 border-gray-700'
                        }`}
                      >
                        <div className="flex-1">
                          <div className="text-white font-medium text-sm">{app.name}</div>
                          <div className="text-gray-400 text-xs">
                            {app.watts}W × {app.quantity} = {(app.watts * app.quantity / 1000).toFixed(2)}kW
                            <span className="mx-2">|</span>
                            Starting: {(app.watts * app.quantity * app.startingMultiplier / 1000).toFixed(2)}kW
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            value={app.quantity}
                            onChange={(e) => updateAppliance(app.id, 'quantity', parseInt(e.target.value) || 1)}
                            className="w-16 bg-black border border-gray-600 rounded px-2 py-1 text-white text-sm text-center"
                            min="1"
                          />
                          <select
                            value={app.priority}
                            onChange={(e) => updateAppliance(app.id, 'priority', e.target.value)}
                            className="bg-black border border-gray-600 rounded px-2 py-1 text-white text-xs"
                          >
                            <option value="critical">Critical</option>
                            <option value="essential">Essential</option>
                            <option value="non-essential">Non-Essential</option>
                          </select>
                          <button
                            onClick={() => removeAppliance(app.id)}
                            className="text-red-400 hover:text-red-300 p-1"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Phase & Voltage */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Phase Configuration</label>
                  <select
                    value={settings.phase}
                    onChange={(e) => setSettings({...settings, phase: e.target.value as 'single' | 'three'})}
                    className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white"
                  >
                    <option value="single">Single Phase</option>
                    <option value="three">Three Phase</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Voltage (V)</label>
                  <select
                    value={settings.voltage}
                    onChange={(e) => setSettings({...settings, voltage: parseInt(e.target.value)})}
                    className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white"
                  >
                    {settings.phase === 'single'
                      ? [120, 220, 230, 240].map(v => <option key={v} value={v}>{v}V</option>)
                      : [380, 400, 415, 480].map(v => <option key={v} value={v}>{v}V</option>)
                    }
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Frequency</label>
                  <select
                    value={settings.frequency}
                    onChange={(e) => setSettings({...settings, frequency: parseInt(e.target.value) as 50 | 60})}
                    className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white"
                  >
                    <option value={50}>50 Hz (Africa/Europe/Asia)</option>
                    <option value={60}>60 Hz (Americas)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Power Factor</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.5"
                    max="1"
                    value={settings.powerFactor}
                    onChange={(e) => setSettings({...settings, powerFactor: parseFloat(e.target.value)})}
                    className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white"
                  />
                </div>
              </div>

              {/* Derating Factors */}
              <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                <h4 className="text-sm font-bold text-yellow-400 mb-3">⚠️ DERATING FACTORS</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Altitude (m)</label>
                    <input
                      type="number"
                      value={settings.altitude}
                      onChange={(e) => setSettings({...settings, altitude: parseInt(e.target.value)})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white"
                    />
                    <div className="text-xs text-yellow-500 mt-1">
                      Derating: {results ? ((1 - results.altitudeFactor) * 100).toFixed(1) : '\u2014'}%
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Ambient Temp (°C)</label>
                    <input
                      type="number"
                      value={settings.ambientTemp}
                      onChange={(e) => setSettings({...settings, ambientTemp: parseInt(e.target.value)})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white"
                    />
                    <div className="text-xs text-yellow-500 mt-1">
                      Derating: {results ? ((1 - results.temperatureFactor) * 100).toFixed(1) : '\u2014'}%
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Safety Margin (%)</label>
                    <input
                      type="number"
                      min="10"
                      max="50"
                      value={settings.safetyMargin}
                      onChange={(e) => setSettings({...settings, safetyMargin: parseInt(e.target.value)})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  {/* "Efficiency (%)" input withdrawn 2026-12-06 (audit O9): it fed nothing but a gauge that echoed it as a result. */}
                </div>
                <p className="text-xs text-gray-500 mt-3">{DERATING_ASSUMPTION_LABEL}</p>
              </div>

              {/* Fuel & Operation */}
              <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                <h4 className="text-sm font-bold text-green-400 mb-3">⛽ FUEL & OPERATION</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Fuel Type</label>
                    {/* 2026-12-06 (audit O9): petrol, natural gas and LPG had unsourced prices and litre-per-kWh figures
                        (natural gas in litres), so only diesel is offered. The load % picker is withdrawn: fuel is now
                        estimated at the actual load on the recommended set. */}
                    <div className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white">Diesel</div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Diesel price (KES/L)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={Number.isFinite(settings.dieselPriceKesPerL) ? settings.dieselPriceKesPerL : ''}
                      onChange={(e) => setSettings({...settings, dieselPriceKesPerL: parseFloat(e.target.value)})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white"
                    />
                    <div className="text-xs text-gray-500 mt-1">Default KES {DIESEL_PRICE_SOURCE.kesPerL}: {DIESEL_PRICE_SOURCE.label} ({DIESEL_PRICE_SOURCE.basis}) Enter your own price.</div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Run Hours/Day</label>
                    <input
                      type="number"
                      min="1"
                      max="24"
                      value={settings.runHoursPerDay}
                      onChange={(e) => setSettings({...settings, runHoursPerDay: parseInt(e.target.value)})}
                      className="w-full bg-black border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* RESULTS TAB WITH CHART.JS */}
          {activeTab === 'results' && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {results ? (
                <>
                  {/* CIRCULAR PRESSURE GAUGES */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {/* kVA against kVA (audit O5: it divided kW by kVA). The Efficiency gauge echoed an input (O9); replaced. */}
                    <CircularGauge
                      label="Running load (% of rating)"
                      value={results.loadPct ?? 0}
                      max={100}
                      unit="%"
                      color="from-cyan-500 to-blue-600"
                    />
                    <CircularGauge
                      label="Peak start (% of rating)"
                      value={results.startPct ?? 0}
                      max={150}
                      unit="%"
                      color="from-green-500 to-emerald-600"
                    />
                    <CircularGauge
                      label="Power Factor (your input)"
                      value={results.powerFactorUsed * 100}
                      max={100}
                      unit="%"
                      color="from-purple-500 to-pink-600"
                    />
                    <CircularGauge
                      label="Safety Margin (your input)"
                      value={results.safetyMarginUsed}
                      max={50}
                      unit="%"
                      color="from-orange-500 to-red-600"
                    />
                  </div>

                  {/* Main Sizing Results */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-gradient-to-br from-cyan-900/50 to-blue-900/50 rounded-lg p-4 border border-cyan-500/30 text-center">
                      <div className="text-3xl font-bold text-cyan-400">{fmt(results.runningKW, 1)}</div>
                      <div className="text-xs text-gray-400">Total Running Load (kW)</div>
                    </div>
                    <div className="bg-gradient-to-br from-orange-900/50 to-red-900/50 rounded-lg p-4 border border-orange-500/30 text-center">
                      <div className="text-3xl font-bold text-orange-400">{fmt(results.peakStartKW, 1)}</div>
                      <div className="text-xs text-gray-400">Peak Starting Load (kW, largest motor starting)</div>
                    </div>
                    <div className="bg-gradient-to-br from-green-900/50 to-teal-900/50 rounded-lg p-4 border border-green-500/30 text-center">
                      <div className="text-3xl font-bold text-green-400">{fmt(results.minimumKVA)}</div>
                      <div className="text-xs text-gray-400">Minimum Size (kVA, with your margin)</div>
                    </div>
                    <div className="bg-gradient-to-br from-purple-900/50 to-pink-900/50 rounded-lg p-4 border border-purple-500/30 text-center">
                      <div className="text-3xl font-bold text-purple-400">{results.recommendedKVA ?? 'Over 3,000'}</div>
                      <div className="text-xs text-gray-400">Recommended Size (kVA, next size up)</div>
                    </div>
                  </div>

                  {results.warnings.length > 0 && (
                    <div className="bg-amber-900/30 rounded-lg p-4 border border-amber-500/40 text-sm text-amber-200 space-y-2" role="alert">
                      {results.warnings.map((w) => <p key={w}>{w}</p>)}
                    </div>
                  )}
                  {results.notes.length > 0 && (
                    <div className="text-xs text-gray-400 space-y-1">{results.notes.map((n) => <p key={n}>{n}</p>)}</div>
                  )}

                  {/* CHART.JS VISUALIZATIONS */}
                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Load Distribution Doughnut */}
                    <ChartCard title="Load Distribution by Priority" icon="⚡">
                      <Doughnut
                        data={{
                          labels: ['Critical Load (kVA)', 'Essential Load (kVA)', 'Non-Essential Load (kVA)', 'Reserve Capacity (kVA)'],
                          datasets: [{
                            data: [
                              results.priority.critical / results.powerFactorUsed,
                              results.priority.essential / results.powerFactorUsed,
                              results.priority.nonEssential / results.powerFactorUsed,
                              Math.max(0, results.recommended - results.runningKVA)
                            ],
                            backgroundColor: [
                              'rgba(239, 68, 68, 0.8)',
                              'rgba(251, 191, 36, 0.8)',
                              'rgba(156, 163, 175, 0.8)',
                              'rgba(34, 197, 94, 0.8)'
                            ],
                            borderColor: [
                              'rgb(239, 68, 68)',
                              'rgb(251, 191, 36)',
                              'rgb(156, 163, 175)',
                              'rgb(34, 197, 94)'
                            ],
                            borderWidth: 2
                          }]
                        }}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: {
                              position: 'bottom',
                              labels: { color: '#ffffff', padding: 10, font: { size: 11 } }
                            }
                          }
                        }}
                      />
                    </ChartCard>

                    {/* Fuel Consumption Bar Chart */}
                    <ChartCard title="Fuel Consumption Projection" icon="⛽">
                      <Bar
                        data={{
                          labels: ['Per Hour', 'Per Day', 'Per Week', 'Per Month'],
                          datasets: [{
                            label: 'Liters',
                            data: [
                              results.fuelLPerHour ?? 0,
                              results.fuelLPerDay ?? 0,
                              (results.fuelLPerDay ?? 0) * 7,
                              results.fuelLPerMonth ?? 0
                            ],
                            backgroundColor: 'rgba(251, 191, 36, 0.8)',
                            borderColor: 'rgb(251, 191, 36)',
                            borderWidth: 2
                          }]
                        }}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: { labels: { color: '#ffffff' } }
                          },
                          scales: {
                            y: {
                              grid: { color: 'rgba(255,255,255,0.1)' },
                              ticks: { color: '#9ca3af' }
                            },
                            x: {
                              grid: { color: 'rgba(255,255,255,0.1)' },
                              ticks: { color: '#9ca3af' }
                            }
                          }
                        }}
                      />
                    </ChartCard>

                    {/* Operating Cost Line Chart */}
                    <ChartCard title="12-Month Operating Cost Projection" icon="💰">
                      <Line
                        data={{
                          labels: Array.from({ length: 12 }, (_, i) => `Month ${i + 1}`),
                          datasets: [{
                            label: 'Monthly Cost (KES)',
                            data: Array.from({ length: 12 }, () => results.costKesPerMonth ?? 0),
                            borderColor: 'rgb(239, 68, 68)',
                            backgroundColor: 'rgba(239, 68, 68, 0.1)',
                            fill: true,
                            tension: 0.4
                          }, {
                            label: 'Cumulative Cost (KES)',
                            data: Array.from({ length: 12 }, (_, i) => (results.costKesPerMonth ?? 0) * (i + 1)),
                            borderColor: 'rgb(251, 191, 36)',
                            backgroundColor: 'rgba(251, 191, 36, 0.1)',
                            fill: true,
                            tension: 0.4
                          }]
                        }}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: { labels: { color: '#ffffff', font: { size: 11 } } }
                          },
                          scales: {
                            y: {
                              grid: { color: 'rgba(255,255,255,0.1)' },
                              ticks: {
                                color: '#9ca3af',
                                callback: (value) => `KES ${(Number(value) / 1000).toFixed(0)}K`
                              }
                            },
                            x: {
                              grid: { color: 'rgba(255,255,255,0.1)' },
                              ticks: { color: '#9ca3af', font: { size: 10 } }
                            }
                          }
                        }}
                      />
                    </ChartCard>

                    {/* Load Type Radar Chart */}
                    <ChartCard title="Load Analysis Radar" icon="📊">
                      <Radar
                        data={{
                          labels: ['Running Load', 'Starting Load', 'Critical Load', 'Essential Load', 'Reserve Capacity'],
                          datasets: [{
                            label: '% of the recommended rating (kVA)',
                            data: [
                              results.loadPct ?? 0,
                              results.startPct ?? 0,
                              (results.priority.critical / results.powerFactorUsed / results.recommended) * 100,
                              (results.priority.essential / results.powerFactorUsed / results.recommended) * 100,
                              Math.max(0, 100 - (results.loadPct ?? 0)),
                            ],
                            backgroundColor: 'rgba(6, 182, 212, 0.2)',
                            borderColor: 'rgb(6, 182, 212)',
                            borderWidth: 2,
                            pointBackgroundColor: 'rgb(6, 182, 212)',
                            pointBorderColor: '#fff',
                            pointHoverBackgroundColor: '#fff',
                            pointHoverBorderColor: 'rgb(6, 182, 212)'
                          }]
                        }}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: { labels: { color: '#ffffff' } }
                          },
                          scales: {
                            r: {
                              grid: { color: 'rgba(255,255,255,0.1)' },
                              ticks: { color: '#9ca3af', backdropColor: 'transparent' },
                              pointLabels: { color: '#ffffff', font: { size: 10 } }
                            }
                          }
                        }}
                      />
                    </ChartCard>
                  </div>

                  {/* Generator Recommendation */}
                  <div className="bg-gradient-to-r from-green-900/30 to-cyan-900/30 rounded-lg p-4 border border-green-500/30">
                    <h4 className="text-lg font-bold text-green-400 mb-2">✅ RECOMMENDED GENERATOR</h4>
                    <div className="text-2xl font-bold text-white mb-2">
                      {results.recommendedKVA != null ? `${results.recommendedKVA} kVA` : 'Over 3,000 kVA: several sets or a project design'} {settings.phase === 'three' ? 'Three-Phase' : 'Single-Phase'} Generator
                    </div>
                    <p className="text-gray-400 text-sm">
                      The next common size above the {results.minimumKVA} kVA minimum: your {fmt(results.runningKW, 1)} kW running load and the largest motor start
                      ({fmt(results.peakStartKW, 1)} kW peak) with one {results.safetyMarginUsed}% margin, derated for {settings.altitude} m and {settings.ambientTemp}°C.
                      Running load is about {fmt(results.loadPct)}% of this rating{results.lightLoad ? `, below the ${LIGHT_LOAD_PCT}% light-load guide (see the warning above)` : ''}.
                      Planning estimate: the supplier confirms the size against the set&apos;s own ratings and motor-starting capability.
                    </p>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-gray-400">
                  <div className="text-5xl mb-4">📋</div>
                  <div className="text-lg">Add appliances in the &quot;Load Entry&quot; tab to see results</div>
                </div>
              )}
            </motion.div>
          )}

          {/* COST ANALYSIS TAB */}
          {activeTab === 'comparison' && (
            <motion.div
              key="comparison"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {results ? (
                <>
                  {/* Fuel Consumption */}
                  <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                    <h4 className="text-sm font-bold text-yellow-400 mb-3">⛽ FUEL CONSUMPTION PROJECTION</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-yellow-400">{fmt(results.fuelLPerHour, 2)}</div>
                        <div className="text-xs text-gray-400">Liters/Hour</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-yellow-400">{fmt(results.fuelLPerDay, 1)}</div>
                        <div className="text-xs text-gray-400">Liters/Day</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-yellow-400">{fmt(results.fuelLPerDay == null ? null : results.fuelLPerDay * 7)}</div>
                        <div className="text-xs text-gray-400">Liters/Week</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-yellow-400">{fmt(results.fuelLPerMonth)}</div>
                        <div className="text-xs text-gray-400">Liters/Month</div>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-3">At the actual load (about {fmt(results.loadPct)}% of {results.recommended} kVA), {fmt(results.fuelLPerKWh, 2)} L/kWh. {FUEL_ASSUMPTION_LABEL}</p>
                  </div>

                  {/* Operating Costs */}
                  <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                    <h4 className="text-sm font-bold text-green-400 mb-3">💰 FUEL COST ESTIMATE (DIESEL, KES {fmt(settings.dieselPriceKesPerL, 2)}/L)</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-green-900/20 rounded-lg p-4 text-center border border-green-500/30">
                        <div className="text-2xl font-bold text-green-400">KES {fmt(results.costKesPerHour)}</div>
                        <div className="text-xs text-gray-400">Cost per Hour</div>
                      </div>
                      <div className="bg-green-900/20 rounded-lg p-4 text-center border border-green-500/30">
                        <div className="text-2xl font-bold text-green-400">KES {fmt(results.costKesPerDay)}</div>
                        <div className="text-xs text-gray-400">Cost per Day</div>
                      </div>
                      <div className="bg-green-900/20 rounded-lg p-4 text-center border border-green-500/30">
                        <div className="text-2xl font-bold text-green-400">KES {fmt(results.costKesPerMonth)}</div>
                        <div className="text-xs text-gray-400">Cost per Month</div>
                      </div>
                    </div>
                  </div>

                  {/* Fuel Type Comparison withdrawn 2026-12-06 (audit O9): unsourced petrol, gas and LPG prices and
                      unit-inconsistent consumption figures. Kept in the source, not rendered. */}
                  {FUEL_COMPARISON_SHOWN && results.runningKW > 0 && (
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                      <h4 className="text-sm font-bold text-cyan-400 mb-3">📊 FUEL TYPE COMPARISON (Monthly Cost)</h4>
                      <div className="space-y-3">
                        {Object.entries(FUEL_CONSUMPTION).map(([fuelType, rates]) => {
                          const rate = rates[settings.loadPercentage as keyof typeof rates];
                          const monthlyConsumption = results.runningKW * rate * settings.runHoursPerDay * 30;
                          const monthlyCost = monthlyConsumption * FUEL_PRICES[fuelType as keyof typeof FUEL_PRICES];
                          const isSelected = fuelType === settings.fuelType;

                          return (
                            <div
                              key={fuelType}
                              className={`flex items-center justify-between p-3 rounded-lg ${
                                isSelected ? 'bg-cyan-900/30 border border-cyan-500/30' : 'bg-gray-700/30'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <span className="text-2xl">
                                  {fuelType === 'diesel' ? '🛢️' : fuelType === 'petrol' ? '⛽' : fuelType === 'naturalGas' ? '🔥' : '💨'}
                                </span>
                                <div>
                                  <div className="text-white font-medium capitalize">{fuelType.replace(/([A-Z])/g, ' $1')}</div>
                                  <div className="text-xs text-gray-400">{monthlyConsumption.toFixed(0)} L/month</div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className={`text-lg font-bold ${isSelected ? 'text-cyan-400' : 'text-white'}`}>
                                  KES {monthlyCost.toLocaleString()}
                                </div>
                                {isSelected && <span className="text-xs text-cyan-400">✓ Selected</span>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <ChartCard title="Fuel Cost Comparison" icon="💵">
                      <Doughnut
                        data={{
                          labels: Object.keys(FUEL_CONSUMPTION).map(f => f.replace(/([A-Z])/g, ' $1')),
                          datasets: [{
                            data: Object.entries(FUEL_CONSUMPTION).map(([fuelType, rates]) => {
                              const rate = rates[settings.loadPercentage as keyof typeof rates];
                              const monthlyConsumption = results.runningKW * rate * settings.runHoursPerDay * 30;
                              return monthlyConsumption * FUEL_PRICES[fuelType as keyof typeof FUEL_PRICES];
                            }),
                            backgroundColor: [
                              'rgba(251, 191, 36, 0.8)',
                              'rgba(239, 68, 68, 0.8)',
                              'rgba(34, 197, 94, 0.8)',
                              'rgba(59, 130, 246, 0.8)'
                            ],
                            borderColor: [
                              'rgb(251, 191, 36)',
                              'rgb(239, 68, 68)',
                              'rgb(34, 197, 94)',
                              'rgb(59, 130, 246)'
                            ],
                            borderWidth: 2
                          }]
                        }}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: {
                              position: 'bottom',
                              labels: { color: '#ffffff', padding: 10, font: { size: 11 } }
                            }
                          }
                        }}
                      />
                    </ChartCard>
                  </div>
                  )}

                  {/* Compliance Note */}
                  <div className="bg-blue-900/20 rounded-lg p-4 border border-blue-500/30">
                    <h4 className="text-sm font-bold text-blue-400 mb-2">⚡ SAFETY & COMPLIANCE</h4>
                    <ul className="text-sm text-gray-400 space-y-1">
                      {/* Research 2026-12-06: the old lines said "breakers rated at 125% of generator capacity" (a breaker
                          above the alternator's rating does not protect it from overload; the 115% figure in NEC 445.13(A)
                          is for the conductors to the generator's own protective device) and cited "KEBS KS 1347", which is
                          the Kenya Standard for metric steel tape measures (Standards Order, LN 111 of 2014), and IEEE 446,
                          withdrawn on 25 March 2021. */}
                      <li>• Overload protection: the generator&apos;s main breaker is matched to the alternator&apos;s rated current and set by the manufacturer, so it trips before the alternator overheats. Never fit a larger breaker. Cables from the alternator to that breaker are rated for at least 115% of the nameplate current (NEC 445.13(A)).</li>
                      <li>• Additional protection: a residual current device (RCD) of 30 mA or less on socket-outlet circuits up to 32 A (IEC 60364-4-41, 411.3.3)</li>
                      <li>• Reference: IEC 60364-5-55 clause 551 (low-voltage generating sets); IEC 60364-4-41 (protection against electric shock)</li>
                      <li>• Synchronization: Required if connecting multiple generators (DSE/ComAp controllers)</li>
                    </ul>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-gray-400">
                  <div className="text-5xl mb-4">💰</div>
                  <div className="text-lg">Add appliances to see cost analysis</div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Quick Summary Footer */}
      {results && (
        <div className="bg-gray-800 border-t border-gray-700 p-4 flex items-center justify-between text-sm">
          <div className="flex gap-6">
            <span className="text-gray-400">Total Load: <span className="text-cyan-400 font-bold">{fmt(results.runningKW, 1)} kW</span></span>
            <span className="text-gray-400">Recommended: <span className="text-green-400 font-bold">{results.recommendedKVA != null ? `${results.recommendedKVA} kVA` : 'over 3,000 kVA'}</span></span>
          </div>
          <a
            href={`https://wa.me/254768860665?text=I%20need%20a%20quote%20for%20a%20${results.recommended}kVA%20generator`}
            target="_blank"
            className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded font-bold"
          >
            📱 Get Quote on WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}

// =====================================================
// CIRCULAR GAUGE COMPONENT (SVG-BASED PRESSURE METER)
// =====================================================
function CircularGauge({ label, value, max, unit, color }: { label: string; value: number; max: number; unit: string; color: string }) {
  const percentage = Math.min((value / max) * 100, 100);
  const circumference = 2 * Math.PI * 85;
  const offset = circumference * (1 - percentage / 100);

  return (
    <div className="bg-gray-800/50 backdrop-blur-xl rounded-xl p-4 border border-gray-700">
      <div className="relative w-full aspect-square">
        <svg viewBox="0 0 200 200" className="transform -rotate-90">
          <circle
            cx="100"
            cy="100"
            r="85"
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="12"
          />
          <circle
            cx="100"
            cy="100"
            r="85"
            fill="none"
            stroke="url(#gradient)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" className={`bg-gradient-to-r ${color}`} stopColor={color.split(' ')[1]} />
              <stop offset="100%" className={`bg-gradient-to-r ${color}`} stopColor={color.split(' ')[3]} />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex items-center justify-center flex-col">
          <span className="text-3xl font-bold bg-gradient-to-r ${color} bg-clip-text text-transparent">
            {value.toFixed(1)}{unit}
          </span>
          <span className="text-xs text-gray-400 mt-1">{label}</span>
        </div>
      </div>
    </div>
  );
}

// =====================================================
// CHART CARD WRAPPER COMPONENT
// =====================================================
function ChartCard({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="bg-gray-800/50 backdrop-blur-xl rounded-xl p-4 border border-gray-700">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl">{icon}</span>
        <h3 className="text-sm font-bold text-white">{title}</h3>
      </div>
      <div className="h-64">
        {children}
      </div>
    </div>
  );
}
