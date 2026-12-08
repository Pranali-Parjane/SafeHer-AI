import React, { useEffect, useState } from 'react';
import { Users, Plus, Trash2, Star, Edit2, RefreshCw } from 'lucide-react';
import axios from 'axios';
import { getApiBaseUrl } from '../services/apiConfig';

export interface TrustedContactItem {
  _id: string;
  userId?: string;
  name: string;
  phone: string;
  relationship: string;
  isPrimary: boolean;
  createdAt?: string;
}

interface TrustedContactsProps {
  contacts?: TrustedContactItem[];
  onContactsChange?: (contacts: TrustedContactItem[]) => void;
}

export const TrustedContactsScreen: React.FC<TrustedContactsProps> = ({
  contacts: externalContacts,
  onContactsChange
}) => {
  const [internalContacts, setInternalContacts] = useState<TrustedContactItem[]>([]);
  const contacts = externalContacts ?? internalContacts;

  const updateContacts = (next: TrustedContactItem[]) => {
    if (onContactsChange) onContactsChange(next);
    else setInternalContacts(next);
  };

  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRel, setNewRel] = useState('Sister');

  const fetchContacts = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await axios.get<TrustedContactItem[]>(`${getApiBaseUrl()}/api/contacts`);
      updateContacts(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      if (err?.response?.status !== 401) {
        setErrorMsg(err?.response?.data?.message || 'Unable to load trusted contacts. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setNewName('');
    setNewPhone('');
    setNewRel('Sister');
    setShowAddForm(false);
  };

  const openAddForm = () => {
    setEditingId(null);
    setNewName('');
    setNewPhone('');
    setNewRel('Sister');
    setErrorMsg('');
    setSuccessMsg('');
    setShowAddForm(true);
  };

  const openEditForm = (contact: TrustedContactItem) => {
    setEditingId(contact._id);
    setNewName(contact.name);
    setNewPhone(contact.phone);
    setNewRel(contact.relationship || 'Friend');
    setErrorMsg('');
    setSuccessMsg('');
    setShowAddForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;

    setMutating(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const baseUrl = getApiBaseUrl();
      if (editingId) {
        await axios.put(`${baseUrl}/api/contacts/${editingId}`, {
          name: newName.trim(),
          phone: newPhone.trim(),
          relationship: newRel
        });
        setSuccessMsg('Contact updated successfully.');
      } else {
        await axios.post(`${baseUrl}/api/contacts`, {
          name: newName.trim(),
          phone: newPhone.trim(),
          relationship: newRel,
          isPrimary: contacts.length === 0
        });
        setSuccessMsg('Trusted contact added successfully.');
      }
      resetForm();
      await fetchContacts();
    } catch (err: any) {
      if (err?.response?.status !== 401) {
        setErrorMsg(err?.response?.data?.message || 'Failed to save contact. Please try again.');
      }
    } finally {
      setMutating(false);
    }
  };

  const handleDelete = async (id: string) => {
    setMutating(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await axios.delete(`${getApiBaseUrl()}/api/contacts/${id}`);
      setSuccessMsg('Contact removed.');
      await fetchContacts();
    } catch (err: any) {
      if (err?.response?.status !== 401) {
        setErrorMsg(err?.response?.data?.message || 'Failed to delete contact.');
      }
    } finally {
      setMutating(false);
    }
  };

  const handleMakePrimary = async (id: string) => {
    setMutating(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await axios.put(`${getApiBaseUrl()}/api/contacts/${id}`, { isPrimary: true });
      setSuccessMsg('Primary contact updated.');
      await fetchContacts();
    } catch (err: any) {
      if (err?.response?.status !== 401) {
        setErrorMsg(err?.response?.data?.message || 'Failed to update primary contact.');
      }
    } finally {
      setMutating(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Trusted Contacts</h2>
          <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Notified automatically during emergencies</p>
        </div>
        <button
          className="btn-large btn-primary"
          style={{ width: 'auto', padding: '0.55rem 0.95rem', fontSize: '0.82rem' }}
          onClick={openAddForm}
          disabled={mutating}
        >
          <Plus size={16} /> Add Contact
        </button>
      </div>

      {errorMsg && (
        <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '0.75rem', borderRadius: '10px', fontSize: '0.82rem' }}>
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: '0.75rem', borderRadius: '10px', fontSize: '0.82rem' }}>
          {successMsg}
        </div>
      )}

      {showAddForm && (
        <form onSubmit={handleSave} className="card" style={{ border: '2px solid #2563eb' }}>
          <h3 className="card-title" style={{ fontSize: '0.95rem' }}>
            {editingId ? 'Edit Emergency Contact' : 'Add New Emergency Contact'}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.75rem' }}>
            <input
              type="text"
              placeholder="Full Name (e.g. Ananya Sister)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
              disabled={mutating}
              style={{ padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
            />
            <input
              type="tel"
              placeholder="Phone Number (+91 98...)"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              required
              disabled={mutating}
              style={{ padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
            />
            <select
              value={newRel}
              onChange={(e) => setNewRel(e.target.value)}
              disabled={mutating}
              style={{ padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
            >
              <option value="Mother">Mother</option>
              <option value="Father">Father</option>
              <option value="Sister">Sister</option>
              <option value="Brother">Brother</option>
              <option value="Friend">Friend</option>
              <option value="Spouse">Spouse</option>
            </select>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn-large btn-primary" style={{ fontSize: '0.85rem', flex: '1 1 160px' }} disabled={mutating}>
                {mutating ? 'Saving...' : editingId ? 'Update Contact' : 'Save Contact'}
              </button>
              <button type="button" className="btn-large btn-secondary" onClick={resetForm} style={{ fontSize: '0.85rem', flex: '1 1 120px' }} disabled={mutating}>
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem 1rem', color: '#64748b' }}>
          <RefreshCw size={24} color="#2563eb" style={{ margin: '0 auto 0.5rem' }} />
          <p style={{ fontSize: '0.85rem', margin: 0 }}>Loading trusted contacts...</p>
        </div>
      ) : contacts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem 1rem', color: '#64748b' }}>
          <Users size={32} color="#cbd5e1" style={{ margin: '0 auto 0.5rem' }} />
          <p style={{ fontWeight: 700, color: '#334155', margin: '0 0 0.25rem' }}>No trusted contacts added yet</p>
          <span style={{ fontSize: '0.8rem' }}>Tap "Add Contact" above to add someone to notify during emergencies.</span>
        </div>
      ) : (
        <div className="responsive-cards-grid">
          {contacts.map((contact) => (
            <div key={contact._id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', padding: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                <div style={{ flexShrink: 0, backgroundColor: contact.isPrimary ? '#eff6ff' : '#f8fafc', color: contact.isPrimary ? '#2563eb' : '#64748b', padding: '0.65rem', borderRadius: '50%' }}>
                  <Users size={22} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {contact.name}
                    {contact.isPrimary && <span className="badge-pill badge-green" style={{ fontSize: '0.65rem' }}>PRIMARY</span>}
                  </div>
                  <span style={{ fontSize: '0.8rem', color: '#64748b', overflowWrap: 'anywhere' }}>{contact.phone} • {contact.relationship}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', flexShrink: 0 }}>
                {!contact.isPrimary && (
                  <button
                    onClick={() => handleMakePrimary(contact._id)}
                    title="Make Primary"
                    disabled={mutating}
                    style={{ background: 'none', border: 'none', color: '#eab308', cursor: 'pointer', padding: '0.35rem' }}
                  >
                    <Star size={18} />
                  </button>
                )}
                <button
                  onClick={() => openEditForm(contact)}
                  title="Edit Contact"
                  disabled={mutating}
                  style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', padding: '0.35rem' }}
                >
                  <Edit2 size={17} />
                </button>
                <button
                  onClick={() => handleDelete(contact._id)}
                  title="Delete Contact"
                  disabled={mutating}
                  style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: '0.35rem' }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
