import { useEffect, useState } from 'react';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { Header } from '@/components/dashboard/Header';
import { SalesTable } from '@/components/dashboard/SalesTable';
import { api, Sale } from '@/services/api';
import { useDatabase } from '@/contexts/DatabaseContext';

const Vendas = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { setIsConnected } = useDatabase();

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const salesRes = await api.getSales();
      setSales(salesRes);
      setIsConnected(api.getIsConnected());
    } catch (error) {
      console.error('Error fetching sales:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 p-8">
        <Header title="Vendas" onRefresh={fetchData} isLoading={isLoading} />
        <SalesTable sales={sales} />
      </main>
    </div>
  );
};

export default Vendas;
