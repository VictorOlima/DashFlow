import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface Sale {
  id: number;
  cliente: string;
  produto: string;
  valor: number;
  lucro: number;
  data: string;
}

interface SalesTableProps {
  sales: Sale[];
}

export const SalesTable = ({ sales }: SalesTableProps) => {
  return (
    <div className="chart-container animate-slide-up" style={{ animationDelay: '400ms' }}>
      <h3 className="text-lg font-semibold text-foreground mb-4">Últimas Vendas</h3>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-muted-foreground">ID</TableHead>
              <TableHead className="text-muted-foreground">Cliente</TableHead>
              <TableHead className="text-muted-foreground">Produto</TableHead>
              <TableHead className="text-muted-foreground text-right">Valor</TableHead>
              <TableHead className="text-muted-foreground text-right">Lucro</TableHead>
              <TableHead className="text-muted-foreground">Data</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sales.map((sale) => (
              <TableRow key={sale.id} className="border-border hover:bg-secondary/50">
                <TableCell className="font-medium text-foreground">{sale.id}</TableCell>
                <TableCell className="text-foreground">{sale.cliente}</TableCell>
                <TableCell className="text-muted-foreground">{sale.produto}</TableCell>
                <TableCell className="text-right text-primary font-medium">
                  R$ {sale.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right text-success font-medium">
                  R$ {sale.lucro.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-muted-foreground">{sale.data}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
