import React, { useState } from 'react';
import { ShoppingCart, Search, Globe, CheckCircle2, Tag, ShieldCheck, Truck, Sparkles, X, Plus, Minus, Camera, Sliders, Printer, MapPin } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { Product, Invoice, InvoiceLineItem, ReadymadeVariant } from '../../types/erp';
import { formatINR, todayYMD, uid } from '../../utils/format';
import { VirtualTryOnModal } from '../shared/VirtualTryOnModal';
import { UpiQrSvg } from '../shared/BarcodeSVG';
import { InvoicePrintModal } from '../shared/InvoicePrintModal';

interface CustomerStorefrontViewProps {
  onNavigate?: (tab: string) => void;
}

export const CustomerStorefrontView: React.FC<CustomerStorefrontViewProps> = ({ onNavigate }) => {
  const { state, activeTenant, isAuthenticated, completeInvoice, addProductWithVariants, updateTenantConfig, updateProductImage, notify } = useERP();

  const storefrontCfg = activeTenant.storefrontConfig || {
    heroTitle: 'Customer Online E-Commerce Catalog & AR Virtual Try-On',
    heroSubtitle: 'Experience Lenskart-style Virtual Try-On for suits, coat-pants, and garments before buying online!',
    accentTheme: 'indigo',
    bannerAnnouncement: 'Diwali & Wedding Mahotsav Live! Use coupon code FESTIVE10 at checkout for 10% flat discount.',
    perProductOffers: {},
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'readymade' | 'fabric'>('all');
  const [cart, setCart] = useState<Array<{ product: Product; qty: number; price: number; label: string }>>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'details' | 'upi' | 'success'>('cart');
  const [customerName, setCustomerName] = useState('Ananya Sharma');
  const [customerPhone, setCustomerPhone] = useState('9825012345');
  const [customerAddress, setCustomerAddress] = useState('12 A, Civil Lines, Surat');
  const [fulfillmentMode, setFulfillmentMode] = useState<'delivery' | 'pickup'>('pickup');
  const [promoCode, setPromoCode] = useState('FESTIVE10');
  const [discountApplied, setDiscountApplied] = useState(true);
  const [placedInvoice, setPlacedInvoice] = useState<Invoice | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Virtual Try-On Modal state
  const [virtualTryOnProduct, setVirtualTryOnProduct] = useState<Product | null>(null);

  // Flipkart-style Product Details Modal state
  const [selectedProductDetails, setSelectedProductDetails] = useState<Product | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Add Item to Store Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<'readymade' | 'fabric'>('readymade');
  const [newSellingPrice, setNewSellingPrice] = useState<number>(2499);
  const [newMrp, setNewMrp] = useState<number>(3999);
  const [newHsn, setNewHsn] = useState('6203');
  const [newImage, setNewImage] = useState('https://images.unsplash.com/photo-1596783074918-c84cb06531ca?auto=format&fit=crop&q=80&w=600');

  // Image Manager Modal state
  const [showImageManagerModal, setShowImageManagerModal] = useState(false);

  // Portal Customization Modal state
  const [showCustomizerModal, setShowCustomizerModal] = useState(false);
  const [editHeroTitle, setEditHeroTitle] = useState(storefrontCfg.heroTitle);
  const [editHeroSubtitle, setEditHeroSubtitle] = useState(storefrontCfg.heroSubtitle);
  const [editBanner, setEditBanner] = useState(storefrontCfg.bannerAnnouncement);
  const [editPerProductOffers, setEditPerProductOffers] = useState<Record<string, string>>(storefrontCfg.perProductOffers);

  const filteredProducts = state.products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = categoryFilter === 'all' || p.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discountAmt = discountApplied ? subtotal * 0.1 : 0;
  const taxable = subtotal - discountAmt;
  const gstTotal = taxable * 0.05;
  const grandTotal = taxable + gstTotal;

  const upiUri = `upi://pay?pa=${encodeURIComponent(activeTenant.upiId)}&pn=${encodeURIComponent(
    activeTenant.shopName
  )}&am=${grandTotal.toFixed(2)}&cu=INR&tn=OnlineStoreOrder`;

  const handleAddToCart = (product: Product, sizeLabel = 'Standard Size M/L', colorLabel = 'Standard') => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id && i.label === `${sizeLabel} · ${colorLabel}`);
      if (existing) {
        return prev.map((i) => (i.product.id === product.id && i.label === `${sizeLabel} · ${colorLabel}` ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          product,
          qty: 1,
          price: product.sellingPrice,
          label: `${sizeLabel} · ${colorLabel}`,
        },
      ];
    });
    notify(`Added "${product.name}" (${sizeLabel}, ${colorLabel}) to online bag`);
  };

  const handleAddProductToStore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      notify('Enter product name', 'error');
      return;
    }

    const newProd: Product = {
      id: uid('prod'),
      sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      barcode: `890${Math.floor(100000000 + Math.random() * 900000000)}`,
      name: newName.trim(),
      category: newCategory,
      unitType: newCategory === 'readymade' ? 'PCS' : 'MTR',
      hsnCode: newHsn,
      costPrice: Math.round(newSellingPrice * 0.6),
      sellingPrice: newSellingPrice,
      mrp: newMrp,
      secretCode: 'XYZ',
      supplierId: state.suppliers[0]?.id || 'sup-1',
      branchId: 'br-1',
      collectionId: state.collections[0]?.id || 'col-1',
      styleCode: `ST-${Math.floor(100 + Math.random() * 900)}`,
      image: newImage.trim() || 'https://images.unsplash.com/photo-1596783074918-c84cb06531ca?auto=format&fit=crop&q=80&w=600',
      createdAt: todayYMD(),
      lastSoldAt: todayYMD(),
    };

    const variant: ReadymadeVariant = {
      id: uid('var'),
      productId: newProd.id,
      size: 'L',
      color: 'Royal Blue',
      barcode: newProd.barcode,
      stockQty: 50,
      reorderLevel: 5,
    };

    addProductWithVariants(newProd, [variant]);
    setShowAddModal(false);
    setNewName('');
    notify(`"${newProd.name}" published with image to Main ERP Inventory & Online Store!`);
  };

  const handleSaveCustomizer = (e: React.FormEvent) => {
    e.preventDefault();
    updateTenantConfig({
      storefrontConfig: {
        ...storefrontCfg,
        heroTitle: editHeroTitle,
        heroSubtitle: editHeroSubtitle,
        bannerAnnouncement: editBanner,
        perProductOffers: editPerProductOffers,
      },
    });
    setShowCustomizerModal(false);
    notify('Customer portal customization & per-product offers saved successfully!');
  };

  const handleCompleteOrderWithUpi = () => {
    const invoiceNo = `WEB-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const lineItems: InvoiceLineItem[] = cart.map((ci) => ({
      id: uid('li'),
      productId: ci.product.id,
      name: ci.product.name,
      sku: ci.product.sku,
      barcode: ci.product.barcode,
      category: ci.product.category,
      unitType: ci.product.unitType,
      sizeOrRollLabel: ci.label,
      qty: ci.qty,
      mrp: ci.product.mrp,
      unitPrice: ci.price,
      costPrice: ci.product.costPrice,
      discountPercent: discountApplied ? 10 : 0,
      discountAmount: discountApplied ? (ci.price * ci.qty * 0.1) : 0,
      gstRate: 5,
      gstAmount: Number(((ci.price * ci.qty * 0.9 * 5) / 100).toFixed(2)),
      lineTotal: Number((ci.price * ci.qty * 0.9 * 1.05).toFixed(2)),
      hsnCode: ci.product.hsnCode,
    }));

    const newInvoice: Invoice = {
      id: uid('inv'),
      invoiceNo,
      date: new Date().toISOString(),
      branchId: 'br-1',
      customerId: null,
      customerName: customerName || 'Online Web Patron',
      salesmanId: 'emp-4',
      items: lineItems,
      subtotal,
      discountTotal: discountAmt,
      gstTotal,
      grandTotal,
      creditNoteRedeemed: 0,
      loyaltyRedeemed: 0,
      loyaltyPointsEarned: Math.round(grandTotal / 100),
      payments: [{ mode: 'UPI', amount: grandTotal, reference: 'UPI Gateway Payment Verified' }],
      status: 'completed',
    };

    completeInvoice(newInvoice);
    setPlacedInvoice(newInvoice);
    setCheckoutStep('success');
    setCart([]);
    notify(`Online Order ${invoiceNo} paid via UPI & Tax Bill Generated!`);
  };

  const fashionImages = [
    'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=600',
    'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&q=80&w=600',
    'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&q=80&w=600',
    'https://images.unsplash.com/photo-1596783074918-c84cb06531ca?auto=format&fit=crop&q=80&w=600',
    'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&q=80&w=600',
    'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&q=80&w=600',
  ];

  return (
    <div className="space-y-6">
      {/* Professional Showroom Board / Shop Banner for Dulhan Sadi Emporium */}
      <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-slate-950 border-2 border-amber-500/50 text-white p-6 sm:p-12 min-h-[380px] sm:min-h-[440px] flex flex-col justify-between">
        <div className="absolute inset-0 z-0">
          <img
            src={
              storefrontCfg.bannerImageUrl ||
              'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=1400'
            }
            alt="Dulhan Sadi Emporium Showroom Board"
            className="w-full h-full object-cover filter brightness-75 contrast-110 transform scale-105"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/30" />
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/30 border border-amber-400/50 px-4 py-1.5 text-xs font-bold text-amber-200 backdrop-blur-md shadow-lg">
            <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />
            <span>EXCLUSIVE BRIDAL SHOWROOM · SURAT</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/90 px-3 py-1 text-xs font-bold text-white shadow-md">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verified Store</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setCheckoutStep('cart');
                setIsCartOpen(true);
              }}
              className="relative inline-flex items-center gap-2 rounded-full bg-indigo-600 hover:bg-indigo-500 px-4 py-1.5 text-xs font-bold text-white transition shadow-lg cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Bag ({cart.reduce((s, i) => s + i.qty, 0)})</span>
            </button>
          </div>
        </div>

        <div className="relative z-10 max-w-3xl mt-8 space-y-3">
          <div className="inline-block rounded-md bg-amber-600/90 text-amber-100 font-mono text-[11px] px-3 py-1 font-semibold uppercase tracking-widest shadow-md">
            बुटीक एवं शो रूम
          </div>
          <h1 className="text-4xl sm:text-6xl font-serif font-extrabold tracking-tight text-white leading-tight drop-shadow-md">
            {activeTenant.shopName}
            <span className="block text-2xl sm:text-3xl font-normal text-amber-300 mt-1 font-sans">
              दुल्हन साड़ी इम्पोरियम
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl font-light leading-relaxed">
            {storefrontCfg.heroSubtitle ||
              'Exquisite bridal lehengas, heavy zari silk sarees, and royal wedding collections crafted for your most cherished celebrations.'}
          </p>

          <div className="pt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('catalog-grid');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-600 hover:bg-amber-500 px-6 py-3.5 text-xs font-bold text-white shadow-xl transition cursor-pointer"
            >
              <span>Explore Bridal Collection</span>
            </button>
            <a
              href="https://wa.me/919825044120?text=Namaste,%20I%20want%20to%20enquire%20about%20Bridal%20Sarees%20at%20Dulhan%20Sadi%20Emporium"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 px-6 py-3.5 text-xs font-bold text-white shadow-xl transition cursor-pointer"
            >
              <span>WhatsApp Store Enquiry</span>
            </a>
          </div>
        </div>
      </div>

      {/* Owner & Merchant Management Toolbar — ONLY visible when authenticated into ERP */}
      {isAuthenticated && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              Active Showroom Management:{' '}
              <strong className="text-slate-900 dark:text-white">
                {activeTenant.shopName} (दुल्हन साड़ी इम्पोरियम)
              </strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCustomizerModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5 text-indigo-500" />
              <span>Customize Portal</span>
            </button>
            <button
              type="button"
              onClick={() => setShowImageManagerModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-emerald-500" />
              <span>Product Images</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-semibold text-white transition cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Item</span>
            </button>
          </div>
        </div>
      )}

      {/* Festival Banner Announcement */}
      {storefrontCfg.bannerAnnouncement && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>Festival Offer Announcement:</strong> {storefrontCfg.bannerAnnouncement}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setPromoCode('FESTIVE10');
              setDiscountApplied(true);
              notify('Offer & Coupon applied successfully!');
            }}
            className="rounded-lg bg-amber-600 hover:bg-amber-500 px-3 py-1.5 font-semibold text-white transition cursor-pointer shrink-0"
          >
            Claim Offer
          </button>
        </div>
      )}

      {/* Luxurious Editorial Garment & Suiting Hero Banner (Matching Reference Jewelry Storefront Style) */}
      <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-slate-950 border border-slate-800 text-white p-6 sm:p-10 min-h-[360px] sm:min-h-[420px] flex flex-col justify-between">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=1400"
            alt="Luxury Garment Suiting Hero"
            className="w-full h-full object-cover filter brightness-75 contrast-110 transform scale-105"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/20 border border-amber-400/40 px-3.5 py-1 text-xs font-semibold text-amber-300 backdrop-blur-md">
            <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />
            <span>LIVE SUITING RATE · MERINO &amp; LINEN SHADES</span>
          </div>
          <div className="rounded-2xl bg-black/60 backdrop-blur-md border border-amber-500/30 px-5 py-3 shadow-xl text-right">
            <p className="text-[10px] uppercase font-mono text-amber-400 tracking-wider">Premium Mill Fabric Rate</p>
            <p className="font-mono text-2xl font-bold text-white tracking-tight">₹895 <span className="text-xs font-normal text-slate-300">/ meter</span></p>
            <p className="text-[10px] text-slate-400 mt-0.5">Auto-updates with live mill tariff index.</p>
          </div>
        </div>

        <div className="relative z-10 max-w-2xl mt-8">
          <p className="text-xs uppercase font-mono tracking-widest text-indigo-300 mb-2">Handcrafted Master Tailoring &amp; Ready-to-Wear</p>
          <h2 className="text-3xl sm:text-5xl font-serif font-bold tracking-tight text-white leading-tight">
            Suits &amp; Garments that craft your royal elegance.
          </h2>
          <p className="mt-3 text-sm text-slate-200 leading-relaxed font-light">
            Exquisite Italian linen, pure cotton formal shirts, and bespoke three-piece suits. Every garment is crafted with precision tailoring and a 7-day perfect-fit guarantee.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-300">
            <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>100% Pure Handloom Verified</span>
            </div>
            <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10">
              <MapPin className="w-4 h-4 text-indigo-400" />
              <span>Bespoke Store · {activeTenant.shopName}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search sherwani, sarees, linen fabric rolls..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-4 py-2 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
          {(['all', 'readymade', 'fabric'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md capitalize transition cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {cat === 'all' ? 'All Catalog' : cat === 'readymade' ? 'Readymade Garments' : 'Fabric Rolls'}
            </button>
          ))}
        </div>
      </div>

      {/* Product Catalog Grid with Images & Per-Product Offer Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((p, idx) => {
          const imgUrl = p.image || fashionImages[idx % fashionImages.length];
          const perProductOffer = storefrontCfg.perProductOffers?.[p.id];
          return (
            <div
              key={p.id}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs hover:shadow-md transition flex flex-col relative"
            >
              {perProductOffer && (
                <div className="absolute top-12 left-3 z-10">
                  <span className="rounded-md bg-amber-500 text-slate-950 font-bold text-[10px] px-2 py-1 shadow-md uppercase tracking-wider">
                    {perProductOffer}
                  </span>
                </div>
              )}

              <div
                onClick={() => {
                  setSelectedProductDetails(p);
                  setActiveImageIndex(0);
                }}
                className="aspect-4/3 bg-slate-100 dark:bg-slate-800 relative overflow-hidden group cursor-pointer"
                title="Click to view full details & 3-4 photos"
              >
                <img
                  src={imgUrl}
                  alt={p.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute top-3 left-3">
                  <span className="rounded-full bg-slate-900/80 backdrop-blur-xs px-2.5 py-1 text-[10px] font-semibold text-white uppercase tracking-wider">
                    {p.category}
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">SKU: {p.sku}</span>
                    <span>HSN: {p.hsnCode}</span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                    {p.name}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-mono text-xl font-bold text-slate-900 dark:text-white">
                      {formatINR(p.sellingPrice)}
                    </span>
                    <span className="font-mono text-xs text-slate-400 line-through">
                      {formatINR(p.mrp)}
                    </span>
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      Save {Math.round(((p.mrp - p.sellingPrice) / p.mrp) * 100)}%
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddToCart(p)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 py-2.5 text-xs font-semibold text-white transition shadow-sm cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Add to Bag</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Virtual Try-On Modal */}
      {virtualTryOnProduct && (
        <VirtualTryOnModal
          product={virtualTryOnProduct}
          onClose={() => setVirtualTryOnProduct(null)}
          onAddToCart={(prod, sizeLabel, colorLabel) => handleAddToCart(prod, sizeLabel, colorLabel)}
        />
      )}

      {/* Portal Customizer & Per-Product Offers Modal */}
      {showCustomizerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-800 bg-slate-900 text-white shadow-2xl overflow-hidden p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <Sliders className="w-6 h-6 text-indigo-400" />
                <h3 className="text-lg font-bold">Customize Customer Portal &amp; Offers</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomizerModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomizer} className="space-y-5 text-xs">
              <div className="space-y-4">
                <h4 className="font-semibold text-indigo-400 uppercase tracking-wider text-[11px]">Portal Branding &amp; Banner</h4>
                <div>
                  <label className="block text-slate-400 mb-1">Hero Title</label>
                  <input
                    type="text"
                    value={editHeroTitle}
                    onChange={(e) => setEditHeroTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Hero Subtitle</label>
                  <input
                    type="text"
                    value={editHeroSubtitle}
                    onChange={(e) => setEditHeroSubtitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Festival Offer Announcement Banner</label>
                  <input
                    type="text"
                    value={editBanner}
                    onChange={(e) => setEditBanner(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-800">
                <h4 className="font-semibold text-indigo-400 uppercase tracking-wider text-[11px]">Per-Product Special Offer Badges (Synced from ERP)</h4>
                <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                  {state.products.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 bg-slate-950/50 p-2.5 rounded-xl border border-slate-800">
                      <span className="font-medium text-slate-200 truncate">{p.name} ({p.sku})</span>
                      <input
                        type="text"
                        value={editPerProductOffers[p.id] || ''}
                        onChange={(e) =>
                          setEditPerProductOffers({
                            ...editPerProductOffers,
                            [p.id]: e.target.value,
                          })
                        }
                        placeholder="e.g. 15% OFF Flash Sale"
                        className="w-48 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-white font-mono text-[11px]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCustomizerModal(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2.5 font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-6 py-2.5 font-bold text-white transition shadow-lg cursor-pointer"
                >
                  Save Portal Customization
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Item to Store Modal with Image URL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Add Item to Main ERP Inventory &amp; Online Store
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddProductToStore} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Product / Garment Name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Designer Silk Kurta Set or Linen Fabric Roll"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Product Image (URL or Upload File)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newImage}
                    onChange={(e) => setNewImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono text-slate-900 dark:text-white text-xs"
                  />
                  <label className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-2 text-xs font-semibold text-white cursor-pointer shrink-0">
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (reader.result) {
                              setNewImage(reader.result as string);
                              notify('Image uploaded!');
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as 'readymade' | 'fabric')}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white"
                  >
                    <option value="readymade">Readymade Garment (PCS)</option>
                    <option value="fabric">Fabric Roll (MTR)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                    HSN Code
                  </label>
                  <input
                    type="text"
                    value={newHsn}
                    onChange={(e) => setNewHsn(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    value={newSellingPrice}
                    onChange={(e) => setNewSellingPrice(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    value={newMrp}
                    onChange={(e) => setNewMrp(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2 font-semibold text-white transition shadow-sm cursor-pointer"
                >
                  Publish with Image to ERP &amp; Store
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cart & Step-by-Step Checkout Modal */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-2xs" onClick={() => setIsCartOpen(false)} />
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-indigo-600" />
                <span>Online Shopping Bag ({cart.reduce((s, i) => s + i.qty, 0)})</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {checkoutStep === 'cart' && (
                <>
                  {cart.length === 0 ? (
                    <div className="text-center py-12 space-y-3">
                      <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto" />
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Your bag is empty.</p>
                      <p className="text-xs text-slate-400">Add garments or fabric rolls from the catalog above.</p>
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {cart.map((item, idx) => (
                          <div key={idx} className="py-3 flex items-center justify-between text-xs">
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white">{item.product.name}</p>
                              <p className="text-slate-500 font-mono">
                                {formatINR(item.price)} × {item.qty} ({item.label})
                              </p>
                            </div>
                            <div className="flex items-center gap-2 font-mono font-bold text-slate-900 dark:text-white">
                              {formatINR(item.price * item.qty)}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs font-mono">
                        <div className="flex justify-between text-slate-600 dark:text-slate-400">
                          <span>Subtotal</span>
                          <span>{formatINR(subtotal)}</span>
                        </div>
                        {discountApplied && (
                          <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                            <span>Festival Promo ({promoCode})</span>
                            <span>-{formatINR(discountAmt)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-slate-600 dark:text-slate-400">
                          <span>Estimated GST (5%)</span>
                          <span>{formatINR(gstTotal)}</span>
                        </div>
                        <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-800">
                          <span>Grand Total</span>
                          <span>{formatINR(grandTotal)}</span>
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}

              {checkoutStep === 'details' && (
                <div className="space-y-4 text-xs">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">Step 1: Enter Customer Details</h4>
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Customer Full Name</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Mobile Number (WhatsApp)</label>
                    <input
                      type="text"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Delivery / Billing Address</label>
                    <textarea
                      rows={2}
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {checkoutStep === 'upi' && (
                <div className="space-y-4 text-center">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">Step 2: Scan UPI QR &amp; Pay</h4>
                  <p className="text-xs text-slate-500">Scan using GPay, PhonePe, Paytm or any UPI app</p>
                  <div className="flex justify-center p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
                    <UpiQrSvg upiUri={upiUri} size={120} />
                  </div>
                  <p className="font-mono text-base font-bold text-slate-900 dark:text-white">
                    Amount: {formatINR(grandTotal)}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono">UPI ID: {activeTenant.upiId}</p>
                </div>
              )}

              {checkoutStep === 'success' && placedInvoice && (
                <div className="space-y-4 text-center py-6">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h4 className="font-bold text-slate-900 dark:text-white text-base">Payment Verified &amp; Bill Generated!</h4>
                  <p className="text-xs text-slate-500 font-mono">Invoice #{placedInvoice.invoiceNo}</p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setShowPrintModal(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>View &amp; Print Tax Invoice</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Navigation */}
            {cart.length > 0 && checkoutStep === 'cart' && (
              <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('details')}
                  className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-sm font-bold text-white transition shadow-lg cursor-pointer"
                >
                  Proceed to Checkout ({formatINR(grandTotal)})
                </button>
              </div>
            )}

            {checkoutStep === 'details' && (
              <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('cart')}
                  className="w-1/3 rounded-xl border border-slate-300 dark:border-slate-700 py-3 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setCheckoutStep('upi')}
                  className="w-2/3 rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-sm font-bold text-white transition shadow-lg cursor-pointer"
                >
                  Proceed to UPI Payment
                </button>
              </div>
            )}

            {checkoutStep === 'upi' && (
              <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('details')}
                  className="w-1/3 rounded-xl border border-slate-300 dark:border-slate-700 py-3 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleCompleteOrderWithUpi}
                  className="w-2/3 rounded-xl bg-emerald-600 hover:bg-emerald-500 py-3 text-sm font-bold text-white transition shadow-lg cursor-pointer"
                >
                  Confirm Payment &amp; Generate Bill
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Invoice Print Modal for generated tax bill */}
      {showPrintModal && placedInvoice && (
        <InvoicePrintModal
          invoice={placedInvoice}
          onClose={() => {
            setShowPrintModal(false);
            setIsCartOpen(false);
            setCheckoutStep('cart');
          }}
        />
      )}
      {/* Image Manager Modal */}
      {showImageManagerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-3xl border border-slate-800 bg-slate-900 text-white shadow-2xl overflow-hidden p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <Camera className="w-6 h-6 text-emerald-400" />
                <h3 className="text-lg font-bold">Upload &amp; Manage Images for Every Product</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowImageManagerModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Upload image files directly from your computer, paste an image URL, or pick from popular garment styles. Changes sync instantly to both the ERP inventory and online storefront.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-2">
              {state.products.map((p) => (
                <div key={p.id} className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4 flex items-center gap-4">
                  <img
                    src={p.image || 'https://images.unsplash.com/photo-1596783074918-c84cb06531ca?auto=format&fit=crop&q=80&w=200'}
                    alt={p.name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-700"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div>
                      <h4 className="font-semibold text-white truncate text-xs">{p.name}</h4>
                      <p className="text-[11px] text-slate-400 font-mono">SKU: {p.sku} · {p.category}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={p.image || ''}
                        onChange={(e) => updateProductImage(p.id, e.target.value)}
                        placeholder="Paste Image URL..."
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-mono text-white"
                      />
                      <label className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer shrink-0">
                        <span>Upload File</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (reader.result) {
                                  updateProductImage(p.id, reader.result as string);
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowImageManagerModal(false)}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                Done / Save All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Flipkart-Style Full-Page Product Detail Modal */}
      {selectedProductDetails && (() => {
        const p = selectedProductDetails;
        const gallery = [
          p.image || 'https://images.unsplash.com/photo-1596783074918-c84cb06531ca?auto=format&fit=crop&q=80&w=800',
          'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=800',
          'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&q=80&w=800',
          'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&q=80&w=800',
        ];
        const activeImg = gallery[activeImageIndex] || gallery[0];
        const ratingVal = 4.5;
        const reviewCount = 1240;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-2 sm:p-6 overflow-y-auto">
            <div className="w-full max-w-5xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col md:flex-row relative">
              <button
                type="button"
                onClick={() => setSelectedProductDetails(null)}
                className="absolute top-4 right-4 z-20 p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer shadow-md"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Left Column: 3-4 Thumbnails & Big Active Image (Flipkart Style) */}
              <div className="w-full md:w-1/2 p-6 flex flex-col sm:flex-row gap-4 bg-slate-50 dark:bg-slate-950/50">
                <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto shrink-0">
                  {gallery.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      className={`w-16 h-20 rounded-xl overflow-hidden border-2 transition cursor-pointer shrink-0 ${
                        activeImageIndex === idx ? 'border-indigo-600 shadow-md scale-105' : 'border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt={`Angle ${idx + 1}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </button>
                  ))}
                </div>

                <div className="flex-1 aspect-square rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden relative group flex items-center justify-center">
                  <img src={activeImg} alt={p.name} className="w-full h-full object-cover group-hover:scale-110 transition duration-500" referrerPolicy="no-referrer" />
                  <div className="absolute bottom-4 left-4">
                    <span className="rounded-full bg-slate-900/80 backdrop-blur-xs px-3 py-1 text-xs font-semibold text-white">
                      Angle {activeImageIndex + 1} of 4
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Product Info, Rating, Pricing & Buy */}
              <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col justify-between space-y-6 overflow-y-auto max-h-[85vh]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono">SKU: {p.sku}</span>
                    <span className="font-mono">HSN: {p.hsnCode}</span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                    {p.name}
                  </h2>

                  {/* Rating Badge (Flipkart Style) */}
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white shadow-xs">
                      <span>{ratingVal}</span>
                      <span>★</span>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {reviewCount.toLocaleString()} Ratings &amp; 318 Verified Reviews
                    </span>
                  </div>

                  {/* Pricing */}
                  <div className="flex items-baseline gap-3 pt-2">
                    <span className="font-mono text-3xl font-extrabold text-slate-900 dark:text-white">
                      {formatINR(p.sellingPrice)}
                    </span>
                    <span className="font-mono text-base text-slate-400 line-through">
                      {formatINR(p.mrp)}
                    </span>
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {Math.round(((p.mrp - p.sellingPrice) / p.mrp) * 100)}% off
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">Inclusive of all taxes. Free delivery on prepaid orders.</p>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Select Size:</span>
                      <span className="text-indigo-600 dark:text-indigo-400 cursor-pointer hover:underline">Size Chart</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                        <button key={sz} type="button" className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:border-indigo-600 dark:hover:border-indigo-500 transition cursor-pointer">
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Customer Reviews Snippet */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-4 space-y-2 text-xs">
                    <h4 className="font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                      <span>Verified Buyer Review</span>
                      <span className="text-emerald-600 font-bold">5.0 ★</span>
                    </h4>
                    <p className="text-slate-600 dark:text-slate-400 italic">
                      &ldquo;Superb fabric quality, stitching is premium, and the virtual try-on gave exact confidence before ordering for the family wedding!&rdquo;
                    </p>
                    <p className="text-[10px] text-slate-400 font-mono">- Raghavendra M., Surat</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      handleAddToCart(p);
                      setSelectedProductDetails(null);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 py-3.5 text-xs font-bold text-white shadow-lg transition cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Add to Bag</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
      {/* Staff / Merchant ERP Login Footer Link */}
      <div className="mt-16 pt-6 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p>© 2026 {activeTenant.shopName}. All rights reserved. Powered by VastraLoom ERP.</p>
        <button
          type="button"
          onClick={() => onNavigate?.('dashboard')}
          className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
        >
          <span>Merchant ERP / Staff Portal Login</span>
        </button>
      </div>
    </div>
  );
};
