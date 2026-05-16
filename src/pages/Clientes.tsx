import { useEffect, useState } from 'react';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { Header } from '@/components/dashboard/Header';
import { api, Cliente } from '@/services/api';
import { useDatabase } from '@/contexts/DatabaseContext';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const Clientes = () => {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { setIsConnected } = useDatabase();

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const clientesRes = await api.getClientes();
      setClientes(clientesRes);
      setIsConnected(api.getIsConnected());
    } catch (error) {
      console.error('Error fetching clientes:', error);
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
        <Header title="Clientes" onRefresh={fetchData} isLoading={isLoading} />
        
        <div className="chart-container animate-slide-up">
          <h3 className="text-lg font-semibold text-foreground mb-4">Lista de Clientes</h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-muted-foreground">ID</TableHead>
                  <TableHead className="text-muted-foreground">Nome</TableHead>
                  <TableHead className="text-muted-foreground">Email</TableHead>
                  <TableHead className="text-muted-foreground">Telefone</TableHead>
                  <TableHead className="text-muted-foreground">Cidade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientes.map((cliente) => (
                  <TableRow key={cliente.id} className="border-border hover:bg-secondary/50">
                    <TableCell className="font-medium text-foreground">{cliente.id}</TableCell>
                    <TableCell className="text-foreground">{cliente.nome}</TableCell>
                    <TableCell className="text-muted-foreground">{cliente.email}</TableCell>
                    <TableCell className="text-muted-foreground">{cliente.telefone}</TableCell>
                    <TableCell className="text-muted-foreground">{cliente.cidade}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Clientes;
