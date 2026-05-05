export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  image: string;
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Customer {
  name: string;
  email: string;
  phone: string;
  address: string;
}

export interface Order {
  id: string;
  customerId: string;
  items: OrderItem[];
  customDetails?: string;
  totalAmount: number;
  status: string;
  date: string;
}

export interface Transaction {
  id: string;
  orderId: string;
  amount: number;
  method: string;
  status: string;
  date: string;
}

export interface ReportData {
  salesByCategory: { name: string; value: number }[];
  totalSales: number;
  inventoryLevels: { name: string; stock: number }[];
  recentTransactions: Transaction[];
  allOrders: (Order & { customer: Customer })[];
  allCustomers: (Customer & { id: string })[];
}
