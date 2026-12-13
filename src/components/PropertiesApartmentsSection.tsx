import { useState } from 'react';
import { Building2, Plus, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import { formatRwf, OCCUPANCY_LABELS } from '../lib/format';
import type { OccupancyStatus, Property, WorkspaceSnapshot } from '../types/estate';

interface PropertiesApartmentsSectionProps {
  mode: 'properties' | 'apartments';
  workspace: WorkspaceSnapshot;
  onWorkspaceUpdate: (ws: WorkspaceSnapshot) => void;
}

const PROPERTY_IMAGE_OPTIONS = [
  { label: 'Remera Limestone Facade', url: '/src/assets/images/estate_kigali_heights_1797118892975.jpg' },
  { label: 'East Park Multi-Building', url: '/src/assets/images/estate_east_park_1797118892795.jpg' },
  { label: 'Gwiza Courtyard Terraces', url: '/src/assets/images/estate_gwiza_courtyard_1797118893459.jpg' },
  { label: 'Twilight Gated Estate', url: '/src/assets/images/estate_hero_aerial_1797118893622.jpg' },
  { label: 'Executive Suite Interior', url: '/src/assets/images/apartment_interior_suite_1797118893797.jpg' },
];

export function PropertiesApartmentsSection({
  mode,
  workspace,
  onWorkspaceUpdate,
}: PropertiesApartmentsSectionProps) {
  const canManage = ['super_admin', 'property_owner', 'estate_manager', 'landlord'].includes(workspace.user.role);
  const canRegisterProperty = ['super_admin', 'property_owner', 'estate_manager'].includes(workspace.user.role);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [propertyFilter, setPropertyFilter] = useState<string>('all');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  const [showAddProperty, setShowAddProperty] = useState(false);
  const [showAddApartment, setShowAddApartment] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add Property form state
  const [propName, setPropName] = useState('');
  const [propCode, setPropCode] = useState('');
  const [propLocation, setPropLocation] = useState('');
  const [propDistrict, setPropDistrict] = useState('Gasabo');
  const [propSector, setPropSector] = useState('Remera');
  const [propBuildings, setPropBuildings] = useState(2);
  const [propFloors, setPropFloors] = useState(4);
  const [propUnits, setPropUnits] = useState(24);
  const [propImage, setPropImage] = useState(PROPERTY_IMAGE_OPTIONS[0].url);

  // Add Apartment form state
  const [aptPropId, setAptPropId] = useState(workspace.properties[0]?.id ?? '');
  const [aptBuilding, setAptBuilding] = useState('Block A');
  const [aptNumber, setAptNumber] = useState('');
  const [aptFloor, setAptFloor] = useState(1);
  const [aptBedrooms, setAptBedrooms] = useState(2);
  const [aptBathrooms, setAptBathrooms] = useState(2);
  const [aptSize, setAptSize] = useState(105);
  const [aptRent, setAptRent] = useState(550000);
  const [aptElMeter, setAptElMeter] = useState('');
  const [aptWaterMeter, setAptWaterMeter] = useState('');
  const [aptParking, setAptParking] = useState('P-01');

  async function handleCreateProperty(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.createProperty({
        name: propName,
        code: propCode,
        location: propLocation,
        district: propDistrict,
        sector: propSector,
        buildingsCount: propBuildings,
        totalFloors: propFloors,
        totalApartments: propUnits,
        ownerName: workspace.user.name,
        managerName: workspace.user.name,
        imageUrl: propImage,
      });
      onWorkspaceUpdate(res.workspace);
      setShowAddProperty(false);
      setPropName('');
      setPropCode('');
      setPropLocation('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register property');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateApartment(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.createApartment({
        propertyId: aptPropId || workspace.properties[0]?.id,
        buildingName: aptBuilding,
        apartmentNumber: aptNumber,
        floorNumber: aptFloor,
        bedrooms: aptBedrooms,
        bathrooms: aptBathrooms,
        sizeSqm: aptSize,
        monthlyRentRwf: aptRent,
        status: 'available',
        electricityMeter: aptElMeter,
        waterMeter: aptWaterMeter,
        parkingSlot: aptParking,
      });
      onWorkspaceUpdate(res.workspace);
      setShowAddApartment(false);
      setAptNumber('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create apartment');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(apartmentId: string, status: OccupancyStatus) {
    try {
      const res = await api.updateApartmentStatus(apartmentId, status);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    }
  }

  if (mode === 'properties') {
    const filteredProperties = workspace.properties.filter((p) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.sector.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search estate name, code, district or sector..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
            />
          </div>

          {canRegisterProperty && (
            <button
              type="button"
              onClick={() => setShowAddProperty(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] hover:bg-[#132D52] text-white text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Register Property
            </button>
          )}
        </div>

        {error && (
          <div className="px-4 py-2.5 bg-red-50 border border-red-200 text-red-800 text-xs rounded-md">{error}</div>
        )}

        {filteredProperties.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
            <Building2 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-[#0B1F3A]">No Properties Found</h3>
            <p className="text-xs text-slate-500 mt-1">Register your first residential estate or apartment building.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProperties.map((prop) => {
              const linkedUnits = workspace.apartments.filter((a) => a.propertyId === prop.id);
              const occupiedCount = linkedUnits.filter((a) => a.status === 'occupied').length;
              return (
                <div
                  key={prop.id}
                  onClick={() => setSelectedProperty(prop)}
                  className="bg-white border border-slate-200 hover:border-[#0B1F3A] rounded-lg overflow-hidden cursor-pointer transition-colors flex flex-col"
                >
                  <div className="aspect-4/3 bg-slate-100 overflow-hidden">
                    <img
                      src={prop.imageUrl}
                      alt={prop.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-xs text-[#9A6F08] font-medium">
                        <span className="font-mono">{prop.code}</span> · {prop.district}, {prop.sector}
                      </div>
                      <h3 className="text-base font-semibold text-[#0B1F3A] mt-1">{prop.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{prop.location}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <div className="text-slate-400">Buildings</div>
                        <div className="font-mono tabular-nums font-semibold text-[#0B1F3A]">
                          {prop.buildingsCount}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Floors</div>
                        <div className="font-mono tabular-nums font-semibold text-[#0B1F3A]">{prop.totalFloors}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Units</div>
                        <div className="font-mono tabular-nums font-semibold text-[#0B1F3A]">
                          {occupiedCount}/{prop.totalApartments}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Property Detail Drawer Modal */}
        {selectedProperty && (
          <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full max-h-[85vh] overflow-y-auto">
              <div className="aspect-16/9 bg-slate-100 relative">
                <img
                  src={selectedProperty.imageUrl}
                  alt={selectedProperty.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSelectedProperty(null)}
                  className="absolute top-3 right-3 p-2 bg-[#0B1F3A]/80 text-white rounded-md hover:bg-[#0B1F3A]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-5">
                <div>
                  <div className="text-xs text-[#9A6F08] font-medium">
                    {selectedProperty.code} · {selectedProperty.district} District · {selectedProperty.sector} Sector
                  </div>
                  <h3 className="text-xl font-bold text-[#0B1F3A] mt-1">{selectedProperty.name}</h3>
                  <p className="text-sm text-slate-600 mt-1">{selectedProperty.location}</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-200 text-xs">
                  <div>
                    <div className="text-slate-500">Property Owner</div>
                    <div className="font-medium text-[#0B1F3A] mt-0.5">{selectedProperty.ownerName}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Estate Manager</div>
                    <div className="font-medium text-[#0B1F3A] mt-0.5">{selectedProperty.managerName}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Buildings / Floors</div>
                    <div className="font-mono tabular-nums font-medium text-[#0B1F3A] mt-0.5">
                      {selectedProperty.buildingsCount} / {selectedProperty.totalFloors}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Total Capacity</div>
                    <div className="font-mono tabular-nums font-medium text-[#0B1F3A] mt-0.5">
                      {selectedProperty.totalApartments} apartments
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-[#0B1F3A] mb-3">Registered Units in This Estate</h4>
                  {workspace.apartments.filter((a) => a.propertyId === selectedProperty.id).length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No individual apartments registered under this estate yet. Switch to the Apartments tab to add units.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                      {workspace.apartments
                        .filter((a) => a.propertyId === selectedProperty.id)
                        .map((unit) => (
                          <div key={unit.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                            <div>
                              <span className="font-semibold text-[#0B1F3A]">Unit {unit.apartmentNumber}</span>
                              <span className="text-slate-500">
                                {' '}
                                · {unit.buildingName} · Floor {unit.floorNumber} · {unit.bedrooms}BR
                              </span>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="font-mono tabular-nums font-medium text-[#0B1F3A]">
                                {formatRwf(unit.monthlyRentRwf)}
                              </span>
                              <span className="text-slate-600">{OCCUPANCY_LABELS[unit.status]}</span>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Register Property Modal */}
        {showAddProperty && (
          <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-[#0B1F3A]">Register Residential Estate</h3>
                <button type="button" onClick={() => setShowAddProperty(false)} className="p-1 text-slate-500 hover:text-[#0B1F3A]">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCreateProperty} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Property Name</label>
                    <input
                      type="text"
                      required
                      value={propName}
                      onChange={(e) => setPropName(e.target.value)}
                      placeholder="Nyarutarama Heights"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Property ID Code</label>
                    <input
                      type="text"
                      value={propCode}
                      onChange={(e) => setPropCode(e.target.value)}
                      placeholder="EST-KGL-013"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Street / Location</label>
                  <input
                    type="text"
                    required
                    value={propLocation}
                    onChange={(e) => setPropLocation(e.target.value)}
                    placeholder="KG 15 Ave, Kigali"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">District</label>
                    <input
                      type="text"
                      value={propDistrict}
                      onChange={(e) => setPropDistrict(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Sector</label>
                    <input
                      type="text"
                      value={propSector}
                      onChange={(e) => setPropSector(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Buildings</label>
                    <input
                      type="number"
                      min={1}
                      value={propBuildings}
                      onChange={(e) => setPropBuildings(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Total Floors</label>
                    <input
                      type="number"
                      min={1}
                      value={propFloors}
                      onChange={(e) => setPropFloors(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Apartments</label>
                    <input
                      type="number"
                      min={1}
                      value={propUnits}
                      onChange={(e) => setPropUnits(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Property Photograph</label>
                  <select
                    value={propImage}
                    onChange={(e) => setPropImage(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {PROPERTY_IMAGE_OPTIONS.map((opt) => (
                      <option key={opt.url} value={opt.url}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="pt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddProperty(false)}
                    className="px-4 py-2 border border-slate-300 text-xs font-medium text-slate-700 rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md"
                  >
                    {submitting ? 'Saving...' : 'Save Property'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Apartments View
  const filteredApartments = workspace.apartments.filter((apt) => {
    if (statusFilter !== 'all' && apt.status !== statusFilter) return false;
    if (propertyFilter !== 'all' && apt.propertyId !== propertyFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      apt.apartmentNumber.toLowerCase().includes(q) ||
      apt.buildingName.toLowerCase().includes(q) ||
      apt.electricityMeter.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[210px] flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search unit #, building, meter..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md"
            />
          </div>

          <select
            value={propertyFilter}
            onChange={(e) => setPropertyFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md"
          >
            <option value="all">All Properties</option>
            {workspace.properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-md">
            {(['all', 'occupied', 'available', 'reserved', 'under_maintenance'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {st === 'all' ? 'All' : OCCUPANCY_LABELS[st]}
              </button>
            ))}
          </div>
        </div>

        {canManage && workspace.properties.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setAptPropId(workspace.properties[0]?.id ?? '');
              setShowAddApartment(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] hover:bg-[#132D52] text-white text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Apartment
          </button>
        )}
      </div>

      {error && (
        <div className="px-4 py-2.5 bg-red-50 border border-red-200 text-red-800 text-xs rounded-md">{error}</div>
      )}

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F4F6F9] text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Unit</th>
                <th className="py-3 px-4">Property &amp; Building</th>
                <th className="py-3 px-4">Layout</th>
                <th className="py-3 px-4">Meters &amp; Parking</th>
                <th className="py-3 px-4 text-right">Monthly Rent</th>
                <th className="py-3 px-4">Occupancy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredApartments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                    No apartments match the active filters.
                  </td>
                </tr>
              ) : (
                filteredApartments.map((apt) => {
                  const prop = workspace.properties.find((p) => p.id === apt.propertyId);
                  const tenant = workspace.tenants.find((t) => t.apartmentId === apt.id);
                  const statusTextClass =
                    apt.status === 'occupied'
                      ? 'text-[#0B1F3A] font-medium'
                      : apt.status === 'available'
                        ? 'text-[#15803D] font-medium'
                        : apt.status === 'reserved'
                          ? 'text-[#9A6F08] font-medium'
                          : 'text-[#B91C1C] font-medium';
                  return (
                    <tr key={apt.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#0B1F3A]">Unit {apt.apartmentNumber}</div>
                        <div className="text-xs text-slate-500">Floor {apt.floorNumber}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-[#0B1F3A] font-medium">{prop?.name ?? 'Estate'}</div>
                        <div className="text-xs text-slate-500">
                          {apt.buildingName}
                          {tenant ? ` · Tenant: ${tenant.fullName}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <span className="font-mono tabular-nums">
                          {apt.bedrooms}BR / {apt.bathrooms}BA
                        </span>{' '}
                        · <span className="font-mono tabular-nums">{apt.sizeSqm} m²</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 font-mono">
                        <div>EL: {apt.electricityMeter || '—'}</div>
                        <div>
                          W: {apt.waterMeter || '—'} · {apt.parkingSlot}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                        {formatRwf(apt.monthlyRentRwf)}
                      </td>
                      <td className="py-3 px-4">
                        {canManage ? (
                          <select
                            aria-label={`Occupancy status for ${apt.apartmentNumber}`}
                            value={apt.status}
                            onChange={(e) => handleStatusChange(apt.id, e.target.value as OccupancyStatus)}
                            className={`text-xs bg-transparent border border-slate-200 rounded-md px-2 py-1 ${statusTextClass}`}
                          >
                            <option value="available">Available</option>
                            <option value="occupied">Occupied</option>
                            <option value="reserved">Reserved</option>
                            <option value="under_maintenance">Under Maintenance</option>
                          </select>
                        ) : (
                          <span className={`text-xs ${statusTextClass}`}>{OCCUPANCY_LABELS[apt.status]}</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Apartment Modal */}
      {showAddApartment && (
        <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#0B1F3A]">Add Apartment Unit</h3>
              <button type="button" onClick={() => setShowAddApartment(false)} className="p-1 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateApartment} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Estate Property</label>
                <select
                  value={aptPropId}
                  onChange={(e) => setAptPropId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  {workspace.properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Building</label>
                  <input
                    type="text"
                    required
                    value={aptBuilding}
                    onChange={(e) => setAptBuilding(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit Number</label>
                  <input
                    type="text"
                    required
                    value={aptNumber}
                    onChange={(e) => setAptNumber(e.target.value)}
                    placeholder="B-401"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Floor</label>
                  <input
                    type="number"
                    min={0}
                    value={aptFloor}
                    onChange={(e) => setAptFloor(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Beds</label>
                  <input
                    type="number"
                    min={0}
                    value={aptBedrooms}
                    onChange={(e) => setAptBedrooms(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Baths</label>
                  <input
                    type="number"
                    min={1}
                    value={aptBathrooms}
                    onChange={(e) => setAptBathrooms(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Size m²</label>
                  <input
                    type="number"
                    min={15}
                    value={aptSize}
                    onChange={(e) => setAptSize(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Rent (RWF)</label>
                  <input
                    type="number"
                    min={10000}
                    step={5000}
                    value={aptRent}
                    onChange={(e) => setAptRent(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Electricity Meter</label>
                  <input
                    type="text"
                    value={aptElMeter}
                    onChange={(e) => setAptElMeter(e.target.value)}
                    placeholder="REG-EL-..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Water Meter</label>
                  <input
                    type="text"
                    value={aptWaterMeter}
                    onChange={(e) => setAptWaterMeter(e.target.value)}
                    placeholder="WASAC-W-..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Parking Slot</label>
                  <input
                    type="text"
                    value={aptParking}
                    onChange={(e) => setAptParking(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>
              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddApartment(false)}
                  className="px-4 py-2 border border-slate-300 text-xs font-medium text-slate-700 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md"
                >
                  {submitting ? 'Adding...' : 'Add Apartment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
