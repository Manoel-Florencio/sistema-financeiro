import { useEffect, useState } from 'react';
import { supabase, Client, Supplier } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, X, Edit2, Users, Building } from 'lucide-react';

type ContactType = 'client' | 'supplier';

export default function Contacts() {
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [contactType, setContactType] = useState<ContactType>('client');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    document: '',
    email: '',
    phone: '',
    address: '',
  });

  useEffect(() => {
    loadContacts();
  }, [user]);

  const loadContacts = async () => {
    if (!user) return;

    const { data: clientsData } = await supabase
      .from('clients')
      .select('*')
      .order('name');

    const { data: suppliersData } = await supabase
      .from('suppliers')
      .select('*')
      .order('name');

    setClients(clientsData || []);
    setSuppliers(suppliersData || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const table = contactType === 'client' ? 'clients' : 'suppliers';

    if (editingId) {
      const { error } = await supabase
        .from(table)
        .update(formData)
        .eq('id', editingId);

      if (!error) {
        resetForm();
        loadContacts();
      }
    } else {
      const { error } = await supabase.from(table).insert({
        ...formData,
        user_id: user.id,
      });

      if (!error) {
        resetForm();
        loadContacts();
      }
    }
  };

  const handleEdit = (type: ContactType, contact: Client | Supplier) => {
    setContactType(type);
    setEditingId(contact.id);
    setFormData({
      name: contact.name,
      document: contact.document || '',
      email: contact.email || '',
      phone: contact.phone || '',
      address: contact.address || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (type: ContactType, id: string) => {
    if (confirm(`Tem certeza que deseja excluir este ${type === 'client' ? 'cliente' : 'fornecedor'}?`)) {
      const table = type === 'client' ? 'clients' : 'suppliers';
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (!error) loadContacts();
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      document: '',
      email: '',
      phone: '',
      address: '',
    });
    setShowModal(false);
    setEditingId(null);
  };

  const openModal = (type: ContactType) => {
    setContactType(type);
    setShowModal(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Clientes e Fornecedores</h2>
        <p className="text-slate-600 mt-1">Gerencie seus contatos comerciais</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="p-6 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Clientes</h3>
                <p className="text-sm text-slate-600">{clients.length} cadastrados</p>
              </div>
            </div>
            <button
              onClick={() => openModal('client')}
              className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="p-6">
            {clients.length > 0 ? (
              <div className="space-y-3">
                {clients.map((client) => (
                  <div
                    key={client.id}
                    className="p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-slate-900">{client.name}</h4>
                        {client.document && (
                          <p className="text-sm text-slate-600 mt-1">{client.document}</p>
                        )}
                        {client.email && (
                          <p className="text-sm text-slate-600 mt-1">{client.email}</p>
                        )}
                        {client.phone && (
                          <p className="text-sm text-slate-600 mt-1">{client.phone}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <button
                          onClick={() => handleEdit('client', client)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete('client', client.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 text-sm text-center py-8">
                Nenhum cliente cadastrado
              </p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="p-6 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center">
                <Building className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Fornecedores</h3>
                <p className="text-sm text-slate-600">{suppliers.length} cadastrados</p>
              </div>
            </div>
            <button
              onClick={() => openModal('supplier')}
              className="p-2 bg-orange-50 text-orange-600 rounded-lg hover:bg-orange-100 transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="p-6">
            {suppliers.length > 0 ? (
              <div className="space-y-3">
                {suppliers.map((supplier) => (
                  <div
                    key={supplier.id}
                    className="p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-slate-900">{supplier.name}</h4>
                        {supplier.document && (
                          <p className="text-sm text-slate-600 mt-1">{supplier.document}</p>
                        )}
                        {supplier.email && (
                          <p className="text-sm text-slate-600 mt-1">{supplier.email}</p>
                        )}
                        {supplier.phone && (
                          <p className="text-sm text-slate-600 mt-1">{supplier.phone}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <button
                          onClick={() => handleEdit('supplier', supplier)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete('supplier', supplier.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 text-sm text-center py-8">
                Nenhum fornecedor cadastrado
              </p>
            )}
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-slate-900 mb-4">
              {editingId
                ? `Editar ${contactType === 'client' ? 'Cliente' : 'Fornecedor'}`
                : `Novo ${contactType === 'client' ? 'Cliente' : 'Fornecedor'}`}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Nome / Razão Social
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  CPF / CNPJ
                </label>
                <input
                  type="text"
                  value={formData.document}
                  onChange={(e) => setFormData({ ...formData, document: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    E-mail
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Telefone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Endereço
                </label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={3}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingId ? 'Atualizar' : 'Adicionar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
