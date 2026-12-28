import {useState} from 'react';
import {Pencil, Plus, Trash2, X} from 'lucide-react';
import {
  COFFEE_CATEGORIES,
  FLOWER_CATEGORIES,
  FLOWER_OCCASIONS,
  RIBBON_COLORS,
  WRAPPING_OPTIONS,
} from '../data/lifestyleData';
import type {Book, CoffeeProduct, FlowerProduct, PairedBundle} from '../types';
import {formatUsd} from '../utils/storage';

interface AdminFlowersTabProps {
  flowers: FlowerProduct[];
  onAdd: (item: FlowerProduct) => void;
  onUpdate: (item: FlowerProduct) => void;
  onDelete: (id: string) => void;
}

export function AdminFlowersTab({flowers, onAdd, onUpdate, onDelete}: AdminFlowersTabProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(FLOWER_CATEGORIES[0]);
  const [flowerType, setFlowerType] = useState('');
  const [price, setPrice] = useState('58');
  const [dealPrice, setDealPrice] = useState('');
  const [stock, setStock] = useState('12');
  const [occasion, setOccasion] = useState<string>(FLOWER_OCCASIONS[0]);
  const [dimensions, setDimensions] = useState('');
  const [image, setImage] = useState('');
  const [description, setDescription] = useState('');
  const [care, setCare] = useState('Trim stems freshly and refresh cool water every two days.');
  const [seasonal, setSeasonal] = useState(false);
  const [editing, setEditing] = useState<FlowerProduct | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsedPrice = Math.max(1, Number(price) || 50);
    const parsedDeal = dealPrice.trim() ? Number(dealPrice) : undefined;
    const parsedStock = Math.max(0, Number(stock) || 0);
    onAdd({
      id: `fl-${Date.now()}`,
      name: name.trim(),
      category,
      flowerType: flowerType.trim() || category,
      description: description.trim() || `Hand-tied ${category.toLowerCase()} wrapped in natural linen.`,
      priceUsd: parsedPrice,
      dealPriceUsd: parsedDeal && parsedDeal > 0 && parsedDeal < parsedPrice ? parsedDeal : undefined,
      sizes: [
        {label: 'Standard', stemsNote: 'Hand-tied classic', priceDeltaUsd: 0},
        {label: 'Deluxe', stemsNote: 'Fuller florist edit', priceDeltaUsd: 18},
        {label: 'Grand', stemsNote: 'Statement volume', priceDeltaUsd: 38},
      ],
      stock: parsedStock,
      available: parsedStock > 0,
      seasonal,
      featured: false,
      dimensions: dimensions.trim() || undefined,
      careInstructions: care.trim() || 'Place in fresh cool water away from direct heat.',
      occasions: [occasion],
      image: image.trim() || undefined,
      toneBg: '#F4ECE6',
      toneAccent: '#A45A49',
      visualMotif: category.toLowerCase().includes('rose')
        ? 'roses'
        : category.toLowerCase().includes('tulip')
          ? 'tulips'
          : category.toLowerCase().includes('sunflower')
            ? 'sunflowers'
            : category.toLowerCase().includes('lily') || category.toLowerCase().includes('lilies')
              ? 'lilies'
              : category.toLowerCase().includes('orchid')
                ? 'orchids'
                : category.toLowerCase().includes('box')
                  ? 'box'
                  : category.toLowerCase().includes('dried')
                    ? 'dried'
                    : 'mixed',
      wrappingOptions: [...WRAPPING_OPTIONS],
      ribbonColors: [...RIBBON_COLORS],
    });
    setName('');
    setFlowerType('');
    setDealPrice('');
    setDimensions('');
    setImage('');
    setDescription('');
    setSeasonal(false);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
      <form onSubmit={handleCreate} className="h-fit space-y-3 border border-[#E5E0D8] bg-white p-5">
        <h2 className="font-serif text-xl font-medium text-[#1C1917]">Add Flower Product</h2>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Bouquet Name"
          className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
        />
        <input
          type="text"
          value={flowerType}
          onChange={(e) => setFlowerType(e.target.value)}
          placeholder="Flower type (e.g. Red Roses & Eucalyptus)"
          className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs"
          >
            {FLOWER_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs"
          >
            {FLOWER_OCCASIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <input
            type="number"
            min="1"
            step="0.5"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Base USD (→ PKR)"
            className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs tabular-nums"
          />
          <input
            type="number"
            min="1"
            step="0.5"
            value={dealPrice}
            onChange={(e) => setDealPrice(e.target.value)}
            placeholder="Deal"
            className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs tabular-nums"
          />
          <input
            type="number"
            min="0"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            placeholder="Stock"
            className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs tabular-nums"
          />
        </div>
        <input
          type="text"
          value={dimensions}
          onChange={(e) => setDimensions(e.target.value)}
          placeholder="Dimensions (opt., e.g. 42 cm H)"
          className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
        />
        <input
          type="url"
          value={image}
          onChange={(e) => setImage(e.target.value)}
          placeholder="Image URL (optional)"
          className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
        />
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Bouquet description"
          className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs"
        />
        <textarea
          rows={2}
          value={care}
          onChange={(e) => setCare(e.target.value)}
          placeholder="Care instructions"
          className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs"
        />
        <label className="flex items-center gap-2 text-xs text-[#44403C]">
          <input type="checkbox" checked={seasonal} onChange={(e) => setSeasonal(e.target.checked)} className="accent-[#A45A49]" />
          Seasonal Collection
        </label>
        <button type="submit" className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#A45A49] text-sm font-medium text-[#FAF8F4] hover:bg-[#8E4C3D]">
          <Plus className="h-4 w-4" />
          Add Bouquet
        </button>
      </form>

      <div className="overflow-x-auto border border-[#E5E0D8] bg-white">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-[#E5E0D8] bg-[#FAF8F4] text-xs text-[#57534E]">
            <tr>
              <th className="px-4 py-3 font-medium">Name / Type</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EBE2]">
            {flowers.map((f) => (
              <tr key={f.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-[#1C1917]">{f.name}</p>
                  <p className="text-xs text-[#57534E]">{f.flowerType}</p>
                </td>
                <td className="px-4 py-3 text-xs text-[#57534E]">
                  {f.category}
                  {f.seasonal && <span className="block font-medium text-[#B86B35]">Seasonal</span>}
                </td>
                <td className="px-4 py-3 tabular-nums">
                  {formatUsd(f.dealPriceUsd ?? f.priceUsd)}
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    min="0"
                    value={f.stock}
                    onChange={(e) => {
                      const nextStock = Math.max(0, Number(e.target.value) || 0);
                      onUpdate({...f, stock: nextStock, available: nextStock > 0 ? f.available : false});
                    }}
                    className="h-8 w-16 rounded border border-[#E5E0D8] px-2 text-xs tabular-nums"
                  />
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onUpdate({...f, available: !f.available})}
                    className={`rounded border px-2 py-1 text-xs font-medium ${
                      f.available ? 'border-[#1F4A3E]/40 text-[#1F4A3E]' : 'border-[#E5E0D8] text-[#78716C]'
                    }`}
                  >
                    {f.available ? 'Available' : 'Paused'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditing({...f})}
                      aria-label={`Edit ${f.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] text-[#57534E]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(f.id)}
                      aria-label={`Delete ${f.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] text-[#78716C] hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4" onClick={() => setEditing(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdate({...editing, image: editing.image?.trim() || undefined});
              setEditing(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto border border-[#E5E0D8] bg-[#FAF8F4] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-2">
              <h3 className="font-serif text-xl font-medium text-[#1C1917]">Edit Flower Product</h3>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <input type="text" required value={editing.name} onChange={(e) => setEditing({...editing, name: e.target.value})} className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-3 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <select value={editing.category} onChange={(e) => setEditing({...editing, category: e.target.value})} className="h-9 rounded border border-[#E5E0D8] bg-white px-2 text-xs">
                {FLOWER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="text" value={editing.flowerType} onChange={(e) => setEditing({...editing, flowerType: e.target.value})} className="h-9 rounded border border-[#E5E0D8] bg-white px-2 text-xs" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" step="0.5" min="1" value={editing.priceUsd} onChange={(e) => setEditing({...editing, priceUsd: Number(e.target.value)})} className="h-9 rounded border border-[#E5E0D8] bg-white px-2 text-xs tabular-nums" />
              <input type="number" step="0.5" min="0" value={editing.dealPriceUsd ?? ''} onChange={(e) => setEditing({...editing, dealPriceUsd: e.target.value ? Number(e.target.value) : undefined})} placeholder="Deal" className="h-9 rounded border border-[#E5E0D8] bg-white px-2 text-xs tabular-nums" />
              <input type="number" min="0" value={editing.stock} onChange={(e) => setEditing({...editing, stock: Number(e.target.value)})} className="h-9 rounded border border-[#E5E0D8] bg-white px-2 text-xs tabular-nums" />
            </div>
            <input type="url" value={editing.image || ''} onChange={(e) => setEditing({...editing, image: e.target.value})} placeholder="Image URL (optional)" className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-3 text-xs" />
            <textarea rows={2} value={editing.description} onChange={(e) => setEditing({...editing, description: e.target.value})} className="w-full rounded border border-[#E5E0D8] bg-white px-3 py-2 text-xs" />
            <div className="flex gap-4 text-xs">
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={editing.available} onChange={(e) => setEditing({...editing, available: e.target.checked})} />Available</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(editing.seasonal)} onChange={(e) => setEditing({...editing, seasonal: e.target.checked})} />Seasonal</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(editing.featured)} onChange={(e) => setEditing({...editing, featured: e.target.checked})} />Featured</label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="h-9 rounded border border-[#E5E0D8] bg-white px-4 text-xs">Cancel</button>
              <button type="submit" className="h-9 rounded bg-[#A45A49] px-4 text-xs font-medium text-white">Save Changes</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface AdminCoffeeTabProps {
  coffeeItems: CoffeeProduct[];
  onAdd: (item: CoffeeProduct) => void;
  onUpdate: (item: CoffeeProduct) => void;
  onDelete: (id: string) => void;
}

export function AdminCoffeeTab({coffeeItems, onAdd, onUpdate, onDelete}: AdminCoffeeTabProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(COFFEE_CATEGORIES[0]);
  const [tastingNote, setTastingNote] = useState('');
  const [price, setPrice] = useState('5.75');
  const [dealPrice, setDealPrice] = useState('');
  const [stock, setStock] = useState('30');
  const [isDrink, setIsDrink] = useState(true);
  const [seasonal, setSeasonal] = useState(false);
  const [image, setImage] = useState('');
  const [description, setDescription] = useState('');
  const [editing, setEditing] = useState<CoffeeProduct | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsedPrice = Math.max(1, Number(price) || 5);
    const parsedDeal = dealPrice.trim() ? Number(dealPrice) : undefined;
    const parsedStock = Math.max(0, Number(stock) || 0);
    onAdd({
      id: `cf-${Date.now()}`,
      name: name.trim(),
      category,
      tastingNote: tastingNote.trim() || category,
      description: description.trim() || `Crafted ${category.toLowerCase()} offering from Amorahaven Café.`,
      priceUsd: parsedPrice,
      dealPriceUsd: parsedDeal && parsedDeal > 0 && parsedDeal < parsedPrice ? parsedDeal : undefined,
      stock: parsedStock,
      available: parsedStock > 0,
      seasonal,
      featured: false,
      isDrink,
      defaultTemp: isDrink ? (category.toLowerCase().includes('iced') || category.toLowerCase().includes('cold') ? 'Iced' : 'Hot') : 'Room',
      allowsIced: isDrink,
      allowsMilk: isDrink,
      allowsWhippedCream: isDrink,
      image: image.trim() || undefined,
      toneBg: '#EFE6DA',
      toneAccent: '#8B5A2B',
      visualMotif: !isDrink
        ? category.toLowerCase().includes('box')
          ? 'box'
          : category.toLowerCase().includes('accessor')
            ? 'accessory'
            : 'beans'
        : category.toLowerCase().includes('matcha')
          ? 'matcha'
          : category.toLowerCase().includes('iced') || category.toLowerCase().includes('cold')
            ? 'iced'
            : category.toLowerCase().includes('espresso') || category.toLowerCase().includes('americano')
              ? 'espresso'
              : 'latte',
    });
    setName('');
    setTastingNote('');
    setDealPrice('');
    setImage('');
    setDescription('');
    setSeasonal(false);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
      <form onSubmit={handleCreate} className="h-fit space-y-3 border border-[#E5E0D8] bg-white p-5">
        <h2 className="font-serif text-xl font-medium text-[#3E2723]">Add Coffee Product</h2>
        <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Product Name" className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs">
          {COFFEE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="text" value={tastingNote} onChange={(e) => setTastingNote(e.target.value)} placeholder="Flavor / tasting note (e.g. Caramel · Smooth)" className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs" />
        <div className="grid grid-cols-3 gap-2">
          <input type="number" min="0.5" step="0.25" required value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Base USD (→ PKR)" className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs tabular-nums" />
          <input type="number" min="0.5" step="0.25" value={dealPrice} onChange={(e) => setDealPrice(e.target.value)} placeholder="Deal" className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs tabular-nums" />
          <input type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="Stock" className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs tabular-nums" />
        </div>
        <input type="url" value={image} onChange={(e) => setImage(e.target.value)} placeholder="Image URL (optional)" className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs" />
        <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Honest product description" className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs" />
        <div className="flex gap-4 text-xs text-[#44403C]">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={isDrink} onChange={(e) => setIsDrink(e.target.checked)} className="accent-[#3E2723]" />Customizable Drink</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={seasonal} onChange={(e) => setSeasonal(e.target.checked)} className="accent-[#3E2723]" />Seasonal</label>
        </div>
        <button type="submit" className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#3E2723] text-sm font-medium text-[#FAF8F4] hover:bg-[#2F1D1A]">
          <Plus className="h-4 w-4" />
          Add Coffee Item
        </button>
      </form>

      <div className="overflow-x-auto border border-[#E5E0D8] bg-white">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-[#E5E0D8] bg-[#FAF8F4] text-xs text-[#57534E]">
            <tr>
              <th className="px-4 py-3 font-medium">Name / Note</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EBE2]">
            {coffeeItems.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-[#1C1917]">{c.name}</p>
                  <p className="text-xs text-[#57534E]">{c.tastingNote}</p>
                </td>
                <td className="px-4 py-3 text-xs text-[#57534E]">
                  {c.category}
                  {c.seasonal && <span className="block font-medium text-[#B86B35]">Seasonal</span>}
                </td>
                <td className="px-4 py-3 tabular-nums">{formatUsd(c.dealPriceUsd ?? c.priceUsd)}</td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    min="0"
                    value={c.stock}
                    onChange={(e) => {
                      const next = Math.max(0, Number(e.target.value) || 0);
                      onUpdate({...c, stock: next, available: next > 0 ? c.available : false});
                    }}
                    className="h-8 w-16 rounded border border-[#E5E0D8] px-2 text-xs tabular-nums"
                  />
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onUpdate({...c, available: !c.available})}
                    className={`rounded border px-2 py-1 text-xs font-medium ${
                      c.available ? 'border-[#1F4A3E]/40 text-[#1F4A3E]' : 'border-[#E5E0D8] text-[#78716C]'
                    }`}
                  >
                    {c.available ? 'Available' : 'Paused'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    <button type="button" onClick={() => setEditing({...c})} aria-label={`Edit ${c.name}`} className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] text-[#57534E]"><Pencil className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => onDelete(c.id)} aria-label={`Delete ${c.name}`} className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E0D8] text-[#78716C] hover:text-red-700"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4" onClick={() => setEditing(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdate({...editing, image: editing.image?.trim() || undefined});
              setEditing(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto border border-[#E5E0D8] bg-[#FAF8F4] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-2">
              <h3 className="font-serif text-xl font-medium text-[#3E2723]">Edit Coffee Item</h3>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <input type="text" required value={editing.name} onChange={(e) => setEditing({...editing, name: e.target.value})} className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-3 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <select value={editing.category} onChange={(e) => setEditing({...editing, category: e.target.value})} className="h-9 rounded border border-[#E5E0D8] bg-white px-2 text-xs">
                {COFFEE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="text" value={editing.tastingNote} onChange={(e) => setEditing({...editing, tastingNote: e.target.value})} className="h-9 rounded border border-[#E5E0D8] bg-white px-2 text-xs" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" step="0.25" min="0.5" value={editing.priceUsd} onChange={(e) => setEditing({...editing, priceUsd: Number(e.target.value)})} className="h-9 rounded border border-[#E5E0D8] bg-white px-2 text-xs tabular-nums" />
              <input type="number" step="0.25" min="0" value={editing.dealPriceUsd ?? ''} onChange={(e) => setEditing({...editing, dealPriceUsd: e.target.value ? Number(e.target.value) : undefined})} placeholder="Deal" className="h-9 rounded border border-[#E5E0D8] bg-white px-2 text-xs tabular-nums" />
              <input type="number" min="0" value={editing.stock} onChange={(e) => setEditing({...editing, stock: Number(e.target.value)})} className="h-9 rounded border border-[#E5E0D8] bg-white px-2 text-xs tabular-nums" />
            </div>
            <input type="url" value={editing.image || ''} onChange={(e) => setEditing({...editing, image: e.target.value})} placeholder="Image URL (optional)" className="h-9 w-full rounded border border-[#E5E0D8] bg-white px-3 text-xs" />
            <textarea rows={2} value={editing.description} onChange={(e) => setEditing({...editing, description: e.target.value})} className="w-full rounded border border-[#E5E0D8] bg-white px-3 py-2 text-xs" />
            <div className="flex gap-4 text-xs">
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={editing.available} onChange={(e) => setEditing({...editing, available: e.target.checked})} />Available</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(editing.seasonal)} onChange={(e) => setEditing({...editing, seasonal: e.target.checked})} />Seasonal</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(editing.featured)} onChange={(e) => setEditing({...editing, featured: e.target.checked})} />Featured</label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="h-9 rounded border border-[#E5E0D8] bg-white px-4 text-xs">Cancel</button>
              <button type="submit" className="h-9 rounded bg-[#3E2723] px-4 text-xs font-medium text-white">Save Changes</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface AdminPairedTabProps {
  pairedBundles: PairedBundle[];
  flowers: FlowerProduct[];
  coffeeItems: CoffeeProduct[];
  books: Book[];
  onAdd: (bundle: PairedBundle) => void;
  onUpdate: (bundle: PairedBundle) => void;
  onDelete: (id: string) => void;
}

export function AdminPairedTab({
  pairedBundles,
  flowers,
  coffeeItems,
  books,
  onAdd,
  onUpdate,
  onDelete,
}: AdminPairedTabProps) {
  const [title, setTitle] = useState('');
  const [occasion, setOccasion] = useState<string>(FLOWER_OCCASIONS[0]);
  const [flowerId, setFlowerId] = useState(flowers[0]?.id || '');
  const [coffeeId, setCoffeeId] = useState(coffeeItems[0]?.id || '');
  const [bookId, setBookId] = useState('');
  const [regularPrice, setRegularPrice] = useState('78');
  const [bundlePrice, setBundlePrice] = useState('68');
  const [description, setDescription] = useState('');
  const [seasonal, setSeasonal] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const fl = flowers.find((f) => f.id === flowerId);
    const cf = coffeeItems.find((c) => c.id === coffeeId);
    const bk = books.find((b) => b.id === bookId);
    const summary = [
      fl ? fl.name : null,
      cf ? cf.name : null,
      bk ? bk.title : null,
      'Handwritten Linen Card',
    ].filter((x): x is string => Boolean(x));

    onAdd({
      id: `pair-${Date.now()}`,
      title: title.trim(),
      occasion,
      description: description.trim() || 'Curated combination wrapped with linen ribbon and a gift note.',
      flowerId: flowerId || undefined,
      coffeeId: coffeeId || undefined,
      bookId: bookId || undefined,
      includesSummary: summary,
      regularPriceUsd: Math.max(1, Number(regularPrice) || 70),
      bundlePriceUsd: Math.max(1, Number(bundlePrice) || 60),
      seasonal,
      active: true,
      toneBg: '#F2EBE2',
      toneAccent: '#8B5A2B',
    });
    setTitle('');
    setDescription('');
    setBookId('');
    setSeasonal(false);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
      <form onSubmit={handleCreate} className="h-fit space-y-3 border border-[#E5E0D8] bg-white p-5">
        <h2 className="font-serif text-xl font-medium text-[#1C1917]">New Gift Pairing</h2>
        <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Bundle Title" className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm" />
        <select value={occasion} onChange={(e) => setOccasion(e.target.value)} className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs">
          {FLOWER_OCCASIONS.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <select value={flowerId} onChange={(e) => setFlowerId(e.target.value)} className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs">
          <option value="">No Flower Component</option>
          {flowers.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.available ? 'Available' : 'Paused'})</option>)}
        </select>
        <select value={coffeeId} onChange={(e) => setCoffeeId(e.target.value)} className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs">
          <option value="">No Coffee Component</option>
          {coffeeItems.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.available ? 'Available' : 'Paused'})</option>)}
        </select>
        <select value={bookId} onChange={(e) => setBookId(e.target.value)} className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs">
          <option value="">No Book Component (optional)</option>
          {books.slice(0, 40).map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" step="0.5" min="1" value={regularPrice} onChange={(e) => setRegularPrice(e.target.value)} placeholder="Regular USD (→ PKR)" className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs tabular-nums" />
          <input type="number" step="0.5" min="1" value={bundlePrice} onChange={(e) => setBundlePrice(e.target.value)} placeholder="Bundle USD (→ PKR)" className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs tabular-nums" />
        </div>
        <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short pairing description" className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs" />
        <label className="flex items-center gap-2 text-xs text-[#44403C]"><input type="checkbox" checked={seasonal} onChange={(e) => setSeasonal(e.target.checked)} className="accent-[#1F4A3E]" />Seasonal Collection</label>
        <button type="submit" className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#1F4A3E] text-sm font-medium text-[#FAF8F4]">
          <Plus className="h-4 w-4" />
          Save Pairing Bundle
        </button>
      </form>

      <div className="space-y-3">
        {pairedBundles.map((b) => (
          <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 border border-[#E5E0D8] bg-white p-5">
            <div>
              <p className="text-xs text-[#8B5A2B]">{b.occasion}{b.seasonal ? ' · Seasonal' : ''}</p>
              <h3 className="font-serif text-xl font-medium text-[#1C1917]">{b.title}</h3>
              <p className="mt-1 text-xs text-[#57534E]">{b.includesSummary.join(' · ')}</p>
              <p className="mt-1 text-xs tabular-nums text-[#44403C]">
                {formatUsd(b.bundlePriceUsd)} <span className="line-through text-[#78716C]">{formatUsd(b.regularPriceUsd)}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdate({...b, active: !b.active})}
                className={`h-9 rounded border px-3 text-xs font-medium ${b.active ? 'border-[#1F4A3E] bg-[#1F4A3E]/10 text-[#1F4A3E]' : 'border-[#E5E0D8] text-[#57534E]'}`}
              >
                {b.active ? 'Active' : 'Paused'}
              </button>
              <button
                type="button"
                onClick={() => onDelete(b.id)}
                aria-label={`Delete ${b.title}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded border border-[#E5E0D8] text-[#78716C] hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
