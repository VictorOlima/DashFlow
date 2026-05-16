import { Database, CheckCircle, XCircle } from 'lucide-react';
import { useDatabase } from '@/contexts/DatabaseContext';
import { cn } from '@/lib/utils';

export const ConnectionStatus = () => {
  const { isConnected } = useDatabase();

  return (
    <div className={cn(
      "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors",
      isConnected 
        ? "bg-success/10 text-success" 
        : "bg-destructive/10 text-destructive"
    )}>
      {isConnected ? (
        <>
          <CheckCircle className="w-4 h-4" />
          <span>Conectado</span>
        </>
      ) : (
        <>
          <XCircle className="w-4 h-4" />
          <span>Desconectado</span>
        </>
      )}
      <Database className="w-4 h-4 ml-1" />
      <span className="text-muted-foreground">{isConnected ? "SQL Server" : "Offline"}</span>
    </div>
  );
};
