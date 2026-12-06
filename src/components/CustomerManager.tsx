import React, { useState } from 'react';
import { Customer } from '../types/furniture';
import { Users, Phone, MessageSquare, MapPin, Plus, Search, Edit2, Trash2, CheckCircle2 } from 'lucide-react';

interface CustomerManagerProps {
  customers: Customer[];
  onSaveCustomer: (cust: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onSelectCustomerForProject?: (customer: Customer) => void;
}

export const CustomerManager: React.FC<CustomerManagerProps> = ({
  customers,
  onSaveCustomer,
  onDeleteCustomer,
  onSelectCustomerForProject,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filtered = customers.filter((c) => {
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.siteAddress.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreateNew = () => {
    setEditingCustomer({
      id: 'cust-' + Date.now(),
      name: '',
      phone: '',
      whatsapp: '',
      email: '',
      siteAddress: '',
      city: '',
      notes: '',
      status: 'lead',
      createdAt: new Date().toISOString(),
    });
    setIsModalOpen(true);
  };

  const handleEdit = (c: Customer) => {
    setEditingCustomer({ ...c });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer || !editingCustomer.name) return;
    onSaveCustomer(editingCustomer);
    setIsModalOpen(false);
    setEditingCustomer(null);
  };

  const getStatusBadge = (status: Customer['status']) => {
    switch (status) {
      case 'lead':
        return 'bg-slate-800 text-slate-300 border-slate-700';
      case 'designing':
        return 'bg-sky-950 text-sky-400 border-sky-800';
      case 'quoted':
        return 'bg-amber-950 text-amber-400 border-amber-800';
      case 'approved':
        return 'bg-indigo-950 text-indigo-400 border-indigo-800';
      case 'in_production':
        return 'bg-purple-950 text-purple-400 border-purple-800';
      case 'installed':
      case 'completed':
        return 'bg-emerald-950 text-emerald-400 border-emerald-800';
    }
  };

  return (
    <div className="space-y-4">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 p-4 rounded-xl border border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-400" />
            Client Directory & Site Contacts
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage clients, project site locations, WhatsApp follow-ups, and quotation statuses.
          </p>
        </div>
        <button
          onClick={handleCreateNew}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow transition"
        >
          <Plus className="w-4 h-4" />
          Add New Client
        </button>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/80 p-3 rounded-xl border border-slate-700/60">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by client name, phone or site..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs pb-1 sm:pb-0">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg font-medium transition ${
              statusFilter === 'all'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            All ({customers.length})
          </button>
          <button
            onClick={() => setStatusFilter('designing')}
            className={`px-3 py-1.5 rounded-lg font-medium transition ${
              statusFilter === 'designing'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            In Design
          </button>
          <button
            onClick={() => setStatusFilter('quoted')}
            className={`px-3 py-1.5 rounded-lg font-medium transition ${
              statusFilter === 'quoted'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Quoted
          </button>
          <button
            onClick={() => setStatusFilter('approved')}
            className={`px-3 py-1.5 rounded-lg font-medium transition ${
              statusFilter === 'approved'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Approved
          </button>
        </div>
      </div>

      {/* Customer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((cust) => (
          <div
            key={cust.id}
            className="bg-slate-900 border border-slate-800 hover:border-slate-700 p-4 rounded-xl shadow-sm transition space-y-3"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">{cust.name}</h3>
                <span
                  className={`inline-block mt-1 uppercase text-[10px] font-semibold px-2 py-0.5 rounded border ${getStatusBadge(
                    cust.status
                  )}`}
                >
                  {cust.status.replace('_', ' ')}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleEdit(cust)}
                  className="p-1.5 text-slate-400 hover:text-sky-400 rounded hover:bg-slate-800 transition"
                  title="Edit Client"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onDeleteCustomer(cust.id)}
                  className="p-1.5 text-slate-400 hover:text-red-400 rounded hover:bg-slate-800 transition"
                  title="Delete Client"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{cust.phone || 'No phone'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{cust.siteAddress || 'No site address specified'}</span>
              </div>
              {cust.notes && (
                <p className="text-[11px] text-slate-400 italic bg-slate-950/60 p-2 rounded border border-slate-800/80">
                  &ldquo;{cust.notes}&rdquo;
                </p>
              )}
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
              {cust.whatsapp && (
                <a
                  href={`https://wa.me/${cust.whatsapp.replace(/\D/g, '')}?text=Hello%20${encodeURIComponent(
                    cust.name
                  )},%20here%20is%20your%20furniture%20design%20and%20quotation`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-600/30 py-1.5 rounded-lg text-xs font-medium transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Quote</span>
                </a>
              )}
              {cust.phone && (
                <a
                  href={`tel:${cust.phone}`}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs font-medium transition flex items-center gap-1"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
              )}
              {onSelectCustomerForProject && (
                <button
                  onClick={() => onSelectCustomerForProject(cust)}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-medium transition"
                >
                  Link Project
                </button>
              )}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-2 text-center py-10 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 text-xs">
            No clients found. Click &quot;Add New Client&quot; to create your first contact.
          </div>
        )}
      </div>

      {/* Edit / Create Client Modal */}
      {isModalOpen && editingCustomer && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-100 mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" />
              {editingCustomer.name ? 'Edit Client Details' : 'Add New Client'}
            </h3>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Client Full Name *</label>
                <input
                  type="text"
                  required
                  value={editingCustomer.name}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, name: e.target.value })}
                  placeholder="e.g. Ramesh Chandra"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={editingCustomer.phone}
                    onChange={(e) =>
                      setEditingCustomer({
                        ...editingCustomer,
                        phone: e.target.value,
                        whatsapp: editingCustomer.whatsapp || e.target.value,
                      })
                    }
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">WhatsApp</label>
                  <input
                    type="tel"
                    value={editingCustomer.whatsapp}
                    onChange={(e) =>
                      setEditingCustomer({ ...editingCustomer, whatsapp: e.target.value })
                    }
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Site / Delivery Address</label>
                <input
                  type="text"
                  value={editingCustomer.siteAddress}
                  onChange={(e) =>
                    setEditingCustomer({ ...editingCustomer, siteAddress: e.target.value })
                  }
                  placeholder="e.g. Flat 302, Green Glen Layout, Bellandur"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">City</label>
                  <input
                    type="text"
                    value={editingCustomer.city}
                    onChange={(e) =>
                      setEditingCustomer({ ...editingCustomer, city: e.target.value })
                    }
                    placeholder="e.g. Bengaluru"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Project Status</label>
                  <select
                    value={editingCustomer.status}
                    onChange={(e) =>
                      setEditingCustomer({
                        ...editingCustomer,
                        status: e.target.value as Customer['status'],
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                  >
                    <option value="lead">Lead / Inquiry</option>
                    <option value="designing">In Design</option>
                    <option value="quoted">Quotation Sent</option>
                    <option value="approved">Approved & PO Confirmed</option>
                    <option value="in_production">In Production</option>
                    <option value="installed">Installed</option>
                    <option value="completed">Completed & Paid</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Notes / Preferences</label>
                <textarea
                  rows={2}
                  value={editingCustomer.notes}
                  onChange={(e) =>
                    setEditingCustomer({ ...editingCustomer, notes: e.target.value })
                  }
                  placeholder="Hardware preferences, edge band colors, special requests..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-sky-600 hover:bg-sky-500 text-white font-medium px-4 py-1.5 rounded-lg shadow"
                >
                  Save Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
