import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import bodyParser from "body-parser";
import fs from "fs";

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "db.json");

// Helper to handle JSON database
const readDB = () => {
  if (!fs.existsSync(DB_FILE)) {
    const initialData = {
      products: [
        { id: "1", name: "Habesha Kemis (ሃበሻ ቀሚስ)", category: "Women", price: 4500, stock: 10, description: "Elegant hand-woven cotton dress with traditional Tibeb patterns (በጥበብ የተጌጠ የሃበሻ ቀሚስ).", image: "https://images.unsplash.com/photo-1598514982205-f36b96d1e8d4?q=80&w=800" },
        { id: "2", name: "Traditional Gabi (ጋቢ)", category: "Men", price: 1800, stock: 25, description: "Authentic multi-layered heavy hand-spun cotton shawl (አራት ጊዜ የተወረወረ እውነተኛ ጋቢ).", image: "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=800" },
        { id: "3", name: "Kuta (ኩታ)", category: "Women", price: 1200, stock: 15, description: "Fine lightweight hand-woven wrap with decorative borders (ቀጭን እና ማራኪ ኩታ).", image: "https://images.unsplash.com/photo-1519239463718-9788194c5476?q=80&w=800" },
        { id: "4", name: "Mulu Lubs (ሙሉ ልብስ)", category: "Men", price: 5500, stock: 5, description: "Complete traditional men's suit including trousers and top (ሙሉ የባህል የወንዶች ልብስ).", image: "https://images.unsplash.com/photo-1590099033615-be195f2658de?q=80&w=800" },
      ],
      orders: [],
      customers: [],
      transactions: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
};

const writeDB = (data: any) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
};

app.use(cors());
app.use(bodyParser.json());

// API Routes
app.get("/api/products", (req, res) => {
  const db = readDB();
  res.json(db.products);
});

app.post("/api/products", (req, res) => {
  const db = readDB();
  const newProduct = { ...req.body, id: Date.now().toString() };
  db.products.push(newProduct);
  writeDB(db);
  res.status(201).json(newProduct);
});

app.put("/api/products/:id", (req, res) => {
  const db = readDB();
  const index = db.products.findIndex((p: any) => p.id === req.params.id);
  if (index !== -1) {
    db.products[index] = { ...db.products[index], ...req.body };
    writeDB(db);
    res.json(db.products[index]);
  } else {
    res.status(404).json({ message: "Product not found" });
  }
});

app.delete("/api/products/:id", (req, res) => {
  const db = readDB();
  const index = db.products.findIndex((p: any) => p.id === req.params.id);
  if (index !== -1) {
    db.products.splice(index, 1);
    writeDB(db);
    res.status(204).send();
  } else {
    res.status(404).json({ message: "Product not found" });
  }
});

app.get("/api/orders", (req, res) => {
  const db = readDB();
  res.json(db.orders);
});

app.post("/api/orders", (req, res) => {
  const db = readDB();
  const { customer, items, customDetails, totalAmount } = req.body;
  
  // Create or Update Customer
  let existingCustomer = db.customers.find((c: any) => c.email === customer.email);
  if (!existingCustomer) {
    existingCustomer = { ...customer, id: Date.now().toString() };
    db.customers.push(existingCustomer);
  }

  const newOrder = {
    id: `ORD-${Date.now()}`,
    customerId: existingCustomer.id,
    items,
    customDetails,
    totalAmount,
    status: "Pending",
    date: new Date().toISOString()
  };
  
  db.orders.push(newOrder);

  // Update Inventory
  items.forEach((item: any) => {
    const product = db.products.find((p: any) => p.id === item.id);
    if (product) product.stock -= item.quantity;
  });

  // Record Transaction
  const newTransaction = {
    id: `TX-${Date.now()}`,
    orderId: newOrder.id,
    amount: totalAmount,
    method: "Secure Checkout",
    status: "Success",
    date: new Date().toISOString()
  };
  db.transactions.push(newTransaction);

  writeDB(db);
  res.status(201).json({ order: newOrder, transaction: newTransaction });
});

app.get("/api/reports", (req, res) => {
  const db = readDB();
  // Simple sales by category
  const salesByCategory = db.products.reduce((acc: any, p: any) => {
    const productOrders = db.orders.reduce((total: number, o: any) => {
      const item = o.items.find((i: any) => i.id === p.id);
      return total + (item ? item.quantity * p.price : 0);
    }, 0);
    acc[p.category] = (acc[p.category] || 0) + productOrders;
    return acc;
  }, {});

  const reportData = Object.keys(salesByCategory).map(key => ({
    name: key,
    value: salesByCategory[key]
  }));

  res.json({
    salesByCategory: reportData,
    totalSales: db.transactions.reduce((sum: number, tx: any) => sum + tx.amount, 0),
    inventoryLevels: db.products.map((p: any) => ({ name: p.name, stock: p.stock })),
    recentTransactions: db.transactions.slice(-5).reverse(),
    allOrders: db.orders.map((o: any) => {
      const customer = db.customers.find((c: any) => c.id === o.customerId);
      return { ...o, customer };
    }).reverse(),
    allCustomers: db.customers
  });
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
