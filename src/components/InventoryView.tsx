import React, { useMemo, useState } from 'react';
import {
  Plus,
  Minus,
  AlertTriangle,
  Clock,
  Search,
  History,
  X,
  Trash2,
} from 'lucide-react';
import { useShelter } from '../context/ShelterContext';
import type { InventoryCategory, InventoryItem } from '../types/shelter';
import { formatDateShort, isNearExpiry } from '../utils/helpers';

const CATEGORIES: InventoryCategory[] = [
  'Animal Food',
  'Medicines',
  'Vaccines',
  'Medical Equipment',
  'Cleaning Supplies',
  'Other Supplies',
];

export function InventoryView() {
  const { state, addInventoryItem, adjustInventoryStock, deleteInventoryItem, addToast } =
    useShelter();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [alertFilter, setAlertFilter] = useState<'all' | 'low' | 'expiring'>('all');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [historyItem, setHistoryItem] = useState<InventoryItem | null>(null);
  const [adjustModal, setAdjustModal] = useState<{ item: InventoryItem; mode: 'in' | 'out' } | null>(
    null
  );
  const [adjustAmount, setAdjustAmount] = useState('5');
  const [adjustNote, setAdjustNote] = useState('');

  const [newItem, setNewItem] = useState({
    name: '',
    category: 'Animal Food' as InventoryCategory,
    quantity: '20',
    unit: 'bags',
    reorderLevel: '10',
    expiryDate: '2027-08-01',
    supplier: '',
    location: 'Main Pantry',
  });

  const lowStockCount = useMemo(
    () => state.inventory.filter((i) => i.quantity <= i.reorderLevel).length,
    [state.inventory]
  );

  const nearExpiryCount = useMemo(
    () => state.inventory.filter((i) => i.expiryDate && isNearExpiry(i.expiryDate, 30)).length,
    [state.inventory]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.inventory.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (alertFilter === 'low' && item.quantity > item.reorderLevel) return false;
      if (alertFilter === 'expiring' && (!item.expiryDate || !isNearExpiry(item.expiryDate, 30)))
        return false;
      if (q) {
        return `${item.name} ${item.category} ${item.supplier} ${item.location}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [state.inventory, search, categoryFilter, alertFilter]);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name.trim() || !newItem.unit.trim()) {
      addToast('error', 'Item name and unit are required.');
      return;
    }
    addInventoryItem({
      name: newItem.name.trim(),
      category: newItem.category,
      quantity: Math.max(0, Number(newItem.quantity) || 0),
      unit: newItem.unit.trim(),
      reorderLevel: Math.max(0, Number(newItem.reorderLevel) || 5),
      expiryDate: newItem.expiryDate || undefined,
      supplier: newItem.supplier.trim() || 'Shelter Direct',
      location: newItem.location.trim() || 'Storage Room',
    });
    setAddModalOpen(false);
    setNewItem({
      name: '',
      category: 'Animal Food',
      quantity: '20',
      unit: 'bags',
      reorderLevel: '10',
      expiryDate: '2027-08-01',
      supplier: '',
      location: 'Main Pantry',
    });
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustModal) return;
    const amt = Math.max(1, Number(adjustAmount) || 1);
    const delta = adjustModal.mode === 'in' ? amt : -amt;
    adjustInventoryStock(adjustModal.item.id, delta, adjustNote.trim());
    setAdjustModal(null);
    setAdjustAmount('5');
    setAdjustNote('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Inventory & Supplies
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Track food, vaccines, medicines, and sanitation stock with automated reorder and expiry warnings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-sm font-medium whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Inventory Item
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid sm:grid-cols-3 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800">
        <button
          type="button"
          onClick={() => setAlertFilter('all')}
          className={`p-4 text-left transition-colors ${
            alertFilter === 'all' ? 'bg-[#1B5E3F]/5 dark:bg-emerald-950/20' : ''
          }`}
        >
          <p className="text-xs text-neutral-500">Tracked Supply Items</p>
          <p className="font-display text-2xl font-bold tabular-nums mt-1">{state.inventory.length}</p>
          <p className="text-xs text-neutral-500 mt-0.5">Across 6 shelter categories</p>
        </button>
        <button
          type="button"
          onClick={() => setAlertFilter(alertFilter === 'low' ? 'all' : 'low')}
          className={`p-4 text-left transition-colors ${
            alertFilter === 'low' ? 'bg-red-50 dark:bg-red-950/25' : ''
          }`}
        >
          <p className="text-xs text-neutral-500">Low Stock Alerts</p>
          <p className="font-display text-2xl font-bold tabular-nums text-red-600 dark:text-red-400 mt-1">
            {lowStockCount}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">At or below reorder threshold</p>
        </button>
        <button
          type="button"
          onClick={() => setAlertFilter(alertFilter === 'expiring' ? 'all' : 'expiring')}
          className={`p-4 text-left transition-colors ${
            alertFilter === 'expiring' ? 'bg-amber-50 dark:bg-amber-950/25' : ''
          }`}
        >
          <p className="text-xs text-neutral-500">Expiring Within 30 Days</p>
          <p className="font-display text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {nearExpiryCount}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">Prioritize usage or replacement</p>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by supply name, supplier, or storage location..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter category"
          className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Inventory Table */}
      <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500">
              <th className="py-3 px-4 font-medium">Item</th>
              <th className="py-3 px-4 font-medium">Category</th>
              <th className="py-3 px-4 font-medium text-right">Stock</th>
              <th className="py-3 px-4 font-medium text-right">Reorder At</th>
              <th className="py-3 px-4 font-medium">Expiry</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {filteredItems.map((item) => {
              const isLow = item.quantity <= item.reorderLevel;
              const expiring = Boolean(item.expiryDate && isNearExpiry(item.expiryDate, 30));

              return (
                <tr key={item.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/30">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-neutral-900 dark:text-white">{item.name}</p>
                    <p className="text-xs text-neutral-500">
                      {item.supplier} · {item.location}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs text-neutral-600 dark:text-neutral-400">
                    {item.category}
                  </td>
                  <td
                    className={`py-3 px-4 font-mono text-sm font-semibold text-right tabular-nums ${
                      isLow ? 'text-red-600 dark:text-red-400' : 'text-neutral-900 dark:text-white'
                    }`}
                  >
                    {item.quantity}{' '}
                    <span className="text-xs font-normal text-neutral-500">{item.unit}</span>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-right tabular-nums text-neutral-500">
                    {item.reorderLevel}
                  </td>
                  <td
                    className={`py-3 px-4 font-mono text-xs ${
                      expiring ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-neutral-500'
                    }`}
                  >
                    {formatDateShort(item.expiryDate)}
                  </td>
                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    {isLow ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400">
                        <AlertTriangle className="h-3.5 w-3.5" /> Low Stock
                      </span>
                    ) : expiring ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                        <Clock className="h-3.5 w-3.5" /> Expiring Soon
                      </span>
                    ) : (
                      <span className="text-[#1B5E3F] dark:text-emerald-400 font-medium">
                        Healthy Stock
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustModal({ item, mode: 'in' });
                          setAdjustAmount('10');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1B5E3F]/10 text-[#1B5E3F] dark:text-emerald-300 text-xs font-medium hover:bg-[#1B5E3F]/20"
                        title="Add Stock"
                      >
                        <Plus className="h-3 w-3" /> Stock
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustModal({ item, mode: 'out' });
                          setAdjustAmount('2');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium hover:bg-neutral-200 dark:hover:bg-neutral-700"
                        title="Record Usage"
                      >
                        <Minus className="h-3 w-3" /> Use
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoryItem(item)}
                        className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                        title="Stock History"
                      >
                        <History className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteInventoryItem(item.id)}
                        className="p-1.5 rounded-md text-neutral-400 hover:text-red-600"
                        title="Delete Item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Adjust Stock Modal */}
      {adjustModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setAdjustModal(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold">
              {adjustModal.mode === 'in' ? 'Add Stock' : 'Record Usage'} — {adjustModal.item.name}
            </h3>
            <p className="text-xs text-neutral-500">
              Current balance: <span className="font-mono font-semibold">{adjustModal.item.quantity} {adjustModal.item.unit}</span>
            </p>
            <form onSubmit={handleAdjustSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Quantity ({adjustModal.item.unit})
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Note / Reason</label>
                <input
                  type="text"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder={
                    adjustModal.mode === 'in'
                      ? 'Vendor restock or donation'
                      : 'Daily feeding, clinic procedure...'
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustModal(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-lg text-white text-xs font-medium ${
                    adjustModal.mode === 'in'
                      ? 'bg-[#1B5E3F] hover:bg-[#154B32]'
                      : 'bg-[#D96B27] hover:bg-[#C05B1D]'
                  }`}
                >
                  Confirm {adjustModal.mode === 'in' ? 'Restock' : 'Usage'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock History Modal */}
      {historyItem && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setHistoryItem(null)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold">{historyItem.name}</h3>
                <p className="text-xs text-neutral-500">Inventory Audit Log</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryItem(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 divide-y divide-neutral-100 dark:divide-neutral-800 max-h-80 overflow-y-auto text-xs">
              {historyItem.history.map((h) => (
                <div key={h.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-neutral-900 dark:text-white">{h.note}</p>
                    <p className="text-neutral-500">
                      {h.date} · {h.actor}
                    </p>
                  </div>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      h.type === 'Restock'
                        ? 'text-[#1B5E3F] dark:text-emerald-400'
                        : 'text-[#D96B27]'
                    }`}
                  >
                    {h.type === 'Restock' ? '+' : '-'}
                    {h.amount} {historyItem.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add Inventory Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Add Inventory Supply</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddItem} className="p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Item Name *</label>
                  <input
                    type="text"
                    required
                    value={newItem.name}
                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Category</label>
                  <select
                    value={newItem.category}
                    onChange={(e) =>
                      setNewItem({ ...newItem, category: e.target.value as InventoryCategory })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Quantity</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newItem.quantity}
                    onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Unit *</label>
                  <input
                    type="text"
                    required
                    value={newItem.unit}
                    onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                    placeholder="bags, doses, boxes"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Reorder Level</label>
                  <input
                    type="number"
                    min={0}
                    value={newItem.reorderLevel}
                    onChange={(e) => setNewItem({ ...newItem, reorderLevel: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={newItem.expiryDate}
                    onChange={(e) => setNewItem({ ...newItem, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Supplier</label>
                  <input
                    type="text"
                    value={newItem.supplier}
                    onChange={(e) => setNewItem({ ...newItem, supplier: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Storage Location</label>
                  <input
                    type="text"
                    value={newItem.location}
                    onChange={(e) => setNewItem({ ...newItem, location: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#1B5E3F] text-white text-sm font-medium"
                >
                  Save Supply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
