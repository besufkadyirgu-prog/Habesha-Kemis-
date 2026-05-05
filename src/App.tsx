import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ShoppingBag, Settings, History, Plus, ShoppingCart, User, CheckCircle2, AlertCircle, TrendingUp, Package, Languages } from "lucide-react";
import { Product, OrderItem, Customer, ReportData } from "./types";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { translations, Language } from "./translations";

export default function App() {
  const [view, setView] = useState<"shop" | "cart" | "admin" | "custom">("shop");
  const [adminSection, setAdminSection] = useState<"reports" | "products" | "orders" | "customers">("reports");
  const [lang, setLang] = useState<Language>("en");
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);

  const t = translations[lang];

  useEffect(() => {
    fetchProducts();
    if (view === "admin") fetchReport();
  }, [view]);

  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      console.error("Failed to fetch products", err);
    }
  };

  const fetchReport = async () => {
    try {
      const res = await fetch("/api/reports");
      const data = await res.json();
      setReportData(data);
    } catch (err) {
      console.error("Failed to fetch reports", err);
    }
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) {
        return prev.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { id: product.id, name: product.name, price: product.price, quantity: 1 }];
    });
    setView("cart");
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleCheckout = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsProcessing(true);
    
    const formData = new FormData(e.currentTarget);
    const customer: Customer = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      address: formData.get("address") as string,
    };

    const customDetails = formData.get("customDetails") as string;

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer,
          items: cart,
          customDetails,
          totalAmount
        })
      });

      if (res.ok) {
        setCart([]);
        setOrderComplete(true);
        setTimeout(() => {
          setOrderComplete(false);
          setView("shop");
        }, 3000);
      }
    } catch (err) {
      console.error("Checkout failed", err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProductSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const productData = {
      name: formData.get("name") as string,
      category: formData.get("category") as string,
      price: Number(formData.get("price")),
      stock: Number(formData.get("stock")),
      description: formData.get("description") as string,
      image: formData.get("image") as string,
    };

    try {
      const url = editingProduct ? `/api/products/${editingProduct.id}` : "/api/products";
      const method = editingProduct ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productData),
      });

      if (res.ok) {
        setShowProductForm(false);
        setEditingProduct(null);
        fetchProducts();
      }
    } catch (err) {
      console.error("Failed to save product", err);
    }
  };

  const handleProductDelete = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (res.ok) fetchProducts();
    } catch (err) {
      console.error("Failed to delete product", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] font-sans text-[#1A1A1A]">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-[#F5F5F0]/80 backdrop-blur-md border-b border-[#5A5A40]/10">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView("shop")}>
            <div className="w-10 h-10 bg-[#5A5A40] rounded-full flex items-center justify-center text-white scale-90 sm:scale-100">
              <ShoppingBag size={20} />
            </div>
            <h1 className="font-serif text-2xl font-bold tracking-tight text-[#5A5A40]">{t.shopName}</h1>
          </div>
          
          <div className="flex items-center gap-4 sm:gap-8 overflow-x-auto pb-1 sm:pb-0">
            <button onClick={() => setLang(lang === "en" ? "am" : "en")} className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#5A5A40] bg-white px-2 py-1 rounded-full border border-[#5A5A40]/10 hover:bg-[#F5F5F0]">
              <Languages size={12} /> {lang === "en" ? "Amharic" : "English"}
            </button>
            <button onClick={() => setView("shop")} className={`text-sm font-medium uppercase tracking-widest ${view === "shop" ? "text-[#5A5A40] border-b-2 border-[#5A5A40] py-1" : "text-[#1A1A1A]/60"}`}>{t.shop}</button>
            <button onClick={() => setView("custom")} className={`text-sm font-medium uppercase tracking-widest ${view === "custom" ? "text-[#5A5A40] border-b-2 border-[#5A5A40] py-1" : "text-[#1A1A1A]/60"}`}>{t.customOrder}</button>
            <button onClick={() => setView("admin")} className={`text-sm font-medium uppercase tracking-widest flex items-center gap-1 ${view === "admin" ? "text-[#5A5A40] border-b-2 border-[#5A5A40] py-1" : "text-[#1A1A1A]/60"}`}>
              <Settings size={14} /> {t.admin}
            </button>
            <button onClick={() => setView("cart")} className="relative">
              <ShoppingCart size={22} className="text-[#5A5A40]" />
              {cart.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-[#F27D26] text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                  {cart.reduce((a, b) => a + b.quantity, 0)}
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {view === "shop" && (
            <motion.div
              key="shop"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div className="text-center space-y-4 max-w-2xl mx-auto">
                <h2 className="font-serif text-5xl font-medium italic text-[#5A5A40]">{t.heroTitle}</h2>
                <p className="text-[#1A1A1A]/60 text-lg">{t.heroSubtitle}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                {products.map(product => (
                  <motion.div
                    key={product.id}
                    whileHover={{ y: -8 }}
                    className="group bg-white rounded-[32px] overflow-hidden border border-[#5A5A40]/5 transition-all shadow-sm hover:shadow-xl"
                  >
                    <div className="aspect-[4/5] overflow-hidden relative">
                      <img src={product.image} alt={product.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                      <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-[#5A5A40]">
                        {product.category}
                      </div>
                    </div>
                    <div className="p-8 space-y-4">
                      <div className="flex justify-between items-start">
                        <h3 className="font-serif text-2xl font-semibold leading-tight">{product.name}</h3>
                        <span className="text-xl font-medium text-[#5A5A40]">{product.price} ETB</span>
                      </div>
                      <p className="text-sm text-[#1A1A1A]/60 line-clamp-2 leading-relaxed">{product.description}</p>
                      <div className="flex items-center justify-between pt-4">
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded ${product.stock > 0 ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"}`}>
                          {product.stock > 0 ? `${product.stock} ${t.inStock}` : t.soldOut}
                        </span>
                        <button
                          disabled={product.stock === 0}
                          onClick={() => addToCart(product)}
                          className="px-6 py-2 bg-[#5A5A40] text-white rounded-full text-sm font-medium transition-all hover:bg-[#4A4A30] disabled:opacity-50"
                        >
                          {t.addToBag}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {view === "cart" && (
            <motion.div
              key="cart"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-4xl mx-auto"
            >
              {orderComplete ? (
                <div className="text-center py-20 space-y-6">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 size={40} />
                  </motion.div>
                  <h2 className="font-serif text-4xl">{t.orderConfirmed}</h2>
                  <p className="text-[#1A1A1A]/60">{t.orderConfirmedMsg}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
                  <div className="lg:col-span-3 space-y-8">
                    <h2 className="font-serif text-4xl">{t.yourSelection}</h2>
                    {cart.length === 0 ? (
                      <div className="py-12 text-center bg-white rounded-[32px] border border-dashed border-[#5A5A40]/20">
                        <p className="text-[#1A1A1A]/40 italic">{t.emptyBag}</p>
                        <button onClick={() => setView("shop")} className="mt-4 text-[#5A5A40] font-medium underline underline-offset-4">{t.returnToShop}</button>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {cart.map(item => (
                          <div key={item.id} className="flex gap-6 items-center p-4 bg-white rounded-2xl border border-[#5A5A40]/5">
                            <div className="flex-1">
                              <h4 className="font-medium text-lg">{item.name}</h4>
                              <p className="text-sm text-[#1A1A1A]/40">{item.price} ETB each</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="font-medium">Qty: {item.quantity}</span>
                              <button onClick={() => removeFromCart(item.id)} className="text-red-400 hover:text-red-600 transition-colors">
                                <Plus size={20} className="rotate-45" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-2">
                    <div className="bg-white p-8 rounded-[32px] shadow-sm border border-[#5A5A40]/5 space-y-8">
                      <h3 className="font-serif text-2xl">{t.secureCheckout}</h3>
                      <form onSubmit={handleCheckout} className="space-y-6">
                        <div className="space-y-4">
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">{t.personalInfo}</label>
                          <input required name="name" placeholder={t.fullName} className="w-full px-5 py-3 rounded-xl bg-[#F5F5F0]/50 border border-[#5A5A40]/10 focus:outline-none focus:border-[#5A5A40]" />
                          <input required name="email" type="email" placeholder={t.email} className="w-full px-5 py-3 rounded-xl bg-[#F5F5F0]/50 border border-[#5A5A40]/10 focus:outline-none focus:border-[#5A5A40]" />
                          <input required name="phone" placeholder={t.phone} className="w-full px-5 py-3 rounded-xl bg-[#F5F5F0]/50 border border-[#5A5A40]/10 focus:outline-none focus:border-[#5A5A40]" />
                          <textarea required name="address" placeholder={t.address} rows={3} className="w-full px-5 py-3 rounded-xl bg-[#F5F5F0]/50 border border-[#5A5A40]/10 focus:outline-none focus:border-[#5A5A40]" />
                        </div>

                        <div className="pt-4 border-t border-[#5A5A40]/10 space-y-4">
                          <div className="space-y-3 bg-[#F5F5F0]/50 p-4 rounded-xl border border-[#5A5A40]/5">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">{t.paymentMethods}</p>
                            <div className="flex justify-between text-sm">
                              <span className="opacity-60">{t.cbeAccount}:</span>
                              <span className="font-mono font-bold text-[#5A5A40]">1000473617084</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="opacity-60">{t.telebirr}:</span>
                              <span className="font-mono font-bold text-[#5A5A40]">0928532375</span>
                            </div>
                          </div>
                          <div className="flex justify-between items-center text-xl font-medium">
                            <span>{t.total}</span>
                            <span>{totalAmount} ETB</span>
                          </div>
                          <button
                            type="submit"
                            disabled={cart.length === 0 || isProcessing}
                            className="w-full py-4 bg-[#5A5A40] text-white rounded-full font-medium transition-all hover:bg-[#4A4A30] disabled:opacity-50 flex items-center justify-center gap-2"
                          >
                            {isProcessing ? t.processing : t.completePurchase}
                          </button>
                          <div className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest text-green-600">
                            <CheckCircle2 size={12} /> {t.securePayment}
                          </div>
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {view === "custom" && (
            <motion.div
              key="custom"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="max-w-3xl mx-auto space-y-12"
            >
              <div className="text-center space-y-4">
                <h2 className="font-serif text-5xl italic text-[#5A5A40]">{t.bespokeTitle}</h2>
                <p className="text-[#1A1A1A]/60">{t.bespokeSubtitle}</p>
              </div>

              <div className="bg-white p-12 rounded-[40px] shadow-sm border border-[#5A5A40]/5">
                <form onSubmit={handleCheckout} className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40 border-b border-[#5A5A40]/10 pb-2">{t.clientDetails}</h4>
                      <input required name="name" placeholder={t.fullName} className="w-full px-5 py-3 rounded-xl bg-[#F5F5F0]/50 border border-[#5A5A40]/10" />
                      <input required name="email" type="email" placeholder={t.email} className="w-full px-5 py-3 rounded-xl bg-[#F5F5F0]/50 border border-[#5A5A40]/10" />
                      <input required name="phone" placeholder={t.phone} className="w-full px-5 py-3 rounded-xl bg-[#F5F5F0]/50 border border-[#5A5A40]/10" />
                      <textarea required name="address" placeholder={t.address} className="w-full px-5 py-3 rounded-xl bg-[#F5F5F0]/50 border border-[#5A5A40]/10" />
                    </div>
                    <div className="space-y-6">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40 border-b border-[#5A5A40]/10 pb-2">{t.customization}</h4>
                      <textarea required name="customDetails" placeholder={t.customPlaceholder} rows={8} className="w-full px-5 py-3 rounded-xl bg-[#F5F5F0]/50 border border-[#5A5A40]/10 focus:outline-none focus:border-[#5A5A40]" />
                    </div>
                  </div>
                  <div className="flex items-center gap-4 pt-6 border-t border-[#5A5A40]/10">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{t.bespokeDeposit}: 500 ETB</p>
                      <p className="text-xs text-[#1A1A1A]/40 italic">{t.bespokeDisclaimer}</p>
                    </div>
                    <button type="submit" className="px-10 py-4 bg-[#F27D26] text-white rounded-full font-medium hover:bg-[#E06D1B] transition-colors">
                      {t.startProject}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}

          {view === "admin" && (
            <motion.div
              key="admin"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-12"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div className="space-y-2">
                  <h2 className="font-serif text-5xl font-medium text-[#5A5A40]">{t.management}</h2>
                  <p className="text-[#1A1A1A]/60">{t.managementSubtitle}</p>
                </div>
                <div className="flex gap-4 items-center">
                   <div className="bg-white flex rounded-full p-1 border border-[#5A5A40]/10">
                      <button 
                        onClick={() => setAdminSection("reports")}
                        className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${adminSection === "reports" ? "bg-[#5A5A40] text-white" : "text-[#1A1A1A]/40"}`}
                      >
                        {t.salesByCategory}
                      </button>
                      <button 
                        onClick={() => setAdminSection("orders")}
                        className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${adminSection === "orders" ? "bg-[#5A5A40] text-white" : "text-[#1A1A1A]/40"}`}
                      >
                        {t.allOrders}
                      </button>
                      <button 
                        onClick={() => setAdminSection("customers")}
                        className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${adminSection === "customers" ? "bg-[#5A5A40] text-white" : "text-[#1A1A1A]/40"}`}
                      >
                        {t.customers}
                      </button>
                      <button 
                        onClick={() => setAdminSection("products")}
                        className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${adminSection === "products" ? "bg-[#5A5A40] text-white" : "text-[#1A1A1A]/40"}`}
                      >
                        {t.manageProducts}
                      </button>
                   </div>
                   {adminSection === "reports" && (
                     <div className="bg-white px-6 py-4 rounded-2xl border border-[#5A5A40]/5 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40 italic">{t.totalRevenue}</p>
                        <p className="text-3xl font-serif text-[#F27D26]">{reportData?.totalSales.toLocaleString() || 0} ETB</p>
                     </div>
                   )}
                </div>
              </div>

              {adminSection === "reports" && reportData && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  {/* Sales report */}
                  <div className="bg-white p-8 rounded-[32px] border border-[#5A5A40]/5 space-y-6">
                    <div className="flex items-center gap-2">
                      <TrendingUp size={18} className="text-[#5A5A40]" />
                      <h3 className="font-serif text-2xl font-semibold">{t.salesByCategory}</h3>
                    </div>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={reportData.salesByCategory}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#5A5A4020" />
                          <XAxis dataKey="name" fontSize={11} stroke="#1A1A1A" axisLine={false} tickLine={false} />
                          <YAxis fontSize={11} stroke="#1A1A1A" axisLine={false} tickLine={false} />
                          <Tooltip 
                            contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                            cursor={{ fill: 'rgba(90, 90, 64, 0.05)' }} 
                          />
                          <Bar dataKey="value" fill="#5A5A40" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Inventory levels */}
                  <div className="bg-white p-8 rounded-[32px] border border-[#5A5A40]/5 space-y-6">
                    <div className="flex items-center gap-2">
                      <Package size={18} className="text-[#5A5A40]" />
                      <h3 className="font-serif text-2xl font-semibold">{t.inventoryStatus}</h3>
                    </div>
                    <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                       {reportData.inventoryLevels.map((item, idx) => (
                         <div key={idx} className="flex justify-between items-center py-2 border-b border-[#5A5A40]/5 last:border-0">
                           <span className="text-sm font-medium">{item.name}</span>
                           <div className="flex items-center gap-3">
                              <div className="w-24 h-2 bg-[#F5F5F0] rounded-full overflow-hidden">
                                 <div className="h-full bg-[#5A5A40]" style={{ width: `${Math.min(100, (item.stock / 30) * 100)}%` }} />
                              </div>
                              <span className={`text-xs font-bold ${item.stock < 5 ? "text-red-500" : "text-[#5A5A40]"}`}>{item.stock}</span>
                           </div>
                         </div>
                       ))}
                    </div>
                  </div>

                  {/* Recent Transactions */}
                  <div className="lg:col-span-2 bg-white p-8 rounded-[32px] border border-[#5A5A40]/5 space-y-6">
                    <div className="flex items-center gap-2">
                      <History size={18} className="text-[#5A5A40]" />
                      <h3 className="font-serif text-2xl font-semibold">{t.recentTransactions}</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-[#5A5A40]/10">
                            <th className="pb-4 text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">Transaction ID</th>
                            <th className="pb-4 text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">Order ID</th>
                            <th className="pb-4 text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">{t.total} (ETB)</th>
                            <th className="pb-4 text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">Method</th>
                            <th className="pb-4 text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">Status</th>
                            <th className="pb-4 text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#5A5A40]/5">
                          {reportData.recentTransactions.map(tx => (
                            <tr key={tx.id} className="group">
                              <td className="py-4 font-mono text-xs">{tx.id}</td>
                              <td className="py-4 text-sm font-medium">{tx.orderId}</td>
                              <td className="py-4 text-sm font-bold text-[#F27D26]">{tx.amount} ETB</td>
                              <td className="py-4 text-sm opacity-60">{tx.method}</td>
                              <td className="py-4">
                                <span className="px-2 py-1 bg-green-50 text-green-600 text-[10px] font-bold rounded uppercase tracking-tighter">{tx.status}</span>
                              </td>
                              <td className="py-4 text-xs opacity-40">{new Date(tx.date).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {adminSection === "orders" && reportData && (
                <div className="bg-white p-8 rounded-[32px] border border-[#5A5A40]/5 space-y-6">
                  <h3 className="font-serif text-3xl">{t.allOrders}</h3>
                  <div className="space-y-6">
                    {reportData.allOrders.map(order => (
                      <div key={order.id} className="p-6 rounded-2xl bg-[#F5F5F0]/30 border border-[#5A5A40]/5 space-y-4">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40] bg-white px-2 py-1 rounded">#{order.id}</span>
                            <h4 className="font-bold text-lg mt-1">{order.customer.name}</h4>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-serif text-[#F27D26]">{order.totalAmount} ETB</p>
                            <span className="text-xs opacity-40">{new Date(order.date).toLocaleString()}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                          <div className="space-y-1 opacity-70">
                            <p><strong>{t.email}:</strong> {order.customer.email}</p>
                            <p><strong>{t.phone}:</strong> {order.customer.phone}</p>
                            <p><strong>{t.address}:</strong> {order.customer.address}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[10px] font-bold uppercase tracking-widest opacity-30">Items</p>
                            {order.items.map(item => (
                              <p key={item.id} className="text-xs">• {item.name} x{item.quantity}</p>
                            ))}
                            {order.customDetails && (
                              <div className="mt-2 p-3 bg-white rounded-lg border border-[#5A5A40]/5 italic text-xs">
                                "{order.customDetails}"
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {reportData.allOrders.length === 0 && <p className="text-center py-10 opacity-30">{t.noOrders}</p>}
                  </div>
                </div>
              )}

              {adminSection === "customers" && reportData && (
                <div className="bg-white p-8 rounded-[32px] border border-[#5A5A40]/5 space-y-6">
                  <h3 className="font-serif text-3xl">{t.customers}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     {reportData.allCustomers.map(customer => (
                       <div key={customer.id} className="p-6 rounded-2xl bg-[#F5F5F0]/30 border border-[#5A5A40]/5 space-y-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-[#5A5A40] rounded-full flex items-center justify-center text-white">
                              <User size={20} />
                            </div>
                            <h4 className="font-bold text-lg">{customer.name}</h4>
                          </div>
                          <div className="space-y-1 text-sm opacity-70">
                            <p>{customer.email}</p>
                            <p>{customer.phone}</p>
                            <p className="text-xs mt-2 italic">{customer.address}</p>
                          </div>
                       </div>
                     ))}
                     {reportData.allCustomers.length === 0 && <p className="col-span-full text-center py-10 opacity-30">{t.noCustomers}</p>}
                  </div>
                </div>
              )}

              {adminSection === "products" && (
                <div className="space-y-10">
                  <div className="flex justify-between items-center">
                    <h3 className="font-serif text-3xl">{t.manageProducts}</h3>
                    <button 
                      onClick={() => { setEditingProduct(null); setShowProductForm(true); }}
                      className="flex items-center gap-2 px-6 py-3 bg-[#5A5A40] text-white rounded-full text-sm font-bold uppercase tracking-widest transition-all hover:bg-[#4A4A30]"
                    >
                      <Plus size={16} /> {t.addProduct}
                    </button>
                  </div>

                  {showProductForm && (
                     <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-8 rounded-[32px] border border-[#5A5A40]/10 shadow-lg">
                        <form onSubmit={handleProductSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                           <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">{t.productName}</label>
                              <input required name="name" defaultValue={editingProduct?.name} className="w-full px-4 py-2 bg-[#F5F5F0] border border-[#5A5A40]/10 rounded-xl focus:outline-none focus:border-[#5A5A40]" />
                           </div>
                           <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">{t.category}</label>
                              <input required name="category" defaultValue={editingProduct?.category} className="w-full px-4 py-2 bg-[#F5F5F0] border border-[#5A5A40]/10 rounded-xl focus:outline-none focus:border-[#5A5A40]" />
                           </div>
                           <div className="space-y-1">
                              <label className="text-[10px) font-bold uppercase tracking-widest text-[#1A1A1A]/40">{t.price}</label>
                              <input required name="price" type="number" defaultValue={editingProduct?.price} className="w-full px-4 py-2 bg-[#F5F5F0] border border-[#5A5A40]/10 rounded-xl focus:outline-none focus:border-[#5A5A40]" />
                           </div>
                           <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">{t.stock}</label>
                              <input required name="stock" type="number" defaultValue={editingProduct?.stock} className="w-full px-4 py-2 bg-[#F5F5F0] border border-[#5A5A40]/10 rounded-xl focus:outline-none focus:border-[#5A5A40]" />
                           </div>
                           <div className="md:col-span-2 space-y-1">
                              <label className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">{t.imageUrl}</label>
                              <input required name="image" defaultValue={editingProduct?.image} className="w-full px-4 py-2 bg-[#F5F5F0] border border-[#5A5A40]/10 rounded-xl focus:outline-none focus:border-[#5A5A40]" />
                           </div>
                           <div className="md:col-span-2 space-y-1">
                              <label className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">{t.description}</label>
                              <textarea required name="description" rows={3} defaultValue={editingProduct?.description} className="w-full px-4 py-2 bg-[#F5F5F0] border border-[#5A5A40]/10 rounded-xl focus:outline-none focus:border-[#5A5A40]" />
                           </div>
                           <div className="md:col-span-2 flex justify-end gap-4 pt-4">
                              <button type="button" onClick={() => { setShowProductForm(false); setEditingProduct(null); }} className="px-6 py-2 text-sm font-bold uppercase tracking-widest text-[#1A1A1A]/40 hover:text-[#1A1A1A]">{t.cancel}</button>
                              <button type="submit" className="px-8 py-2 bg-[#5A5A40] text-white rounded-full text-sm font-bold uppercase tracking-widest hover:bg-[#4A4A30] transition-all">{t.save}</button>
                           </div>
                        </form>
                     </motion.div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map(product => (
                      <div key={product.id} className="bg-white p-6 rounded-[24px] border border-[#5A5A40]/5 flex gap-4 transition-all hover:shadow-md">
                        <img src={product.image} className="w-20 h-20 object-cover rounded-xl" />
                        <div className="flex-1 space-y-1">
                          <h4 className="font-bold text-sm leading-tight line-clamp-1">{product.name}</h4>
                          <p className="text-[10px] text-[#5A5A40] font-bold uppercase tracking-widest">{product.category}</p>
                          <p className="text-xs font-semibold">{product.price} ETB • {product.stock} {t.inStock}</p>
                          <div className="flex gap-4 pt-2">
                             <button onClick={() => { setEditingProduct(product); setShowProductForm(true); }} className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40] hover:underline underline-offset-4">Edit</button>
                             <button onClick={() => handleProductDelete(product.id)} className="text-[10px] font-bold uppercase tracking-widest text-red-500 hover:underline underline-offset-4">{t.delete}</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-[#5A5A40]/10 pt-20 pb-10 bg-white">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="space-y-4">
            <h3 className="font-serif text-2xl text-[#5A5A40]">{t.shopName}</h3>
            <p className="text-sm text-[#1A1A1A]/60 leading-relaxed">{t.footerDesc}</p>
          </div>
          <div className="space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">{t.connect}</h4>
            <div className="flex flex-col gap-2 text-sm font-medium">
              <a href="#" className="hover:text-[#5A5A40]">Instagram</a>
              <a href="#" className="hover:text-[#5A5A40]">Pinterest</a>
              <a href="#" className="hover:text-[#5A5A40]">Our Workshop</a>
            </div>
          </div>
          <div className="space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">{t.securePayment}</h4>
            <div className="space-y-2 text-xs font-medium">
              <div className="flex justify-between py-2 border-b border-[#5A5A40]/5">
                <span className="opacity-60">Commercial Bank:</span>
                <span className="font-mono">1000473617084</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="opacity-60">telebirr:</span>
                <span className="font-mono">0928532375</span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-[#1A1A1A]/20 pt-2">
               <CheckCircle2 size={32} />
               <p className="text-xs italic leading-snug">{t.footerDisclaimer}</p>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 pt-10 text-center text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/20">
          © {new Date().getFullYear()} EthoArtisan Collective. Handcrafted in Ethiopia.
        </div>
      </footer>
    </div>
  );
}
