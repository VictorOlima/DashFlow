import { useEffect, useState } from 'react';
import { DollarSign, TrendingUp, ShoppingCart, Users } from 'lucide-react';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { Header } from '@/components/dashboard/Header';
import { StatCard } from '@/components/dashboard/StatCard';
import { EarningsChart } from '@/components/dashboard/EarningsChart';
import { ProfitChart } from '@/components/dashboard/ProfitChart';
import { SalesTable } from '@/components/dashboard/SalesTable';
import { api, DashboardStats, ChartData, Sale } from '@/services/api';
import { useDatabase } from '@/contexts/DatabaseContext';

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({ totalVendas: 0, totalGanhos: 0, totalLucros: 0 });
  const [earningsData, setEarningsData] = useState<ChartData[]>([]);
  const [profitData, setProfitData] = useState<ChartData[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { setIsConnected } = useDatabase();

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [statsRes, earningsRes, profitRes, salesRes] = await Promise.all([
        api.getDashboardStats(),
        api.getEarningsData(),
        api.getProfitData(),
        api.getSales(),
      ]);
      
      setStats(statsRes);
      setEarningsData(earningsRes);
      setProfitData(profitRes);
      setSales(salesRes);
      setIsConnected(api.getIsConnected());
    } catch (error) {
      console.error('Error fetching data:', error);
      setIsConnected(false);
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
        <Header title="Dashboard" onRefresh={fetchData} isLoading={isLoading} />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total de Vendas"
            value={stats.totalVendas}
            icon={ShoppingCart}
            trend={{ value: 12.5, isPositive: true }}
            delay={0}
          />
          <StatCard
            title="Total de Ganhos"
            value={`R$ ${stats.totalGanhos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
            icon={DollarSign}
            trend={{ value: 8.2, isPositive: true }}
            delay={50}
          />
          <StatCard
            title="Total de Lucros"
            value={`R$ ${stats.totalLucros.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
            icon={TrendingUp}
            trend={{ value: 15.3, isPositive: true }}
            delay={100}
          />
          <StatCard
            title="Margem de Lucro"
            value={`${stats.totalGanhos > 0 ? ((stats.totalLucros / stats.totalGanhos) * 100).toFixed(1) : 0}%`}
            icon={Users}
            trend={{ value: 2.1, isPositive: true }}
            delay={150}
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <EarningsChart data={earningsData} />
          <ProfitChart data={profitData} />
        </div>

        {/* Sales Table */}
        <SalesTable sales={sales} />
      </main>
    </div>
  );
};

export default Dashboard;
