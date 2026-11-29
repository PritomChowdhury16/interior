import { useEffect, useState } from 'react';
import { Plus, Shield, Trash2 } from 'lucide-react';
import { api } from '../lib/api.ts';
import type {
  CatalogueItem,
  FurnitureArchetype,
  MaterialFinish,
  UserAccount,
  UserRole,
} from '../types/design.ts';

interface AdminViewProps {
  currentUser: UserAccount | null;
  catalogue: CatalogueItem[];
  onRefreshCatalogue: () => Promise<void>;
  onRequireAdminLogin: () => void;
}

export function AdminView({
  currentUser,
  catalogue,
  onRefreshCatalogue,
  onRequireAdminLogin,
}: AdminViewProps) {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('Studio Kanso');
  const [sku, setSku] = useState('SG-CUS-01');
  const [category, setCategory] = useState<CatalogueItem['category']>('Seating');
  const [archetype, setArchetype] = useState<FurnitureArchetype>('lounge_chair');
  const [width, setWidth] = useState(0.8);
  const [depth, setDepth] = useState(0.8);
  const [height, setHeight] = useState(0.75);
  const [priceUsd, setPriceUsd] = useState(550);
  const [defaultFinish, setDefaultFinish] = useState<MaterialFinish>('Muted Sage');
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    api
      .listUsers()
      .then((res) => setUsers(res.users))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load users'))
      .finally(() => setLoadingUsers(false));
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-4">
        <Shield className="w-9 h-9 text-[#4C6654] mx-auto" />
        <h1 className="font-editorial text-3xl font-semibold text-[#1E1F1C]">
          Administrator Console
        </h1>
        <p className="text-sm text-[#5B5A55]">
          Sign in with an Administrator account (or use the Hackathon Admin quick-login) to manage
          the product catalogue and user roles.
        </p>
        <button
          type="button"
          onClick={onRequireAdminLogin}
          className="px-5 py-2.5 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142]"
        >
          Sign In as Admin
        </button>
      </div>
    );
  }

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.createCatalogueItem({
        sku: sku.trim(),
        name: name.trim(),
        brand: brand.trim(),
        category,
        archetype,
        width,
        depth,
        height,
        priceUsd,
        defaultFinish,
        materialOptions: [defaultFinish, 'White Oak', 'Stone Linen', 'Charcoal Wool'],
        styleTags: ['Warm Minimalist', 'Japandi'],
        description: `${name.trim()} architectural specification.`,
      });
      setName('');
      await onRefreshCatalogue();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create catalogue SKU');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await api.deleteCatalogueItem(id);
      await onRefreshCatalogue();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleRoleChange = async (userId: string, role: UserRole) => {
    try {
      const res = await api.updateUserRole(userId, role);
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Role update failed');
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-10 space-y-10">
      <div className="border-b border-[#DED8CE] pb-5">
        <p className="text-xs font-medium text-[#4C6654]">System Administration</p>
        <h1 className="font-editorial text-4xl font-semibold text-[#1E1F1C]">
          Product Catalogue & User Management
        </h1>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Add Catalogue SKU */}
        <form
          onSubmit={handleAddProduct}
          className="lg:col-span-4 p-5 rounded-xl bg-white border border-[#DED8CE] space-y-3.5"
        >
          <div className="text-sm font-semibold text-[#1E1F1C]">Add Catalogue Specification</div>
          <div>
            <label className="block text-xs text-[#5B5A55] mb-1">Product Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Kyoto Oak Sideboard"
              className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs text-[#5B5A55] mb-1">SKU</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5B5A55] mb-1">Price (USD)</label>
              <input
                type="number"
                min={50}
                value={priceUsd}
                onChange={(e) => setPriceUsd(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs text-[#5B5A55] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CatalogueItem['category'])}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
              >
                <option value="Seating">Seating</option>
                <option value="Tables">Tables</option>
                <option value="Storage">Storage</option>
                <option value="Lighting">Lighting</option>
                <option value="Bedroom">Bedroom</option>
                <option value="Workspace">Workspace</option>
                <option value="Rugs & Decor">Rugs & Decor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#5B5A55] mb-1">3D Geometry</label>
              <select
                value={archetype}
                onChange={(e) => setArchetype(e.target.value as FurnitureArchetype)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
              >
                <option value="sofa">Sofa</option>
                <option value="lounge_chair">Lounge Chair</option>
                <option value="coffee_table">Coffee Table</option>
                <option value="dining_table">Dining Table</option>
                <option value="credenza">Credenza</option>
                <option value="bookshelf">Bookshelf</option>
                <option value="floor_lamp">Floor Lamp</option>
                <option value="bed">Platform Bed</option>
                <option value="desk">Studio Desk</option>
                <option value="rug">Area Rug</option>
                <option value="plant">Indoor Plant</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] text-[#5B5A55] mb-1">Width (m)</label>
              <input
                type="number"
                step="0.05"
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#5B5A55] mb-1">Depth (m)</label>
              <input
                type="number"
                step="0.05"
                value={depth}
                onChange={(e) => setDepth(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#5B5A55] mb-1">Height (m)</label>
              <input
                type="number"
                step="0.05"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs text-[#5B5A55] mb-1">Brand</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5B5A55] mb-1">Default Finish</label>
              <select
                value={defaultFinish}
                onChange={(e) => setDefaultFinish(e.target.value as MaterialFinish)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#DED8CE] text-xs"
              >
                <option value="Muted Sage">Muted Sage</option>
                <option value="Ivory Boucle">Ivory Boucle</option>
                <option value="Stone Linen">Stone Linen</option>
                <option value="White Oak">White Oak</option>
                <option value="Smoked Walnut">Smoked Walnut</option>
                <option value="Honed Travertine">Honed Travertine</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#4C6654] text-white text-xs font-semibold hover:bg-[#3B5142] disabled:opacity-60"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Product to Catalogue
          </button>
        </form>

        {/* Catalogue Table & User Management */}
        <div className="lg:col-span-8 space-y-8">
          <div className="p-5 rounded-xl bg-white border border-[#DED8CE] space-y-3">
            <div className="text-sm font-semibold text-[#1E1F1C]">
              Active Architectural Catalogue ({catalogue.length} SKUs)
            </div>
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#DED8CE] text-[#5B5A55]">
                    <th className="py-2 pr-3 font-medium">SKU</th>
                    <th className="py-2 px-3 font-medium">Name</th>
                    <th className="py-2 px-3 font-medium">Dimensions</th>
                    <th className="py-2 px-3 font-medium text-right">Price</th>
                    <th className="py-2 pl-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {catalogue.map((c) => (
                    <tr key={c.id} className="border-b border-[#EAE5DC] last:border-0">
                      <td className="py-2 pr-3 font-mono text-[#5B5A55]">{c.sku}</td>
                      <td className="py-2 px-3 font-medium text-[#1E1F1C]">{c.name}</td>
                      <td className="py-2 px-3 font-mono tabular-nums text-[#5B5A55]">
                        {c.width.toFixed(2)}×{c.depth.toFixed(2)}×{c.height.toFixed(2)}m
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-right font-medium">
                        ${c.priceUsd.toLocaleString()}
                      </td>
                      <td className="py-2 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(c.id)}
                          className="text-[#B91C1C] hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white border border-[#DED8CE] space-y-3">
            <div className="text-sm font-semibold text-[#1E1F1C]">
              Studio Accounts & Role Permissions
            </div>
            {loadingUsers ? (
              <p className="text-xs text-[#5B5A55]">Loading studio accounts…</p>
            ) : (
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#DED8CE] text-[#5B5A55]">
                    <th className="py-2 pr-3 font-medium">Name</th>
                    <th className="py-2 px-3 font-medium">Email</th>
                    <th className="py-2 pl-3 font-medium text-right">Role</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-[#EAE5DC] last:border-0">
                      <td className="py-2.5 pr-3 font-medium text-[#1E1F1C]">{u.name}</td>
                      <td className="py-2.5 px-3 text-[#5B5A55]">{u.email}</td>
                      <td className="py-2.5 pl-3 text-right">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                          className="px-2 py-1 rounded-md bg-[#F7F5F0] border border-[#DED8CE] text-xs"
                        >
                          <option value="designer">Designer</option>
                          <option value="client">Client</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
